"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { allowlist, users } from "@/lib/db/schema";
import { canManageAllowlist } from "@/lib/auth/permissions";
import { normalizeEmail } from "@/lib/db/queries/users";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("Not authenticated");
  const actor = { id: session.user.id, role: session.user.role };
  if (!canManageAllowlist(actor)) {
    throw new Error("You cannot manage the allowlist");
  }
  return { ...actor, email: session.user.email ?? "" };
}

const addAllowlistSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["manager", "sales", "teacher", "customer_care", "admin_support"]),
});

export async function addAllowlistEntry(input: z.infer<typeof addAllowlistSchema>) {
  const actor = await requireAdmin();
  const data = addAllowlistSchema.parse(input);

  await db.insert(allowlist).values({
    email: normalizeEmail(data.email),
    assignedRole: data.role,
    invitedBy: actor.id,
  });

  revalidatePath("/admin");
}

const idSchema = z.string().uuid();

export async function removeAllowlistEntry(id: string) {
  const actor = await requireAdmin();
  const entryId = idSchema.parse(id);

  const [entry] = await db.select().from(allowlist).where(eq(allowlist.id, entryId));
  if (!entry) return;

  if (normalizeEmail(entry.email) === normalizeEmail(actor.email)) {
    throw new Error("You cannot remove your own allowlist entry");
  }

  await db.delete(allowlist).where(eq(allowlist.id, entryId));
  revalidatePath("/admin");
}

export async function toggleUserActive(userId: string, isActive: boolean) {
  const actor = await requireAdmin();
  const targetId = idSchema.parse(userId);

  if (targetId === actor.id && !isActive) {
    throw new Error("You cannot deactivate your own account");
  }

  await db.update(users).set({ isActive }).where(eq(users.id, targetId));
  revalidatePath("/admin");
}
