import { describe, expect, it } from "vitest";

import { dealInputSchema, reminderInputSchema, signInInputSchema, signUpInputSchema, changePasswordInputSchema } from "./validation";

describe("dealInputSchema", () => {
  it("accepts a weekly daily deal with selected weekdays", () => {
    const result = dealInputSchema.safeParse({
      title: "支付宝签到",
      platform: "支付宝",
      category: "支付",
      scenario: "",
      type: "DAILY",
      steps: "打开支付宝领取今日权益",
      url: "",
      note: "",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      recurrenceType: "WEEKLY",
      weekdays: [1, 3, 5],
      monthDays: [],
      periodQuota: 1
    });

    expect(result.success).toBe(true);
  });

  it("rejects date ranges where the end date is before the start date", () => {
    const result = dealInputSchema.safeParse({
      title: "打车券",
      platform: "滴滴",
      category: "出行",
      scenario: "出行",
      type: "ON_DEMAND",
      steps: "打开 App 领取",
      url: "",
      note: "",
      startDate: "2026-06-30",
      endDate: "2026-06-01",
      recurrenceType: "DAILY",
      weekdays: [],
      monthDays: [],
      periodQuota: 1
    });

    expect(result.success).toBe(false);
  });

  it("requires weekdays for weekly recurrence", () => {
    const result = dealInputSchema.safeParse({
      title: "会员日",
      platform: "美团",
      category: "外卖",
      scenario: "外卖",
      type: "DAILY",
      steps: "进入会员中心",
      url: "",
      note: "",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      recurrenceType: "WEEKLY",
      weekdays: [],
      monthDays: [],
      periodQuota: 1
    });

    expect(result.success).toBe(false);
  });

  it("requires month days for monthly recurrence", () => {
    const result = dealInputSchema.safeParse({
      title: "每月领券",
      platform: "京东",
      category: "购物",
      scenario: "购物",
      type: "DAILY",
      steps: "进入领券中心",
      url: "",
      note: "",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      recurrenceType: "MONTHLY",
      weekdays: [],
      monthDays: [],
      periodQuota: 1
    });

    expect(result.success).toBe(false);
  });
});

describe("signUpInputSchema", () => {
  it("accepts account, email, password, and matching password confirmation", () => {
    const result = signUpInputSchema.safeParse({
      account: "haoleme",
      email: "me@example.com",
      password: "correct horse",
      confirmPassword: "correct horse"
    });

    expect(result.success).toBe(true);
  });

  it("rejects mismatched password confirmation", () => {
    const result = signUpInputSchema.safeParse({
      account: "haoleme",
      email: "me@example.com",
      password: "correct horse",
      confirmPassword: "wrong horse"
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid emails", () => {
    const result = signUpInputSchema.safeParse({
      account: "haoleme",
      email: "not-email",
      password: "correct horse",
      confirmPassword: "correct horse"
    });

    expect(result.success).toBe(false);
  });
});

describe("changePasswordInputSchema", () => {
  it("accepts current password, new password, and matching confirmation", () => {
    const result = changePasswordInputSchema.safeParse({
      currentPassword: "old password",
      newPassword: "new password",
      confirmPassword: "new password"
    });

    expect(result.success).toBe(true);
  });

  it("rejects mismatched new password confirmation", () => {
    const result = changePasswordInputSchema.safeParse({
      currentPassword: "old password",
      newPassword: "new password",
      confirmPassword: "different password"
    });

    expect(result.success).toBe(false);
  });
});

describe("signInInputSchema", () => {
  it("accepts account and password credentials", () => {
    const result = signInInputSchema.safeParse({ account: "haoleme", password: "correct horse" });

    expect(result.success).toBe(true);
  });
});

describe("reminderInputSchema", () => {
  it("accepts enabled reminder settings with time and lead minutes", () => {
    const result = reminderInputSchema.safeParse({ dealId: "deal-1", enabled: true, taskTime: "09:00", leadMinutes: 30 });

    expect(result.success).toBe(true);
  });

  it("rejects custom lead minutes outside the supported range", () => {
    const result = reminderInputSchema.safeParse({ dealId: "deal-1", enabled: true, taskTime: "09:00", leadMinutes: 10081 });

    expect(result.success).toBe(false);
  });
});
