import { format } from "date-fns";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { reminderLog, tasks, users, type User, type Task } from "@/lib/db/schema";

export type TaskWithAssignee = Task & { assignee: User };

export async function getDueSoonTasks(withinMs: number): Promise<TaskWithAssignee[]> {
  const cutoff = new Date(Date.now() + withinMs);
  return db.query.tasks.findMany({
    where: (t, { ne: neOp, isNotNull: notNull, lte: lteOp }) =>
      and(neOp(t.status, "done"), notNull(t.deadline), lteOp(t.deadline, cutoff)),
    with: { assignee: true },
  }) as Promise<TaskWithAssignee[]>;
}

export async function getOverdueTasks(): Promise<TaskWithAssignee[]> {
  const now = new Date();
  return db.query.tasks.findMany({
    where: (t, { ne: neOp, isNotNull: notNull, lte: lteOp }) =>
      and(neOp(t.status, "done"), notNull(t.deadline), lteOp(t.deadline, now)),
    with: { assignee: true },
  }) as Promise<TaskWithAssignee[]>;
}

export async function getActiveUsers(): Promise<User[]> {
  return db.select().from(users).where(eq(users.isActive, true));
}

export type OpenTask = Pick<Task, "assigneeId" | "status" | "deadline">;

/**
 * All non-done tasks, minimal columns. Fetched once and grouped by assignee
 * in memory for the digest email loop, instead of one query per user.
 */
export async function getOpenTasksByAssignee(): Promise<Map<string, OpenTask[]>> {
  const rows = await db
    .select({
      assigneeId: tasks.assigneeId,
      status: tasks.status,
      deadline: tasks.deadline,
    })
    .from(tasks)
    .where(ne(tasks.status, "done"));

  const byAssignee = new Map<string, OpenTask[]>();
  for (const row of rows) {
    const list = byAssignee.get(row.assigneeId) ?? [];
    list.push(row);
    byAssignee.set(row.assigneeId, list);
  }
  return byAssignee;
}

/**
 * Atomically claims a reminder slot via the reminder_log unique index.
 * Returns true if this call won the claim (so the caller should send the
 * email); false if a reminder of this type already went out today.
 */
export async function claimReminder(params: {
  taskId?: string;
  userId?: string;
  reminderType: "due_soon" | "overdue" | "digest";
}): Promise<boolean> {
  try {
    await db.insert(reminderLog).values({
      taskId: params.taskId,
      userId: params.userId,
      reminderType: params.reminderType,
      sentDate: format(new Date(), "yyyy-MM-dd"),
    });
    return true;
  } catch {
    return false;
  }
}
