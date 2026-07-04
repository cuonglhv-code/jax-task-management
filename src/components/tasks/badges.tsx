import { cn } from "@/lib/utils";

function Dot({ className }: { className?: string }) {
  return <span className={cn("inline-block size-1.5 rounded-full", className)} />;
}

const PRIORITY_DOT: Record<string, string> = {
  low: "bg-[oklch(0.7_0.02_60)]",
  mid: "bg-[oklch(0.62_0.13_85)]",
  high: "bg-destructive",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  mid: "Medium",
  high: "High",
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground">
      <Dot className={PRIORITY_DOT[priority]} />
      {PRIORITY_LABELS[priority] ?? priority}
    </span>
  );
}

const STATUS_DOT: Record<string, string> = {
  todo: "bg-muted-foreground/40",
  doing: "bg-[oklch(0.5_0.09_200)]",
  done: "bg-primary",
};

const STATUS_LABELS: Record<string, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Done",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium tracking-wide",
        status === "done" ? "text-primary" : "text-foreground"
      )}
    >
      <Dot className={STATUS_DOT[status]} />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
