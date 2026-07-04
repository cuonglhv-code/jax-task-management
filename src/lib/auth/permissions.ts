import type { AppRole } from "@/types/next-auth";
import type { Task } from "@/lib/db/schema";

const ELEVATED_ROLES: AppRole[] = ["manager", "admin_support"];

export type ActorLike = {
  id: string;
  role: AppRole;
};

export function isElevated(actor: ActorLike): boolean {
  return ELEVATED_ROLES.includes(actor.role);
}

/** Can `actor` create/reassign a task to `targetUserId`? */
export function canAssignTo(actor: ActorLike, targetUserId: string): boolean {
  if (isElevated(actor)) return true;
  return actor.id === targetUserId;
}

function isOwnTask(actor: ActorLike, task: Pick<Task, "assigneeId" | "createdById">): boolean {
  return task.assigneeId === actor.id || task.createdById === actor.id;
}

export function canEditTask(
  actor: ActorLike,
  task: Pick<Task, "assigneeId" | "createdById">
): boolean {
  if (isElevated(actor)) return true;
  return isOwnTask(actor, task);
}

export function canDeleteTask(
  actor: ActorLike,
  task: Pick<Task, "assigneeId" | "createdById">
): boolean {
  return canEditTask(actor, task);
}

export function canViewTask(
  actor: ActorLike,
  task: Pick<Task, "assigneeId" | "createdById">
): boolean {
  if (isElevated(actor)) return true;
  return isOwnTask(actor, task);
}

export function canCommentOnTask(
  actor: ActorLike,
  task: Pick<Task, "assigneeId" | "createdById">
): boolean {
  return canViewTask(actor, task);
}

export function canViewDashboard(actor: ActorLike): boolean {
  return actor.role === "manager";
}

export function canManageAllowlist(actor: ActorLike): boolean {
  return isElevated(actor);
}
