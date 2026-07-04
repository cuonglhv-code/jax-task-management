import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/notifications/notification-bell";
import {
  getUnreadCount,
  listNotifications,
} from "@/lib/db/queries/notifications";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export async function SiteHeader() {
  const session = await auth();
  if (!session?.user) return null;

  const canSeeAdmin =
    session.user.role === "manager" || session.user.role === "admin_support";
  const canSeeDashboard = session.user.role === "manager";

  const [notifications, unreadCount] = await Promise.all([
    listNotifications(session.user.id),
    getUnreadCount(session.user.id),
  ]);

  return (
    <header className="flex items-center justify-between border-b px-6 py-3">
      <nav className="flex items-center gap-4 text-sm font-medium">
        <Link href="/tasks">Tasks</Link>
        {canSeeDashboard && <Link href="/dashboard">Dashboard</Link>}
        {canSeeAdmin && <Link href="/admin">Admin</Link>}
      </nav>
      <div className="flex items-center gap-3">
        <NotificationBell notifications={notifications} unreadCount={unreadCount} />
        <Avatar className="h-8 w-8">
          <AvatarFallback>
            {initials(session.user.name ?? session.user.email ?? "?")}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground">
          {session.user.name} · {session.user.role}
        </span>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <Button type="submit" variant="ghost" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
