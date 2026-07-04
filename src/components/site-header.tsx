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

const ROLE_LABELS: Record<string, string> = {
  manager: "Manager",
  sales: "Sales",
  teacher: "Teacher",
  customer_care: "Customer care",
  admin_support: "Admin support",
};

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
    <header className="border-b border-border/80 bg-card/60 backdrop-blur-sm">
      <div className="flex items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link href="/tasks" className="flex items-baseline gap-1.5">
            <span className="font-heading text-xl font-semibold tracking-tight text-foreground">
              Nhật Ký
            </span>
            <span className="text-xs tracking-[0.2em] text-primary uppercase">
              Việc
            </span>
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/tasks" className="transition-colors hover:text-foreground">
              Tasks
            </Link>
            {canSeeDashboard && (
              <Link href="/dashboard" className="transition-colors hover:text-foreground">
                Dashboard
              </Link>
            )}
            {canSeeAdmin && (
              <Link href="/admin" className="transition-colors hover:text-foreground">
                Admin
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell notifications={notifications} unreadCount={unreadCount} />
          <div className="mx-1 h-6 w-px bg-border" />
          <Avatar className="h-8 w-8 border border-border">
            <AvatarFallback className="bg-accent font-heading text-accent-foreground">
              {initials(session.user.name ?? session.user.email ?? "?")}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-medium">{session.user.name}</span>
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
              {ROLE_LABELS[session.user.role] ?? session.user.role}
            </span>
          </div>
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
      </div>
    </header>
  );
}
