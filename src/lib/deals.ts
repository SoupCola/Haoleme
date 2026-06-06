import type { Completion, Deal } from "./types";
import { doesDealMatchDate } from "./recurrence";

function getCompletedDealIds(completions: readonly Completion[], date: string) {
  return new Set(
    completions
      .filter((completion) => completion.completedDate === date)
      .map((completion) => completion.dealId)
  );
}

function getPeriodKey(recurrenceType: Deal["recurrenceType"], date: string) {
  if (recurrenceType === "YEARLY_QUOTA") {
    return date.slice(0, 4);
  }

  return date.slice(0, 7);
}

function getCompletedCountInPeriod(deal: Deal, completions: readonly Completion[], date: string) {
  const periodKey = getPeriodKey(deal.recurrenceType, date);

  return completions.filter((completion) => completion.dealId === deal.id && completion.completedDate.startsWith(periodKey)).length;
}

function isQuotaDealVisible(deal: Deal, completions: readonly Completion[], date: string) {
  return doesDealMatchDate(deal, date) && getCompletedCountInPeriod(deal, completions, date) < deal.periodQuota;
}

function isDealVisible(deal: Deal, completions: readonly Completion[], date: string) {
  if (deal.recurrenceType === "MONTHLY_QUOTA" || deal.recurrenceType === "YEARLY_QUOTA") {
    return isQuotaDealVisible(deal, completions, date);
  }

  const completedToday = getCompletedDealIds(completions, date);

  return doesDealMatchDate(deal, date) && !completedToday.has(deal.id);
}

export function getVisibleDailyDeals(deals: readonly Deal[], completions: readonly Completion[], date: string) {
  return deals.filter((deal) => deal.type === "DAILY" && isDealVisible(deal, completions, date));
}

export function getCompletedDailyDeals(deals: readonly Deal[], completions: readonly Completion[], date: string) {
  const completedToday = getCompletedDealIds(completions, date);

  return deals.filter((deal) => deal.type === "DAILY" && doesDealMatchDate(deal, date) && completedToday.has(deal.id));
}

export function getDailyDealCount(deals: readonly Deal[], date: string) {
  return deals.filter((deal) => deal.type === "DAILY" && doesDealMatchDate(deal, date)).length;
}
