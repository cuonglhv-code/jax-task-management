import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";

type NotificationType = "assigned" | "due_soon" | "overdue" | "commented";

export async function createNotification(params: {
  userId: string;
  type: NotificationType;
  taskId: string;
}) {
  await db.insert(notifications).values(params);
}

export async function listNotifications(userId: string, limit = 20) {
  return db.query.notifications.findMany({
    where: (n, { eq: eqOp }) => eqOp(n.userId, userId),
    with: { task: true },
    orderBy: (n, { desc: descOp }) => descOp(n.createdAt),
    limit,
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  const rows = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
  return rows.length;
}

export async function markNotificationRead(notificationId: string, userId: string) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
}

export async function markAllNotificationsRead(userId: string) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
}
