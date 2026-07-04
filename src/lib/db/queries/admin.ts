import { db } from "@/lib/db";
import { allowlist, users } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function listAllowlist() {
  return db.select().from(allowlist).orderBy(desc(allowlist.createdAt));
}

export async function listAllUsers() {
  return db.select().from(users).orderBy(desc(users.createdAt));
}
