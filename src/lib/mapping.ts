import type { Deal } from "./types";

type DealRecord = Omit<Deal, "startDate" | "endDate" | "weekdays" | "monthDays"> & {
  startDate: Date;
  endDate: Date;
  weekdays: string;
  monthDays: string;
};

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function toDeal(deal: DealRecord): Deal {
  return {
    id: deal.id,
    title: deal.title,
    platform: deal.platform,
    category: deal.category,
    scenario: deal.scenario,
    type: deal.type,
    steps: deal.steps,
    url: deal.url,
    note: deal.note,
    startDate: formatDate(deal.startDate),
    endDate: formatDate(deal.endDate),
    recurrenceType: deal.recurrenceType,
    weekdays: JSON.parse(deal.weekdays) as number[],
    monthDays: JSON.parse(deal.monthDays) as number[],
    periodQuota: deal.periodQuota,
    reminderEnabled: deal.reminderEnabled,
    reminderTaskTime: deal.reminderTaskTime,
    reminderLeadMins: deal.reminderLeadMins
  };
}
