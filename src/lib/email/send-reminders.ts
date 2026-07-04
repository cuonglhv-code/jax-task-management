import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  claimReminder,
  getActiveUsers,
  getDueSoonTasks,
  getOverdueTasks,
} from "@/lib/db/queries/reminders";
import { getResend, getEmailFrom } from "@/lib/email/resend";
import { digestEmail, dueSoonEmail, overdueEmail } from "@/lib/email/templates";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export type ReminderSummary = {
  dueSoonSent: number;
  overdueSent: number;
  digestsSent: number;
};

export async function sendReminders(): Promise<ReminderSummary> {
  const resend = getResend();
  const from = getEmailFrom();
  const summary: ReminderSummary = { dueSoonSent: 0, overdueSent: 0, digestsSent: 0 };

  const dueSoon = await getDueSoonTasks(ONE_DAY_MS);
  for (const task of dueSoon) {
    const claimed = await claimReminder({ taskId: task.id, reminderType: "due_soon" });
    if (!claimed) continue;
    const { subject, html } = dueSoonEmail(task);
    await resend.emails.send({ from, to: task.assignee.email, subject, html });
    summary.dueSoonSent++;
  }

  const overdue = await getOverdueTasks();
  for (const task of overdue) {
    const claimed = await claimReminder({ taskId: task.id, reminderType: "overdue" });
    if (!claimed) continue;
    const { subject, html } = overdueEmail(task);
    await resend.emails.send({ from, to: task.assignee.email, subject, html });
    summary.overdueSent++;
  }

  const activeUsers = await getActiveUsers();
  for (const user of activeUsers) {
    const claimed = await claimReminder({ userId: user.id, reminderType: "digest" });
    if (!claimed) continue;

    const ownedTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.assigneeId, user.id));
    const openTasks = ownedTasks.filter((t) => t.status !== "done");
    const now = new Date();
    const dueSoonCount = openTasks.filter(
      (t) => t.deadline && new Date(t.deadline).getTime() <= now.getTime() + ONE_DAY_MS
    ).length;
    const overdueCount = openTasks.filter(
      (t) => t.deadline && new Date(t.deadline) <= now
    ).length;

    const { subject, html } = digestEmail({
      name: user.name,
      openCount: openTasks.length,
      dueSoonCount,
      overdueCount,
    });
    await resend.emails.send({ from, to: user.email, subject, html });
    summary.digestsSent++;
  }

  return summary;
}
