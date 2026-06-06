export type DealType = "DAILY" | "ON_DEMAND";
export type RecurrenceType = "DAILY" | "WEEKLY" | "MONTHLY" | "MONTHLY_QUOTA" | "YEARLY_QUOTA";

export type DealSchedule = {
  id: string;
  startDate: string;
  endDate: string;
  recurrenceType: RecurrenceType;
  weekdays: readonly number[];
  monthDays: readonly number[];
  periodQuota: number;
};

export type Deal = DealSchedule & {
  title: string;
  platform: string;
  category: string;
  scenario: string | null;
  type: DealType;
  steps: string;
  url: string | null;
  note: string | null;
  reminderEnabled: boolean;
  reminderTaskTime: string;
  reminderLeadMins: number;
};

export type Completion = {
  dealId: string;
  completedDate: string;
};
