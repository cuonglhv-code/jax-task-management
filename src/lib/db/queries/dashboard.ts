import { startOfWeek, subWeeks, isWithinInterval, endOfWeek, format } from "date-fns";
import { db } from "@/lib/db";
import type { Task, User } from "@/lib/db/schema";

export type WorkloadRow = {
  user: User;
  todo: number;
  doing: number;
  done: number;
};

export async function getWorkload(): Promise<WorkloadRow[]> {
  const [users, tasks] = await Promise.all([
    db.query.users.findMany({ where: (u, { eq }) => eq(u.isActive, true) }),
    db.query.tasks.findMany(),
  ]);

  return users.map((user) => {
    const owned = tasks.filter((t) => t.assigneeId === user.id);
    return {
      user,
      todo: owned.filter((t) => t.status === "todo").length,
      doing: owned.filter((t) => t.status === "doing").length,
      done: owned.filter((t) => t.status === "done").length,
    };
  });
}

export type OverdueRow = Task & { assignee: User };

export async function getOverdueAndAtRisk(): Promise<OverdueRow[]> {
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const tasks = await db.query.tasks.findMany({
    where: (t, { ne, isNotNull, and }) => and(ne(t.status, "done"), isNotNull(t.deadline)),
    with: { assignee: true },
  });

  return tasks
    .filter((t) => t.deadline && new Date(t.deadline) <= in48h)
    .sort((a, b) => a.assignee.name.localeCompare(b.assignee.name));
}

export type CategoryCount = { category: string; count: number };

export async function getCategoryBreakdown(): Promise<CategoryCount[]> {
  const tasks = await db.query.tasks.findMany();
  const counts = new Map<string, number>();
  for (const t of tasks) {
    const key = t.category ?? "Uncategorized";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

export type CompletionWeek = { week: string; completionRate: number; total: number };

/** Weekly completion rate over the trailing `weeks` weeks, bucketed by deadline. */
export async function getCompletionTrend(weeks = 10): Promise<CompletionWeek[]> {
  const tasks = await db.query.tasks.findMany({
    where: (t, { isNotNull }) => isNotNull(t.deadline),
  });

  const now = new Date();
  const buckets: CompletionWeek[] = [];

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = startOfWeek(subWeeks(now, i));
    const weekEnd = endOfWeek(subWeeks(now, i));
    const inWeek = tasks.filter(
      (t) => t.deadline && isWithinInterval(new Date(t.deadline), { start: weekStart, end: weekEnd })
    );
    const done = inWeek.filter((t) => t.status === "done").length;
    buckets.push({
      week: format(weekStart, "MMM d"),
      completionRate: inWeek.length > 0 ? Math.round((done / inWeek.length) * 100) : 0,
      total: inWeek.length,
    });
  }

  return buckets;
}
