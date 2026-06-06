import { describe, expect, it } from "vitest";

import { getCompletedDailyDeals, getVisibleDailyDeals } from "./deals";
import type { Deal } from "./types";

const baseDeal = {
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
  reminderEnabled: false,
  reminderTaskTime: "09:00",
  reminderLeadMins: 30
} as const;

const monthlyQuotaDeal = {
  ...baseDeal,
  id: "monthly-quota",
  recurrenceType: "MONTHLY_QUOTA",
  periodQuota: 3
} satisfies Deal;

const yearlyQuotaDeal = {
  ...baseDeal,
  id: "yearly-quota",
  recurrenceType: "YEARLY_QUOTA",
  endDate: "2026-12-31",
  periodQuota: 2
} satisfies Deal;

describe("getVisibleDailyDeals", () => {
  it("returns matching daily deals that are not completed on the selected day", () => {
    const visible = getVisibleDailyDeals([baseDeal], [], "2026-06-05");

    expect(visible.map((deal) => deal.id)).toEqual(["deal-1"]);
  });

  it("hides daily deals completed on the selected day", () => {
    const visible = getVisibleDailyDeals([baseDeal], [{ dealId: "deal-1", completedDate: "2026-06-05" }], "2026-06-05");

    expect(visible).toEqual([]);
  });

  it("does not hide daily deals completed on a different day", () => {
    const visible = getVisibleDailyDeals([baseDeal], [{ dealId: "deal-1", completedDate: "2026-06-05" }], "2026-06-06");

    expect(visible.map((deal) => deal.id)).toEqual(["deal-1"]);
  });

  it("shows monthly quota deals every day until the monthly quota is reached", () => {
    const visibleBeforeQuota = getVisibleDailyDeals(
      [monthlyQuotaDeal],
      [
        { dealId: "monthly-quota", completedDate: "2026-06-02" },
        { dealId: "monthly-quota", completedDate: "2026-06-10" }
      ],
      "2026-06-20"
    );
    const visibleAfterQuota = getVisibleDailyDeals(
      [monthlyQuotaDeal],
      [
        { dealId: "monthly-quota", completedDate: "2026-06-02" },
        { dealId: "monthly-quota", completedDate: "2026-06-10" },
        { dealId: "monthly-quota", completedDate: "2026-06-15" }
      ],
      "2026-06-20"
    );

    expect(visibleBeforeQuota.map((deal) => deal.id)).toEqual(["monthly-quota"]);
    expect(visibleAfterQuota).toEqual([]);
  });

  it("shows yearly quota deals every day until the yearly quota is reached", () => {
    const visibleBeforeQuota = getVisibleDailyDeals([yearlyQuotaDeal], [{ dealId: "yearly-quota", completedDate: "2026-02-02" }], "2026-06-20");
    const visibleAfterQuota = getVisibleDailyDeals(
      [yearlyQuotaDeal],
      [
        { dealId: "yearly-quota", completedDate: "2026-02-02" },
        { dealId: "yearly-quota", completedDate: "2026-05-10" }
      ],
      "2026-06-20"
    );

    expect(visibleBeforeQuota.map((deal) => deal.id)).toEqual(["yearly-quota"]);
    expect(visibleAfterQuota).toEqual([]);
  });
});

describe("getCompletedDailyDeals", () => {
  it("returns matching daily deals completed on the selected day", () => {
    const completed = getCompletedDailyDeals([baseDeal], [{ dealId: "deal-1", completedDate: "2026-06-05" }], "2026-06-05");

    expect(completed.map((deal) => deal.id)).toEqual(["deal-1"]);
  });

  it("does not return deals completed on a different day", () => {
    const completed = getCompletedDailyDeals([baseDeal], [{ dealId: "deal-1", completedDate: "2026-06-05" }], "2026-06-06");

    expect(completed).toEqual([]);
  });
});
