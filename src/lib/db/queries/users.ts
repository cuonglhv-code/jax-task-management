import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { allowlist, users, type User } from "@/lib/db/schema";
import { encryptToken } from "@/lib/auth/token-crypto";
import { isElevated, type ActorLike } from "@/lib/auth/permissions";

const AVATAR_COLORS = [
  "#1d4ed8",
  "#0369a1",
  "#166534",
  "#b91c1c",
  "#92400e",
  "#6d28d9",
];

function colorForEmail(email: string): string {
  const sum = [...email].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

/**
 * Email addresses are case-insensitive at the mailbox level (Google treats
 * "Alice@x.com" and "alice@x.com" as the same account). Normalize at every
 * read/write boundary so allowlist matching and user lookups can't be
 * bypassed or duplicated by casing differences.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getAllowlistEntry(email: string) {
  const rows = await db
    .select()
    .from(allowlist)
    .where(eq(allowlist.email, normalizeEmail(email)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserById(userId: string): Promise<User | null> {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

/**
 * Provisions a user row from an allowlist entry on first sign-in, or returns
 * the existing user. Only call after confirming the email is allowlisted.
 */
export async function provisionUserFromAllowlist(
  email: string,
  name: string
): Promise<User> {
  const existing = await getUserByEmail(email);
  if (existing) return existing;

  const entry = await getAllowlistEntry(email);
  if (!entry) {
    throw new Error(`No allowlist entry for ${email}; cannot provision user`);
  }

  const normalizedEmail = normalizeEmail(email);
  const [created] = await db
    .insert(users)
    .values({
      email: normalizedEmail,
      name,
      role: entry.assignedRole,
      avatarColor: colorForEmail(normalizedEmail),
    })
    .returning();

  return created;
}

/** Everyone the actor is allowed to assign a task to. */
export async function getAssignableUsers(actor: ActorLike): Promise<User[]> {
  if (isElevated(actor)) {
    return db.select().from(users).where(eq(users.isActive, true));
  }
  const rows = await db.select().from(users).where(eq(users.id, actor.id)).limit(1);
  return rows;
}

export async function listActiveUsers(): Promise<User[]> {
  return db.select().from(users).where(eq(users.isActive, true));
}

export async function storeGoogleRefreshToken(
  userId: string,
  refreshToken: string
) {
  await db
    .update(users)
    .set({ googleRefreshTokenEncrypted: encryptToken(refreshToken) })
    .where(eq(users.id, userId));
}
