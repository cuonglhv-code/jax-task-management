import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  boolean,
  uuid,
  jsonb,
  date,
  uniqueIndex,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const roleEnum = pgEnum("role", [
  "manager",
  "sales",
  "teacher",
  "customer_care",
  "admin_support",
]);

export const priorityEnum = pgEnum("priority", ["low", "mid", "high"]);
export const statusEnum = pgEnum("status", ["todo", "doing", "done"]);
export const activityActionEnum = pgEnum("activity_action", [
  "created",
  "reassigned",
  "status_changed",
  "edited",
]);
export const notificationTypeEnum = pgEnum("notification_type", [
  "assigned",
  "due_soon",
  "overdue",
  "commented",
]);
export const reminderTypeEnum = pgEnum("reminder_type", [
  "due_soon",
  "overdue",
  "digest",
]);

export const allowlist = pgTable("allowlist", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  assignedRole: roleEnum("assigned_role").notNull(),
  invitedBy: uuid("invited_by").references((): AnyPgColumn => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  avatarColor: text("avatar_color").notNull().default("#1d4ed8"),
  isActive: boolean("is_active").notNull().default(true),
  googleRefreshTokenEncrypted: text("google_refresh_token_encrypted"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category"),
    priority: priorityEnum("priority").notNull().default("mid"),
    status: statusEnum("status").notNull().default("todo"),
    deadline: timestamp("deadline", { withTimezone: true }),
    assigneeId: uuid("assignee_id")
      .notNull()
      .references(() => users.id),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    googleEventId: text("google_event_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    // listVisibleTasks / getWorkload / send-reminders all filter by assignee
    index("tasks_assignee_id_idx").on(table.assigneeId),
    index("tasks_created_by_id_idx").on(table.createdById),
    // getDueSoonTasks / getOverdueTasks / getOverdueAndAtRisk filter on
    // (status != 'done' AND deadline <= X) together
    index("tasks_status_deadline_idx").on(table.status, table.deadline),
  ]
);

export const taskComments = pgTable(
  "task_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_comments_task_id_idx").on(table.taskId)]
);

export const taskActivityLog = pgTable(
  "task_activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id),
    action: activityActionEnum("action").notNull(),
    detail: jsonb("detail"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_activity_log_task_id_idx").on(table.taskId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // getUnreadCount / listNotifications filter by (userId, read) together
    index("notifications_user_id_read_idx").on(table.userId, table.read),
  ]
);

export const reminderLog = pgTable(
  "reminder_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id").references(() => tasks.id, {
      onDelete: "cascade",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    reminderType: reminderTypeEnum("reminder_type").notNull(),
    sentDate: date("sent_date").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("reminder_log_task_type_date_idx").on(
      table.taskId,
      table.reminderType,
      table.sentDate
    ),
    uniqueIndex("reminder_log_user_type_date_idx").on(
      table.userId,
      table.reminderType,
      table.sentDate
    ),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  assignedTasks: many(tasks, { relationName: "assignee" }),
  createdTasks: many(tasks, { relationName: "creator" }),
  comments: many(taskComments),
  notifications: many(notifications),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
    relationName: "assignee",
  }),
  createdBy: one(users, {
    fields: [tasks.createdById],
    references: [users.id],
    relationName: "creator",
  }),
  comments: many(taskComments),
  activityLog: many(taskActivityLog),
}));

export const taskCommentsRelations = relations(taskComments, ({ one }) => ({
  task: one(tasks, { fields: [taskComments.taskId], references: [tasks.id] }),
  author: one(users, {
    fields: [taskComments.authorId],
    references: [users.id],
  }),
}));

export const taskActivityLogRelations = relations(
  taskActivityLog,
  ({ one }) => ({
    task: one(tasks, {
      fields: [taskActivityLog.taskId],
      references: [tasks.id],
    }),
    actor: one(users, {
      fields: [taskActivityLog.actorId],
      references: [users.id],
    }),
  })
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
  task: one(tasks, { fields: [notifications.taskId], references: [tasks.id] }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskComment = typeof taskComments.$inferSelect;
export type TaskActivityLog = typeof taskActivityLog.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type AllowlistEntry = typeof allowlist.$inferSelect;
