import { describe, expect, it } from "vitest";

import { getMatchingDealIdsForDate } from "./recurrence";

const dailyDeal = {
  id: "daily",
  startDate: "2026-06-01",
  endDate: "2026-06-30",
  recurrenceType: "DAILY",
  weekdays: [],
  monthDays: [],
  periodQuota: 1
} as const;

const weeklyDeal = {
  id: "weekly",
  startDate: "2026-06-01",
  endDate: "2026-06-30",
  recurrenceType: "WEEKLY",
  weekdays: [1, 3],
  monthDays: [],
  periodQuota: 1
} as const;

const monthlyDeal = {
  id: "monthly",
  startDate: "2026-06-01",
  endDate: "2026-06-30",
  recurrenceType: "MONTHLY",
  weekdays: [],
  monthDays: [5, 20],
  periodQuota: 1
} as const;

describe("getMatchingDealIdsForDate", () => {
  it("matches daily deals within their active date range", () => {
    expect(getMatchingDealIdsForDate([dailyDeal], "2026-06-12")).toEqual(["daily"]);
    expect(getMatchingDealIdsForDate([dailyDeal], "2026-07-01")).toEqual([]);
  });

  it("matches weekly deals on configured weekdays only", () => {
    expect(getMatchingDealIdsForDate([weeklyDeal], "2026-06-03")).toEqual(["weekly"]);
    expect(getMatchingDealIdsForDate([weeklyDeal], "2026-06-04")).toEqual([]);
  });

  it("matches monthly deals on configured month days only", () => {
    expect(getMatchingDealIdsForDate([monthlyDeal], "2026-06-05")).toEqual(["monthly"]);
    expect(getMatchingDealIdsForDate([monthlyDeal], "2026-06-06")).toEqual([]);
  });
});
