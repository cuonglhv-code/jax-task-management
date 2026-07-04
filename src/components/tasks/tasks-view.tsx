"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TaskList } from "./task-list";
import { TaskKanban } from "./task-kanban";
import { TaskCalendar } from "./task-calendar";
import { TaskFormDialog } from "./task-form-dialog";
import type { TaskWithRelations } from "@/lib/db/queries/tasks";
import type { User } from "@/lib/db/schema";

const ALL = "__all__";

export function TasksView({
  tasks,
  assignableUsers,
}: {
  tasks: TaskWithRelations[];
  assignableUsers: User[];
}) {
  const [category, setCategory] = useState(ALL);
  const [priority, setPriority] = useState(ALL);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) if (t.category) set.add(t.category);
    return [...set].sort();
  }, [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (category !== ALL && t.category !== category) return false;
      if (priority !== ALL && t.priority !== priority) return false;
      return true;
    });
  }, [tasks, category, priority]);

  return (
    <Tabs defaultValue="list" className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <TabsList>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="kanban">Kanban</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <Select
            value={category}
            onValueChange={(v) => setCategory(v ?? ALL)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={priority}
            onValueChange={(v) => setPriority(v ?? ALL)}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All priorities</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="mid">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
          <TaskFormDialog assignableUsers={assignableUsers} />
        </div>
      </div>
      <TabsContent value="list" className="m-0 flex-1">
        <TaskList tasks={filtered} />
      </TabsContent>
      <TabsContent value="kanban" className="m-0 flex-1">
        <TaskKanban tasks={filtered} />
      </TabsContent>
      <TabsContent value="calendar" className="m-0 flex-1">
        <TaskCalendar tasks={filtered} />
      </TabsContent>
    </Tabs>
  );
}
