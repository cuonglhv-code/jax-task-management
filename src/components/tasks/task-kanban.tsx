"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { PriorityBadge } from "./badges";
import { updateTask } from "@/lib/actions/tasks";
import type { TaskWithRelations } from "@/lib/db/queries/tasks";
import type { Task } from "@/lib/db/schema";

const COLUMNS: { status: Task["status"]; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "doing", label: "In progress" },
  { status: "done", label: "Done" },
];

export function TaskKanban({ tasks }: { tasks: TaskWithRelations[] }) {
  const [, startTransition] = useTransition();
  const router = useRouter();
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  function handleDrop(status: Task["status"]) {
    if (!dragTaskId) return;
    const taskId = dragTaskId;
    setDragTaskId(null);

    startTransition(async () => {
      try {
        await updateTask(taskId, { status });
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to update task");
      }
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.status);
        return (
          <div
            key={col.status}
            className="flex flex-col gap-2 rounded-lg bg-muted/40 p-3"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col.status)}
          >
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <span className="text-xs text-muted-foreground">
                {columnTasks.length}
              </span>
            </div>
            {columnTasks.map((task) => (
              <Card
                key={task.id}
                draggable
                onDragStart={() => setDragTaskId(task.id)}
                className="cursor-grab active:cursor-grabbing"
              >
                <CardContent className="flex flex-col gap-2 p-3">
                  <Link
                    href={`/tasks/${task.id}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {task.title}
                  </Link>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {task.assignee.name}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </CardContent>
              </Card>
            ))}
            {columnTasks.length === 0 && (
              <p className="px-1 text-xs text-muted-foreground">No tasks</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
