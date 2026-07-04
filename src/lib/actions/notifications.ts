"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/db/queries/notifications";

async function requireUserId() {
  const session = await auth();
  if (!session?.user) throw new Error("Not authenticated");
  return session.user.id;
}

export async function markRead(notificationId: string) {
  const userId = await requireUserId();
  await markNotificationRead(notificationId, userId);
  revalidatePath("/", "layout");
}

export async function markAllRead() {
  const userId = await requireUserId();
  await markAllNotificationsRead(userId);
  revalidatePath("/", "layout");
}
