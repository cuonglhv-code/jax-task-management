import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tasks, type Task } from "@/lib/db/schema";
import { getCalendarClientForUser } from "./client";

function toEventBody(task: Task) {
  if (!task.deadline) return null;
  const date = new Date(task.deadline).toISOString().slice(0, 10);
  return {
    summary: task.title,
    description: task.description ?? undefined,
    start: { date },
    end: { date },
  };
}

/**
 * Pushes a task's deadline to the assignee's Google Calendar (one-way sync).
 * Silently no-ops if the assignee never granted Calendar access or their
 * token is invalid — calendar sync must never block task operations.
 */
export async function syncTaskToCalendar(task: Task): Promise<void> {
  const calendar = await getCalendarClientForUser(task.assigneeId);
  if (!calendar) return;

  const eventBody = toEventBody(task);

  try {
    if (!eventBody) {
      // No deadline anymore: remove any existing event.
      if (task.googleEventId) {
        await calendar.events
          .delete({ calendarId: "primary", eventId: task.googleEventId })
          .catch(() => undefined);
        await db.update(tasks).set({ googleEventId: null }).where(eq(tasks.id, task.id));
      }
      return;
    }

    if (task.googleEventId) {
      await calendar.events.patch({
        calendarId: "primary",
        eventId: task.googleEventId,
        requestBody: eventBody,
      });
    } else {
      const { data } = await calendar.events.insert({
        calendarId: "primary",
        requestBody: eventBody,
      });
      if (data.id) {
        await db
          .update(tasks)
          .set({ googleEventId: data.id })
          .where(eq(tasks.id, task.id));
      }
    }
  } catch {
    // Best-effort sync; a Calendar API failure should never fail the task mutation.
  }
}

export async function removeTaskFromCalendar(task: Task): Promise<void> {
  if (!task.googleEventId) return;

  const calendar = await getCalendarClientForUser(task.assigneeId);
  if (!calendar) return;

  try {
    await calendar.events.delete({
      calendarId: "primary",
      eventId: task.googleEventId,
    });
  } catch {
    // Event may already be gone; nothing more to do.
  }
}
