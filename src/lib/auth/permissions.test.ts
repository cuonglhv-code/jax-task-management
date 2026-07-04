import { describe, expect, test } from "vitest";
import {
  canAssignTo,
  canCommentOnTask,
  canDeleteTask,
  canEditTask,
  canManageAllowlist,
  canViewDashboard,
  canViewTask,
  isElevated,
  type ActorLike,
} from "./permissions";

const manager: ActorLike = { id: "u-manager", role: "manager" };
const adminSupport: ActorLike = { id: "u-admin", role: "admin_support" };
const sales: ActorLike = { id: "u-sales", role: "sales" };
const teacher: ActorLike = { id: "u-teacher", role: "teacher" };
const customerCare: ActorLike = { id: "u-cc", role: "customer_care" };

function taskAssignedTo(userId: string) {
  return { assigneeId: userId, createdById: "someone-else" };
}

function taskCreatedBy(userId: string) {
  return { assigneeId: "someone-else", createdById: userId };
}

function unrelatedTask() {
  return { assigneeId: "other-a", createdById: "other-b" };
}

describe("isElevated", () => {
  test("manager and admin_support are elevated", () => {
    expect(isElevated(manager)).toBe(true);
    expect(isElevated(adminSupport)).toBe(true);
  });

  test("sales, teacher, and customer_care are not elevated", () => {
    expect(isElevated(sales)).toBe(false);
    expect(isElevated(teacher)).toBe(false);
    expect(isElevated(customerCare)).toBe(false);
  });
});

describe("canAssignTo", () => {
  test("elevated roles can assign to anyone", () => {
    expect(canAssignTo(manager, "anyone")).toBe(true);
    expect(canAssignTo(adminSupport, "anyone")).toBe(true);
  });

  test("non-elevated roles can assign to themselves", () => {
    expect(canAssignTo(sales, sales.id)).toBe(true);
  });

  test("non-elevated roles cannot assign to someone else", () => {
    expect(canAssignTo(sales, "another-user")).toBe(false);
    expect(canAssignTo(teacher, "another-user")).toBe(false);
    expect(canAssignTo(customerCare, "another-user")).toBe(false);
  });
});

describe("canEditTask / canDeleteTask", () => {
  test("elevated roles can edit any task regardless of ownership", () => {
    expect(canEditTask(manager, unrelatedTask())).toBe(true);
    expect(canEditTask(adminSupport, unrelatedTask())).toBe(true);
  });

  test("non-elevated actor can edit a task they are assigned to", () => {
    expect(canEditTask(teacher, taskAssignedTo(teacher.id))).toBe(true);
  });

  test("non-elevated actor can edit a task they created (even if assigned elsewhere)", () => {
    expect(canEditTask(teacher, taskCreatedBy(teacher.id))).toBe(true);
  });

  test("non-elevated actor cannot edit a task with no relation to them", () => {
    expect(canEditTask(teacher, unrelatedTask())).toBe(false);
  });

  test("canDeleteTask mirrors canEditTask", () => {
    expect(canDeleteTask(sales, taskAssignedTo(sales.id))).toBe(true);
    expect(canDeleteTask(sales, unrelatedTask())).toBe(false);
  });
});

describe("canViewTask / canCommentOnTask", () => {
  test("elevated roles can view/comment on any task", () => {
    expect(canViewTask(manager, unrelatedTask())).toBe(true);
    expect(canCommentOnTask(adminSupport, unrelatedTask())).toBe(true);
  });

  test("non-elevated actor can view/comment on their own tasks only", () => {
    expect(canViewTask(customerCare, taskAssignedTo(customerCare.id))).toBe(true);
    expect(canCommentOnTask(customerCare, taskCreatedBy(customerCare.id))).toBe(true);
    expect(canViewTask(customerCare, unrelatedTask())).toBe(false);
    expect(canCommentOnTask(customerCare, unrelatedTask())).toBe(false);
  });
});

describe("canViewDashboard", () => {
  test("only manager can view the dashboard", () => {
    expect(canViewDashboard(manager)).toBe(true);
  });

  test("admin_support cannot view the dashboard despite being elevated", () => {
    expect(canViewDashboard(adminSupport)).toBe(false);
  });

  test("non-elevated roles cannot view the dashboard", () => {
    expect(canViewDashboard(sales)).toBe(false);
    expect(canViewDashboard(teacher)).toBe(false);
    expect(canViewDashboard(customerCare)).toBe(false);
  });
});

describe("canManageAllowlist", () => {
  test("manager and admin_support can manage the allowlist", () => {
    expect(canManageAllowlist(manager)).toBe(true);
    expect(canManageAllowlist(adminSupport)).toBe(true);
  });

  test("non-elevated roles cannot manage the allowlist", () => {
    expect(canManageAllowlist(sales)).toBe(false);
    expect(canManageAllowlist(teacher)).toBe(false);
    expect(canManageAllowlist(customerCare)).toBe(false);
  });
});
