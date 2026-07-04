import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const PRIORITY_STYLES: Record<string, string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  mid: "bg-amber-50 text-amber-800 border-amber-200",
  high: "bg-red-50 text-red-700 border-red-200",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  mid: "Medium",
  high: "High",
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-normal", PRIORITY_STYLES[priority])}
    >
      {PRIORITY_LABELS[priority] ?? priority}
    </Badge>
  );
}

const STATUS_STYLES: Record<string, string> = {
  todo: "bg-red-50 text-red-700 border-red-200",
  doing: "bg-blue-50 text-blue-700 border-blue-200",
  done: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const STATUS_LABELS: Record<string, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Done",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("font-normal", STATUS_STYLES[status])}>
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
