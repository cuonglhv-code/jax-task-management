import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  tasks,
  type Task,
  type User,
  type TaskComment,
  type TaskActivityLog,
} from "@/lib/db/schema";
import type { ActorLike } from "@/lib/auth/permissions";
import { isElevated } from "@/lib/auth/permissions";

export type TaskWithRelations = Task & {
  assignee: User;
  createdBy: User;
};

export type TaskDetail = TaskWithRelations & {
  comments: (TaskComment & { author: User })[];
  activityLog: (TaskActivityLog & { actor: User })[];
};

export async function getTaskById(taskId: string): Promise<Task | null> {
  const rows = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return rows[0] ?? null;
}

export async function getTaskDetail(taskId: string): Promise<TaskDetail | null> {
  const task = await db.query.tasks.findFirst({
    where: (t, { eq: eqOp }) => eqOp(t.id, taskId),
    with: {
      assignee: true,
      createdBy: true,
      comments: {
        with: { author: true },
        orderBy: (c, { asc }) => asc(c.createdAt),
      },
      activityLog: {
        with: { actor: true },
        orderBy: (a, { asc }) => asc(a.createdAt),
      },
    },
  });
  return task ?? null;
}

/** Managers/admin support see every task; everyone else sees only their own. */
export async function listVisibleTasks(
  actor: ActorLike
): Promise<TaskWithRelations[]> {
  if (isElevated(actor)) {
    return db.query.tasks.findMany({
      with: { assignee: true, createdBy: true },
      orderBy: (t, { desc }) => desc(t.createdAt),
    });
  }

  return db.query.tasks.findMany({
    where: (t, { or, eq: eqOp }) =>
      or(eqOp(t.assigneeId, actor.id), eqOp(t.createdById, actor.id)),
    with: { assignee: true, createdBy: true },
    orderBy: (t, { desc }) => desc(t.createdAt),
  });
}
