"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { tasks, taskComments, taskActivityLog } from "@/lib/db/schema";
import {
  canAssignTo,
  canCommentOnTask,
  canDeleteTask,
  canEditTask,
} from "@/lib/auth/permissions";
import { createNotification } from "@/lib/db/queries/notifications";
import { getTaskById } from "@/lib/db/queries/tasks";
import { removeTaskFromCalendar, syncTaskToCalendar } from "@/lib/calendar/sync";

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().max(100).optional(),
  priority: z.enum(["low", "mid", "high"]).default("mid"),
  deadline: z.coerce.date().optional(),
  assigneeId: z.string().uuid(),
});

async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Not authenticated");
  }
  return session;
}

export async function createTask(input: z.infer<typeof createTaskSchema>) {
  const session = await requireSession();
  const actor = { id: session.user.id, role: session.user.role };
  const data = createTaskSchema.parse(input);

  if (!canAssignTo(actor, data.assigneeId)) {
    throw new Error("You cannot assign tasks to other people");
  }

  const [task] = await db
    .insert(tasks)
    .values({
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      deadline: data.deadline,
      assigneeId: data.assigneeId,
      createdById: actor.id,
    })
    .returning();

  await db.insert(taskActivityLog).values({
    taskId: task.id,
    actorId: actor.id,
    action: "created",
  });

  if (task.assigneeId !== actor.id) {
    await createNotification({
      userId: task.assigneeId,
      type: "assigned",
      taskId: task.id,
    });
  }

  await syncTaskToCalendar(task);
  revalidatePath("/tasks");
  return task;
}

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().max(100).optional(),
  priority: z.enum(["low", "mid", "high"]).optional(),
  status: z.enum(["todo", "doing", "done"]).optional(),
  deadline: z.coerce.date().nullable().optional(),
  assigneeId: z.string().uuid().optional(),
});

export async function updateTask(
  taskId: string,
  input: z.infer<typeof updateTaskSchema>
) {
  const session = await requireSession();
  const actor = { id: session.user.id, role: session.user.role };
  const data = updateTaskSchema.parse(input);

  const existing = await getTaskById(taskId);
  if (!existing) throw new Error("Task not found");
  if (!canEditTask(actor, existing)) {
    throw new Error("You cannot edit this task");
  }
  if (data.assigneeId && !canAssignTo(actor, data.assigneeId)) {
    throw new Error("You cannot assign tasks to other people");
  }

  const isReassignment =
    data.assigneeId !== undefined && data.assigneeId !== existing.assigneeId;
  const isStatusChange = data.status !== undefined && data.status !== existing.status;

  const [updated] = await db
    .update(tasks)
    .set({
      // Explicit allowlist rather than spreading `data` — keeps the set of
      // writable columns fixed even if updateTaskSchema grows a new field.
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: data.status,
      deadline: data.deadline,
      assigneeId: data.assigneeId,
      completedAt:
        data.status === "done" ? new Date() : data.status ? null : undefined,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, taskId))
    .returning();

  if (isStatusChange) {
    await db.insert(taskActivityLog).values({
      taskId,
      actorId: actor.id,
      action: "status_changed",
      detail: { from: existing.status, to: data.status },
    });
  }

  if (isReassignment) {
    await db.insert(taskActivityLog).values({
      taskId,
      actorId: actor.id,
      action: "reassigned",
      detail: { from: existing.assigneeId, to: data.assigneeId },
    });
    if (data.assigneeId && data.assigneeId !== actor.id) {
      await createNotification({
        userId: data.assigneeId,
        type: "assigned",
        taskId,
      });
    }
  }

  const otherFieldsChanged = Object.keys(data).some(
    (key) => key !== "status" && key !== "assigneeId"
  );
  if (otherFieldsChanged) {
    await db.insert(taskActivityLog).values({
      taskId,
      actorId: actor.id,
      action: "edited",
    });
  }

  if (isReassignment) {
    // The stored googleEventId belongs to the previous assignee's calendar;
    // remove it there before creating a fresh event for the new assignee.
    await removeTaskFromCalendar(existing);
    await syncTaskToCalendar({ ...updated, googleEventId: null });
  } else {
    await syncTaskToCalendar(updated);
  }
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${taskId}`);
  return updated;
}

export async function deleteTask(taskId: string) {
  const session = await requireSession();
  const actor = { id: session.user.id, role: session.user.role };

  const existing = await getTaskById(taskId);
  if (!existing) return;
  if (!canDeleteTask(actor, existing)) {
    throw new Error("You cannot delete this task");
  }

  await removeTaskFromCalendar(existing);
  await db.delete(tasks).where(eq(tasks.id, taskId));
  revalidatePath("/tasks");
}

const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export async function addComment(
  taskId: string,
  input: z.infer<typeof commentSchema>
) {
  const session = await requireSession();
  const actor = { id: session.user.id, role: session.user.role };
  const data = commentSchema.parse(input);

  const task = await getTaskById(taskId);
  if (!task) throw new Error("Task not found");
  if (!canCommentOnTask(actor, task)) {
    throw new Error("You cannot comment on this task");
  }

  const [comment] = await db
    .insert(taskComments)
    .values({ taskId, authorId: actor.id, body: data.body })
    .returning();

  const notifyUserId =
    task.assigneeId !== actor.id
      ? task.assigneeId
      : task.createdById !== actor.id
        ? task.createdById
        : null;

  if (notifyUserId) {
    await createNotification({
      userId: notifyUserId,
      type: "commented",
      taskId,
    });
  }

  revalidatePath(`/tasks/${taskId}`);
  return comment;
}
