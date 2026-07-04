import Link from "next/link";
import { format } from "date-fns";
import { requireRole } from "@/lib/auth/require-role";
import {
  getCategoryBreakdown,
  getCompletionTrend,
  getOverdueAndAtRisk,
  getWorkload,
} from "@/lib/db/queries/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CompletionTrendChart } from "@/components/dashboard/completion-trend-chart";

export default async function DashboardPage() {
  await requireRole(["manager"]);

  const [workload, overdue, categories, trend] = await Promise.all([
    getWorkload(),
    getOverdueAndAtRisk(),
    getCategoryBreakdown(),
    getCompletionTrend(),
  ]);

  const maxCategoryCount = Math.max(1, ...categories.map((c) => c.count));

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
          Overview
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Team Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Workload by person</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead>To do</TableHead>
                  <TableHead>In progress</TableHead>
                  <TableHead>Done</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workload.map((row) => (
                  <TableRow key={row.user.id}>
                    <TableCell>{row.user.name}</TableCell>
                    <TableCell>{row.todo}</TableCell>
                    <TableCell>{row.doing}</TableCell>
                    <TableCell>{row.done}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overdue &amp; at-risk (next 48h)</CardTitle>
          </CardHeader>
          <CardContent>
            {overdue.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing overdue or at risk.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {overdue.map((task) => {
                  const isOverdue = task.deadline && new Date(task.deadline) < new Date();
                  return (
                    <li key={task.id} className="flex items-center justify-between text-sm">
                      <Link href={`/tasks/${task.id}`} className="hover:underline">
                        {task.title}
                      </Link>
                      <span
                        className={
                          isOverdue
                            ? "font-medium text-destructive"
                            : "text-[oklch(0.55_0.13_75)]"
                        }
                      >
                        {task.assignee.name} ·{" "}
                        {task.deadline && format(new Date(task.deadline), "MMM d, HH:mm")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly completion rate</CardTitle>
          </CardHeader>
          <CardContent>
            <CompletionTrendChart data={trend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tasks by category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {categories.map((c) => (
                <div key={c.category} className="flex items-center gap-2 text-sm">
                  <span className="w-32 truncate">{c.category}</span>
                  <div className="h-2 flex-1 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(c.count / maxCategoryCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-muted-foreground">{c.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
