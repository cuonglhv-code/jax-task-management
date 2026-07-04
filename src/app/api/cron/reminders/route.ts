import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { sendReminders } from "@/lib/email/send-reminders";

function isAuthorized(authHeader: string | null): boolean {
  if (!process.env.CRON_SECRET) return false;
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const actual = Buffer.from(authHeader ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await sendReminders();
    return NextResponse.json(summary);
  } catch (err) {
    console.error(
      "Reminder cron failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json({ error: "Reminder job failed" }, { status: 500 });
  }
}
