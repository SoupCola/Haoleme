import type { DealSchedule } from "./types";

function parseLocalDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function doesDealMatchDate(deal: DealSchedule, date: string) {
  if (date < deal.startDate || date > deal.endDate) {
    return false;
  }

  const localDate = parseLocalDate(date);

  if (deal.recurrenceType === "DAILY" || deal.recurrenceType === "MONTHLY_QUOTA" || deal.recurrenceType === "YEARLY_QUOTA") {
    return true;
  }

  if (deal.recurrenceType === "WEEKLY") {
    return deal.weekdays.includes(localDate.getDay());
  }

  return deal.monthDays.includes(localDate.getDate());
}

export function getMatchingDealIdsForDate(deals: readonly DealSchedule[], date: string) {
  return deals.filter((deal) => doesDealMatchDate(deal, date)).map((deal) => deal.id);
}
