import type { Deal } from "./types";

const CHINA_TIMEZONE_OFFSET_MS = 8 * 60 * 60 * 1000;

export function calculateReminderSendAt(taskDate: string, taskTime: string, leadMinutes: number) {
  const [year, month, day] = taskDate.split("-").map(Number);
  const [hour, minute] = taskTime.split(":").map(Number);
  const executionAt = new Date(Date.UTC(year, month - 1, day, hour, minute) - CHINA_TIMEZONE_OFFSET_MS);

  return new Date(executionAt.getTime() - leadMinutes * 60 * 1000);
}

export function isReminderDue(sendAt: Date, now = new Date()) {
  return sendAt.getTime() <= now.getTime();
}

export function collectDueReminderCandidates(deals: readonly Deal[], taskDates: readonly string[], now = new Date()) {
  return deals.flatMap((deal) => {
    if (!deal.reminderEnabled) {
      return [];
    }

    return taskDates
      .map((taskDate) => ({
        dealId: deal.id,
        taskDate,
        scheduledAt: calculateReminderSendAt(taskDate, deal.reminderTaskTime, deal.reminderLeadMins)
      }))
      .filter((candidate) => isReminderDue(candidate.scheduledAt, now));
  });
}
