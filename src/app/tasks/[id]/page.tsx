import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { auth } from "@/auth";
import { getTaskDetail } from "@/lib/db/queries/tasks";
import { canViewTask } from "@/lib/auth/permissions";
import { PriorityBadge } from "@/components/tasks/badges";
import { StatusSelect } from "@/components/tasks/status-select";
import { CommentForm } from "@/components/tasks/comment-form";
import { ActivityLog } from "@/components/tasks/activity-log";
import { Separator } from "@/components/ui/separator";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect("/login");

  const task = await getTaskDetail(id);
  if (!task) notFound();

  const actor = { id: session.user.id, role: session.user.role };
  if (!canViewTask(actor, task)) redirect("/tasks");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-semibold">{task.title}</h1>
          <StatusSelect taskId={task.id} status={task.status} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <PriorityBadge priority={task.priority} />
          {task.category && <span>· {task.category}</span>}
          <span>
            · Assigned to <span className="font-medium">{task.assignee.name}</span>
          </span>
          <span>
            · Created by <span className="font-medium">{task.createdBy.name}</span>
          </span>
          {task.deadline && (
            <span>· Due {format(new Date(task.deadline), "MMM d, yyyy")}</span>
          )}
        </div>
      </div>

      {task.description && (
        <p className="whitespace-pre-wrap text-sm">{task.description}</p>
      )}

      <Separator />

      <div>
        <h2 className="mb-2 text-sm font-semibold">Activity</h2>
        <ActivityLog entries={task.activityLog} />
      </div>

      <Separator />

      <div className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">Comments</h2>
        <ul className="flex flex-col gap-3">
          {task.comments.map((comment) => (
            <li key={comment.id} className="text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium">{comment.author.name}</span>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(comment.createdAt), "MMM d, HH:mm")}
                </span>
              </div>
              <p className="whitespace-pre-wrap">{comment.body}</p>
            </li>
          ))}
          {task.comments.length === 0 && (
            <li className="text-sm text-muted-foreground">No comments yet.</li>
          )}
        </ul>
        <CommentForm taskId={task.id} />
      </div>
    </div>
  );
}
