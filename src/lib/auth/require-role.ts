import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { AppRole } from "@/types/next-auth";

/**
 * Re-checks authorization at the page/action level rather than trusting
 * proxy.ts alone (proxy-only auth gates are bypassable, e.g. CVE-2025-29927).
 */
export async function requireRole(allowedRoles: AppRole[]) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (!allowedRoles.includes(session.user.role)) {
    redirect("/tasks");
  }
  return session;
}
