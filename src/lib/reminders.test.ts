import { describe, expect, it } from "vitest";

import { calculateReminderSendAt, collectDueReminderCandidates, isReminderDue } from "./reminders";
import type { Deal } from "./types";

const reminderDeal = {
  id: "deal-1",
  title: "签到领券",
  platform: "支付宝",
  category: "支付",
  scenario: null,
  type: "DAILY",
  steps: "打开支付宝签到",
  url: null,
  note: null,
  startDate: "2026-06-01",
  endDate: "2026-06-30",
  recurrenceType: "DAILY",
  weekdays: [],
  monthDays: [],
  periodQuota: 1,
  reminderEnabled: true,
  reminderTaskTime: "09:00",
  reminderLeadMins: 30
} satisfies Deal;

describe("calculateReminderSendAt", () => {
  it("treats task date and time as China local time", () => {
    const sendAt = calculateReminderSendAt("2026-06-06", "13:10", 5);

    expect(sendAt.toISOString()).toBe("2026-06-06T05:05:00.000Z");
  });

  it("calculates the send time from a task date, execution time, and lead minutes", () => {
    const sendAt = calculateReminderSendAt("2026-06-05", "09:00", 30);

    expect(sendAt.toISOString()).toBe("2026-06-05T00:30:00.000Z");
  });

  it("allows China-local reminders to fall on the previous UTC day", () => {
    const sendAt = calculateReminderSendAt("2026-06-05", "00:10", 60);

    expect(sendAt.toISOString()).toBe("2026-06-04T15:10:00.000Z");
  });
});

describe("isReminderDue", () => {
  it("marks reminders due when the current time reaches the scheduled send time", () => {
    const sendAt = new Date("2026-06-05T08:30:00.000Z");

    expect(isReminderDue(sendAt, new Date("2026-06-05T08:29:59.000Z"))).toBe(false);
    expect(isReminderDue(sendAt, new Date("2026-06-05T08:30:00.000Z"))).toBe(true);
  });
});

describe("collectDueReminderCandidates", () => {
  it("returns enabled reminders whose China-local scheduled send time is due within the date window", () => {
    const candidates = collectDueReminderCandidates([reminderDeal], ["2026-06-05", "2026-06-06"], new Date("2026-06-05T00:30:00.000Z"));

    expect(candidates).toEqual([
      {
        dealId: "deal-1",
        taskDate: "2026-06-05",
        scheduledAt: new Date("2026-06-05T00:30:00.000Z")
      }
    ]);
  });
});
