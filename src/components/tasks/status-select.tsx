"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateTask } from "@/lib/actions/tasks";
import type { Task } from "@/lib/db/schema";

export function StatusSelect({
  taskId,
  status,
}: {
  taskId: string;
  status: Task["status"];
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleChange(value: string | null) {
    if (!value || value === status) return;
    startTransition(async () => {
      try {
        await updateTask(taskId, { status: value as Task["status"] });
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to update status");
      }
    });
  }

  return (
    <Select value={status} onValueChange={handleChange} disabled={isPending}>
      <SelectTrigger className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todo">To do</SelectItem>
        <SelectItem value="doing">In progress</SelectItem>
        <SelectItem value="done">Done</SelectItem>
      </SelectContent>
    </Select>
  );
}
