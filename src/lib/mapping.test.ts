import { describe, expect, it } from "vitest";

import { toDeal } from "./mapping";

const dbDeal = {
  id: "deal-1",
  title: "签到领券",
  platform: "支付宝",
  category: "支付",
  scenario: null,
  type: "DAILY",
  steps: "打开支付宝签到",
  url: null,
  note: null,
  startDate: new Date("2026-06-01T00:00:00.000Z"),
  endDate: new Date("2026-06-30T00:00:00.000Z"),
  recurrenceType: "WEEKLY",
  weekdays: "[1,3,5]",
  monthDays: "[]",
  periodQuota: 1,
  reminderEnabled: true,
  reminderTaskTime: "09:30",
  reminderLeadMins: 60,
  createdAt: new Date("2026-06-01T08:00:00.000Z"),
  updatedAt: new Date("2026-06-01T08:00:00.000Z")
} as const;

describe("toDeal", () => {
  it("maps database records into domain deals with yyyy-mm-dd dates and arrays", () => {
    expect(toDeal(dbDeal)).toEqual({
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
      recurrenceType: "WEEKLY",
      weekdays: [1, 3, 5],
      monthDays: [],
      periodQuota: 1,
      reminderEnabled: true,
      reminderTaskTime: "09:30",
      reminderLeadMins: 60
    });
  });
});
