import cron from "node-cron";

import { scanDueReminders } from "./service";

let started = false;

export function startReminderScheduler() {
  if (started) {
    return;
  }

  started = true;

  cron.schedule("* * * * *", async () => {
    try {
      const result = await scanDueReminders();
      console.log(`[scheduler] reminders: scanned=${result.scanned} sent=${result.sent} skipped=${result.skipped} failed=${result.failed}`);
    } catch (error) {
      console.error("[scheduler] scan failed:", error instanceof Error ? error.message : error);
    }
  });

  console.log("[scheduler] reminder cron started (every 1 min)");
}
