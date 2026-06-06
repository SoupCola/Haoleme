import { z } from "zod";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const accountSchema = z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9_-]+$/);

export const dealInputSchema = z
  .object({
    title: z.string().trim().min(1),
    platform: z.string().trim().min(1),
    category: z.string().trim().min(1),
    scenario: z.string().trim().optional(),
    type: z.enum(["DAILY", "ON_DEMAND"]),
    steps: z.string().trim().min(1),
    url: z.string().trim().optional(),
    note: z.string().trim().optional(),
    startDate: dateSchema,
    endDate: dateSchema,
    recurrenceType: z.enum(["DAILY", "WEEKLY", "MONTHLY", "MONTHLY_QUOTA", "YEARLY_QUOTA"]),
    weekdays: z.array(z.number().int().min(0).max(6)),
    monthDays: z.array(z.number().int().min(1).max(31)),
    periodQuota: z.number().int().min(1)
  })
  .superRefine((deal, context) => {
    if (deal.endDate < deal.startDate) {
      context.addIssue({
        code: "custom",
        message: "End date must be on or after start date",
        path: ["endDate"]
      });
    }

    if (deal.recurrenceType === "WEEKLY" && deal.weekdays.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Weekly recurrence needs at least one weekday",
        path: ["weekdays"]
      });
    }

    if (deal.recurrenceType === "MONTHLY" && deal.monthDays.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Monthly recurrence needs at least one month day",
        path: ["monthDays"]
      });
    }
  });

export type DealInput = z.infer<typeof dealInputSchema>;

export const signUpInputSchema = z
  .object({
    account: accountSchema,
    email: z.string().trim().email(),
    password: z.string().min(8),
    confirmPassword: z.string().min(8)
  })
  .superRefine((input, context) => {
    if (input.password !== input.confirmPassword) {
      context.addIssue({
        code: "custom",
        message: "Passwords must match",
        path: ["confirmPassword"]
      });
    }
  });

export const changePasswordInputSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8)
  })
  .superRefine((input, context) => {
    if (input.newPassword !== input.confirmPassword) {
      context.addIssue({
        code: "custom",
        message: "Passwords must match",
        path: ["confirmPassword"]
      });
    }
  });

export const signInInputSchema = z.object({
  account: accountSchema,
  password: z.string().min(1)
});

export const reminderInputSchema = z.object({
  dealId: z.string().min(1),
  enabled: z.boolean(),
  taskTime: timeSchema,
  leadMinutes: z.number().int().min(1).max(10080)
});

export type SignUpInput = z.infer<typeof signUpInputSchema>;
export type SignInInput = z.infer<typeof signInInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
export type ReminderInput = z.infer<typeof reminderInputSchema>;
