"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PriorityBadge, StatusBadge } from "./badges";
import type { TaskWithRelations } from "@/lib/db/queries/tasks";

export function TaskList({ tasks }: { tasks: TaskWithRelations[] }) {
  if (tasks.length === 0) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        No tasks match the current filters.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="border-b-2 border-foreground/80 hover:bg-transparent">
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Title
          </TableHead>
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Category
          </TableHead>
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Assignee
          </TableHead>
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Priority
          </TableHead>
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Status
          </TableHead>
          <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">
            Deadline
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => {
          const overdue =
            task.status !== "done" &&
            task.deadline !== null &&
            new Date(task.deadline) < new Date();

          return (
            <TableRow key={task.id}>
              <TableCell>
                <Link
                  href={`/tasks/${task.id}`}
                  className="font-medium hover:text-primary hover:underline"
                >
                  {task.title}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {task.category ?? "—"}
              </TableCell>
              <TableCell>{task.assignee.name}</TableCell>
              <TableCell>
                <PriorityBadge priority={task.priority} />
              </TableCell>
              <TableCell>
                <StatusBadge status={task.status} />
              </TableCell>
              <TableCell className={overdue ? "font-medium text-destructive" : ""}>
                {task.deadline ? format(new Date(task.deadline), "MMM d, yyyy") : "—"}
                {overdue && " ⚠"}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
