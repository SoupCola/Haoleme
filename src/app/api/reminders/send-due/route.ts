import { NextResponse } from "next/server";

import { scanDueReminders } from "@/lib/service";

export async function GET(request: Request) {
  const configuredSecret = process.env.REMINDER_CRON_SECRET;
  const requestSecret = new URL(request.url).searchParams.get("secret");

  if (!configuredSecret || requestSecret !== configuredSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await scanDueReminders();

  return NextResponse.json({
    ...result,
    count: result.reminders.length,
    reminders: result.reminders.map((reminder) => ({
      ...reminder,
      scheduledAt: reminder.scheduledAt.toISOString()
    }))
  });
}
