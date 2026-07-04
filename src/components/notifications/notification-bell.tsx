"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { markAllRead, markRead } from "@/lib/actions/notifications";
import type { Task } from "@/lib/db/schema";

type NotificationItem = {
  id: string;
  type: "assigned" | "due_soon" | "overdue" | "commented";
  read: boolean;
  createdAt: Date;
  task: Task | null;
};

const MESSAGES: Record<NotificationItem["type"], string> = {
  assigned: "assigned you a task",
  due_soon: "is due soon",
  overdue: "is overdue",
  commented: "commented on a task",
};

export function NotificationBell({
  notifications,
  unreadCount,
}: {
  notifications: NotificationItem[];
  unreadCount: number;
}) {
  const [, startTransition] = useTransition();
  const router = useRouter();

  function handleOpenNotification(id: string) {
    startTransition(async () => {
      await markRead(id);
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      await markAllRead();
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-1.5 py-1">
          <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.length === 0 && (
          <p className="px-1.5 py-3 text-center text-xs text-muted-foreground">
            No notifications yet.
          </p>
        )}
        {notifications.map((n) => (
          <DropdownMenuItem
            key={n.id}
            render={
              <Link
                href={n.task ? `/tasks/${n.task.id}` : "/tasks"}
                onClick={() => handleOpenNotification(n.id)}
              />
            }
            className="flex-col items-start gap-0.5 py-2"
          >
            <span className={n.read ? "text-muted-foreground" : "font-medium"}>
              {n.task?.title ?? "A task"} — {MESSAGES[n.type]}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {format(new Date(n.createdAt), "MMM d, HH:mm")}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
