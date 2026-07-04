import { format } from "date-fns";
import type { TaskDetail } from "@/lib/db/queries/tasks";

function describeActivity(
  entry: TaskDetail["activityLog"][number]
): string {
  switch (entry.action) {
    case "created":
      return "created the task";
    case "status_changed": {
      const detail = entry.detail as { from?: string; to?: string } | null;
      return `changed status from ${detail?.from ?? "?"} to ${detail?.to ?? "?"}`;
    }
    case "reassigned":
      return "reassigned the task";
    case "edited":
      return "edited the task";
    default:
      return entry.action;
  }
}

export function ActivityLog({ entries }: { entries: TaskDetail["activityLog"] }) {
  if (entries.length === 0) return null;

  return (
    <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
      {entries.map((entry) => (
        <li key={entry.id}>
          <span className="font-medium text-foreground">{entry.actor.name}</span>{" "}
          {describeActivity(entry)} · {format(new Date(entry.createdAt), "MMM d, HH:mm")}
        </li>
      ))}
    </ul>
  );
}
