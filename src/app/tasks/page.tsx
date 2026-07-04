import { auth } from "@/auth";
import { listVisibleTasks } from "@/lib/db/queries/tasks";
import { getAssignableUsers } from "@/lib/db/queries/users";
import { TasksView } from "@/components/tasks/tasks-view";

export default async function TasksPage() {
  const session = await auth();
  const actor = { id: session!.user.id, role: session!.user.role };

  const [tasks, assignableUsers] = await Promise.all([
    listVisibleTasks(actor),
    getAssignableUsers(actor),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="p-4 pb-0">
        <h1 className="text-2xl font-semibold">My Tasks</h1>
      </div>
      <TasksView tasks={tasks} assignableUsers={assignableUsers} />
    </div>
  );
}
