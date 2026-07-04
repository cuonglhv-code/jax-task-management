"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CompletionWeek } from "@/lib/db/queries/dashboard";

export function CompletionTrendChart({ data }: { data: CompletionWeek[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="week" fontSize={12} />
        <YAxis fontSize={12} domain={[0, 100]} unit="%" />
        <Tooltip
          formatter={(value, _name, item) => [
            `${value}% (${(item.payload as CompletionWeek).total} tasks)`,
            "Completion rate",
          ]}
        />
        <Line
          type="monotone"
          dataKey="completionRate"
          stroke="var(--color-primary)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-primary)", strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
