import { format } from "date-fns";
import type { TaskWithAssignee } from "@/lib/db/queries/reminders";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

export function dueSoonEmail(task: TaskWithAssignee) {
  return {
    subject: `Due soon: ${task.title}`,
    html: `<p>Hi ${task.assignee.name},</p>
<p>Your task <a href="${APP_URL}/tasks/${task.id}">${task.title}</a> is due ${
      task.deadline ? format(new Date(task.deadline), "MMM d, yyyy") : "soon"
    }.</p>`,
  };
}

export function overdueEmail(task: TaskWithAssignee) {
  return {
    subject: `Overdue: ${task.title}`,
    html: `<p>Hi ${task.assignee.name},</p>
<p>Your task <a href="${APP_URL}/tasks/${task.id}">${task.title}</a> was due ${
      task.deadline ? format(new Date(task.deadline), "MMM d, yyyy") : "earlier"
    } and is still open.</p>`,
  };
}

export function digestEmail(params: {
  name: string;
  openCount: number;
  dueSoonCount: number;
  overdueCount: number;
}) {
  return {
    subject: `Your daily task summary`,
    html: `<p>Hi ${params.name},</p>
<ul>
  <li>${params.openCount} open task${params.openCount === 1 ? "" : "s"}</li>
  <li>${params.dueSoonCount} due within 24 hours</li>
  <li>${params.overdueCount} overdue</li>
</ul>
<p><a href="${APP_URL}/tasks">View your tasks</a></p>`,
  };
}
