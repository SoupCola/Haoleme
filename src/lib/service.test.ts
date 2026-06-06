import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "./prisma";
import { sendTaskReminderEmail } from "./email";
import { hashPassword, verifyPassword } from "./auth";
import {
  changePassword,
  completeDeal,
  copyTemplateDeals,
  exportDealPassphrase,
  getCurrentUser,
  getDefaultExampleDealInput,
  getHomeData,
  importDealPassphrase,
  saveDeal,
  saveReminderSettings,
  scanDueReminders,
  signInUser,
  signOutUser,
  signUpUser
} from "./service";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn()
}));

vi.mock("./email", () => ({
  sendTaskReminderEmail: vi.fn()
}));

vi.mock("./prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn()
    },
    completion: {
      findMany: vi.fn(),
      upsert: vi.fn()
    },
    session: {
      create: vi.fn(),
      deleteMany: vi.fn(),
      findUnique: vi.fn()
    },
    deal: {
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn()
    },
    reminderLog: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn()
    }
  }
}));

describe("getDefaultExampleDealInput", () => {
  it("returns a daily example deal for new users", () => {
    expect(getDefaultExampleDealInput()).toMatchObject({
      title: "示例：支付宝签到领积分",
      type: "DAILY",
      recurrenceType: "DAILY",
      periodQuota: 1
    });
  });
});

describe("signUpUser", () => {
  beforeEach(() => {
    vi.mocked(prisma.$transaction).mockReset();
    vi.mocked(prisma.user.create).mockReset();
    vi.mocked(prisma.user.findUnique).mockReset();
    vi.mocked(prisma.completion.findMany).mockReset();
    vi.mocked(prisma.session.create).mockReset();
    vi.mocked(prisma.deal.create).mockReset();
    vi.mocked(prisma.deal.findMany).mockReset();
  });

  it("creates a user and a default example deal for the new account", async () => {
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: "user-1",
      account: "haoleme",
      email: "me@example.com",
      passwordHash: "hashed-password",
      createdAt: new Date("2026-06-05T08:00:00.000Z"),
      updatedAt: new Date("2026-06-05T08:00:00.000Z")
    });

    const user = await signUpUser({ account: "haoleme", email: "me@example.com", password: "correct horse", confirmPassword: "correct horse" });

    expect(user).toEqual({ id: "user-1", account: "haoleme", email: "me@example.com" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        account: "haoleme",
        email: "me@example.com",
        passwordHash: expect.stringMatching(/^scrypt:/),
        deals: {
          create: expect.objectContaining({
            title: "示例：支付宝签到领积分",
            isTemplate: false
          })
        }
      })
    });
    expect(prisma.deal.create).not.toHaveBeenCalled();
  });

  it("rejects mismatched password confirmation before creating a user", async () => {
    await expect(
      signUpUser({ account: "haoleme", email: "me@example.com", password: "correct horse", confirmPassword: "wrong horse" })
    ).rejects.toThrow();

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe("getHomeData", () => {
  beforeEach(() => {
    vi.mocked(prisma.deal.findMany).mockReset();
    vi.mocked(prisma.completion.findMany).mockReset();
  });

  it("loads only the signed-in user's deals and completions", async () => {
    vi.mocked(prisma.deal.findMany).mockResolvedValue([]);
    vi.mocked(prisma.completion.findMany).mockResolvedValue([]);

    await getHomeData("user-1", "2026-06-05");

    expect(prisma.deal.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: [{ type: "asc" }, { createdAt: "desc" }]
    });
    expect(prisma.completion.findMany).toHaveBeenCalledWith({ where: { userId: "user-1" } });
  });
});

describe("saveDeal", () => {
  beforeEach(() => {
    vi.mocked(prisma.deal.create).mockReset();
    vi.mocked(prisma.deal.update).mockReset();
  });

  it("creates deals for the signed-in user", async () => {
    await saveDeal("user-1", getDefaultExampleDealInput());

    expect(prisma.deal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        title: "示例：支付宝签到领积分"
      })
    });
  });
});

describe("completeDeal", () => {
  beforeEach(() => {
    vi.mocked(prisma.completion.upsert).mockReset();
  });

  it("records completion for the signed-in user and selected date", async () => {
    await completeDeal("user-1", "deal-1", "2026-06-05");

    expect(prisma.completion.upsert).toHaveBeenCalledWith({
      where: { userId_dealId_completedDate: { userId: "user-1", dealId: "deal-1", completedDate: "2026-06-05" } },
      update: {},
      create: { userId: "user-1", dealId: "deal-1", completedDate: "2026-06-05" }
    });
  });
});

describe("changePassword", () => {
  beforeEach(() => {
    vi.mocked(prisma.user.findUnique).mockReset();
    vi.mocked(prisma.user.update).mockReset();
  });

  it("rejects wrong current passwords without updating the user", async () => {
    const passwordHash = await hashPassword("old password");
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "user-1",
      account: "haoleme",
      email: "me@example.com",
      passwordHash,
      createdAt: new Date("2026-06-05T08:00:00.000Z"),
      updatedAt: new Date("2026-06-05T08:00:00.000Z")
    });

    await expect(
      changePassword("user-1", {
        currentPassword: "wrong password",
        newPassword: "new password",
        confirmPassword: "new password"
      })
    ).rejects.toThrow("当前密码不正确");

    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("updates only the signed-in user's password hash", async () => {
    const passwordHash = await hashPassword("old password");
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "user-1",
      account: "haoleme",
      email: "me@example.com",
      passwordHash,
      createdAt: new Date("2026-06-05T08:00:00.000Z"),
      updatedAt: new Date("2026-06-05T08:00:00.000Z")
    });

    await changePassword("user-1", {
      currentPassword: "old password",
      newPassword: "new password",
      confirmPassword: "new password"
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: expect.stringMatching(/^scrypt:/) }
    });
    const updatedHash = vi.mocked(prisma.user.update).mock.calls[0][0].data.passwordHash as string;
    await expect(verifyPassword("old password", updatedHash)).resolves.toBe(false);
    await expect(verifyPassword("new password", updatedHash)).resolves.toBe(true);
  });
});

describe("signInUser", () => {
  beforeEach(() => {
    vi.mocked(prisma.user.findUnique).mockReset();
    vi.mocked(prisma.session.create).mockReset();
  });

  it("creates a persistent session when credentials are valid", async () => {
    const passwordHash = await hashPassword("correct horse");
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "user-1",
      account: "haoleme",
      email: "me@example.com",
      passwordHash,
      createdAt: new Date("2026-06-05T08:00:00.000Z"),
      updatedAt: new Date("2026-06-05T08:00:00.000Z")
    });
    vi.mocked(prisma.session.create).mockResolvedValue({
      id: "session-1",
      token: "session-token",
      userId: "user-1",
      expiresAt: new Date("2026-06-12T08:00:00.000Z"),
      createdAt: new Date("2026-06-05T08:00:00.000Z")
    });

    const result = await signInUser({ account: "haoleme", password: "correct horse" });

    expect(result.user).toEqual({ id: "user-1", account: "haoleme", email: "me@example.com" });
    expect(result.sessionToken).toBe("session-token");
    expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(prisma.session.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        token: expect.any(String),
        expiresAt: expect.any(Date)
      })
    });
  });
});

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.mocked(prisma.session.findUnique).mockReset();
  });

  it("returns the session user when the token is still active", async () => {
    const activeSession = {
      id: "session-1",
      token: "session-token",
      userId: "user-1",
      expiresAt: new Date("2026-06-12T08:00:00.000Z"),
      createdAt: new Date("2026-06-05T08:00:00.000Z"),
      user: {
        id: "user-1",
        account: "haoleme",
        email: "me@example.com",
        passwordHash: "hashed-password",
        createdAt: new Date("2026-06-05T08:00:00.000Z"),
        updatedAt: new Date("2026-06-05T08:00:00.000Z")
      }
    } satisfies Prisma.SessionGetPayload<{ include: { user: true } }>;

    vi.mocked(prisma.session.findUnique).mockResolvedValue(activeSession as never);

    await expect(getCurrentUser("session-token", new Date("2026-06-06T08:00:00.000Z"))).resolves.toEqual({
      id: "user-1",
      account: "haoleme",
      email: "me@example.com"
    });
    expect(prisma.session.findUnique).toHaveBeenCalledWith({
      where: { token: "session-token" },
      include: { user: true }
    });
  });
});

describe("signOutUser", () => {
  beforeEach(() => {
    vi.mocked(prisma.session.deleteMany).mockReset();
  });

  it("removes the persisted session token", async () => {
    await signOutUser("session-token");

    expect(prisma.session.deleteMany).toHaveBeenCalledWith({ where: { token: "session-token" } });
  });
});

describe("copyTemplateDeals", () => {
  beforeEach(() => {
    vi.mocked(prisma.deal.findMany).mockReset();
    vi.mocked(prisma.deal.createMany).mockReset();
    vi.unstubAllEnvs();
  });

  it("copies template deal definitions for the signed-in user when the passphrase matches", async () => {
    vi.stubEnv("TEMPLATE_COPY_PASSPHRASE", "copy-all");
    vi.mocked(prisma.deal.findMany).mockResolvedValue([
      {
        id: "template-1",
        userId: null,
        isTemplate: true,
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
        recurrenceType: "DAILY",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 1,
        reminderEnabled: false,
        reminderTaskTime: "09:00",
        reminderLeadMins: 30,
        createdAt: new Date("2026-06-01T08:00:00.000Z"),
        updatedAt: new Date("2026-06-01T08:00:00.000Z")
      }
    ]);

    await expect(copyTemplateDeals("user-1", "copy-all")).resolves.toBe(1);

    expect(prisma.deal.findMany).toHaveBeenCalledWith({ where: { isTemplate: true }, orderBy: { createdAt: "asc" } });
    expect(prisma.deal.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: "user-1",
          isTemplate: false,
          title: "签到领券",
          reminderEnabled: false
        })
      ]
    });
  });
});

describe("deal passphrases", () => {
  const dealRecord = {
    id: "deal-1",
    userId: "user-1",
    isTemplate: false,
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
    recurrenceType: "DAILY",
    weekdays: "[]",
    monthDays: "[]",
    periodQuota: 1,
    reminderEnabled: true,
    reminderTaskTime: "09:00",
    reminderLeadMins: 5,
    createdAt: new Date("2026-06-01T08:00:00.000Z"),
    updatedAt: new Date("2026-06-01T08:00:00.000Z")
  };

  beforeEach(() => {
    vi.mocked(prisma.deal.findMany).mockReset();
    vi.mocked(prisma.deal.create).mockReset();
  });

  it("exports a signed-in user's task to a share passphrase", async () => {
    vi.mocked(prisma.deal.findMany).mockResolvedValue([dealRecord] as never);

    const passphrase = await exportDealPassphrase("user-1", "deal-1");

    expect(prisma.deal.findMany).toHaveBeenCalledWith({ where: { id: "deal-1", userId: "user-1" } });
    expect(passphrase).toMatch(/^HLM1:/);
    expect(passphrase.length).toBeGreaterThan(20);
  });

  it("imports an exported task passphrase for the signed-in user", async () => {
    vi.mocked(prisma.deal.findMany).mockResolvedValue([dealRecord] as never);
    const passphrase = await exportDealPassphrase("user-1", "deal-1");
    vi.mocked(prisma.deal.create).mockResolvedValue({ ...dealRecord, id: "deal-2" } as never);

    await importDealPassphrase("user-2", passphrase);

    expect(prisma.deal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-2",
        isTemplate: false,
        title: "签到领券",
        reminderEnabled: true,
        reminderLeadMins: 5
      })
    });
  });
});

describe("saveReminderSettings", () => {
  beforeEach(() => {
    vi.mocked(prisma.deal.updateMany).mockReset();
  });

  it("updates reminder settings only on the signed-in user's task", async () => {
    await saveReminderSettings("user-1", { dealId: "deal-1", enabled: true, taskTime: "09:30", leadMinutes: 60 });

    expect(prisma.deal.updateMany).toHaveBeenCalledWith({
      where: { id: "deal-1", userId: "user-1" },
      data: { reminderEnabled: true, reminderTaskTime: "09:30", reminderLeadMins: 60 }
    });
  });
});

describe("scanDueReminders", () => {
  function buildReminderDeal(overrides: Partial<Record<string, unknown>> = {}) {
    return {
      id: "deal-1",
      userId: "user-1",
      user: { email: "me@example.com" },
      isTemplate: false,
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
      recurrenceType: "DAILY",
      weekdays: "[]",
      monthDays: "[]",
      periodQuota: 1,
      reminderEnabled: true,
      reminderTaskTime: "09:00",
      reminderLeadMins: 30,
      createdAt: new Date("2026-06-01T08:00:00.000Z"),
      updatedAt: new Date("2026-06-01T08:00:00.000Z"),
      ...overrides
    };
  }

  beforeEach(() => {
    vi.mocked(prisma.deal.findMany).mockReset();
    vi.mocked(prisma.completion.findMany).mockReset();
    vi.mocked(prisma.reminderLog.findUnique).mockReset();
    vi.mocked(prisma.reminderLog.create).mockReset();
    vi.mocked(prisma.reminderLog.update).mockReset();
    vi.mocked(sendTaskReminderEmail).mockReset();
  });

  it("sends a due reminder for a visible daily task and marks the log as sent", async () => {
    const scheduledAt = new Date("2026-06-05T00:30:00.000Z");
    vi.mocked(prisma.deal.findMany).mockResolvedValue([buildReminderDeal()] as never);
    vi.mocked(prisma.completion.findMany).mockResolvedValue([]);
    vi.mocked(prisma.reminderLog.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.reminderLog.create).mockResolvedValue({
      id: "log-1",
      userId: "user-1",
      dealId: "deal-1",
      taskDate: "2026-06-05",
      scheduledAt,
      status: "PENDING",
      createdAt: new Date("2026-06-05T00:30:00.000Z")
    });
    vi.mocked(prisma.reminderLog.update).mockResolvedValue({
      id: "log-1",
      userId: "user-1",
      dealId: "deal-1",
      taskDate: "2026-06-05",
      scheduledAt,
      status: "SENT",
      createdAt: new Date("2026-06-05T00:30:00.000Z")
    });
    vi.mocked(sendTaskReminderEmail).mockResolvedValue(undefined);

    const result = await scanDueReminders(new Date("2026-06-05T00:30:00.000Z"));

    expect(prisma.deal.findMany).toHaveBeenCalledWith({ where: { reminderEnabled: true, isTemplate: false }, include: { user: true } });
    expect(prisma.completion.findMany).toHaveBeenCalledWith({ where: { completedDate: { startsWith: "2026" } } });
    expect(sendTaskReminderEmail).toHaveBeenCalledWith({
      to: "me@example.com",
      taskTitle: "签到领券",
      taskDate: "2026-06-05",
      taskTime: "09:00"
    });
    expect(prisma.reminderLog.update).toHaveBeenCalledWith({ where: { id: "log-1" }, data: { status: "SENT" } });
    expect(result).toEqual({
      scanned: 1,
      sent: 1,
      skipped: 0,
      failed: 0,
      reminders: [{ dealId: "deal-1", taskDate: "2026-06-05", scheduledAt, status: "SENT" }]
    });
  });

  it("does not send when the task is already completed for the task date", async () => {
    vi.mocked(prisma.deal.findMany).mockResolvedValue([buildReminderDeal()] as never);
    vi.mocked(prisma.completion.findMany).mockResolvedValue([{ userId: "user-1", dealId: "deal-1", completedDate: "2026-06-05", createdAt: new Date("2026-06-05T08:00:00.000Z") }] as never);

    const result = await scanDueReminders(new Date("2026-06-05T00:30:00.000Z"));

    expect(sendTaskReminderEmail).not.toHaveBeenCalled();
    expect(prisma.reminderLog.create).not.toHaveBeenCalled();
    expect(result).toEqual({ scanned: 0, sent: 0, skipped: 0, failed: 0, reminders: [] });
  });

  it("does not resend a reminder that is already marked sent", async () => {
    const scheduledAt = new Date("2026-06-05T00:30:00.000Z");
    vi.mocked(prisma.deal.findMany).mockResolvedValue([buildReminderDeal()] as never);
    vi.mocked(prisma.completion.findMany).mockResolvedValue([]);
    vi.mocked(prisma.reminderLog.findUnique).mockResolvedValue({
      id: "log-1",
      userId: "user-1",
      dealId: "deal-1",
      taskDate: "2026-06-05",
      scheduledAt,
      status: "SENT",
      createdAt: new Date("2026-06-05T00:30:00.000Z")
    });

    const result = await scanDueReminders(new Date("2026-06-05T00:30:00.000Z"));

    expect(sendTaskReminderEmail).not.toHaveBeenCalled();
    expect(prisma.reminderLog.update).not.toHaveBeenCalled();
    expect(result).toEqual({
      scanned: 1,
      sent: 0,
      skipped: 1,
      failed: 0,
      reminders: [{ dealId: "deal-1", taskDate: "2026-06-05", scheduledAt, status: "SKIPPED" }]
    });
  });

  it("keeps a reminder pending when email sending fails", async () => {
    const scheduledAt = new Date("2026-06-05T00:30:00.000Z");
    vi.mocked(prisma.deal.findMany).mockResolvedValue([buildReminderDeal()] as never);
    vi.mocked(prisma.completion.findMany).mockResolvedValue([]);
    vi.mocked(prisma.reminderLog.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.reminderLog.create).mockResolvedValue({
      id: "log-1",
      userId: "user-1",
      dealId: "deal-1",
      taskDate: "2026-06-05",
      scheduledAt,
      status: "PENDING",
      createdAt: new Date("2026-06-05T00:30:00.000Z")
    });
    vi.mocked(sendTaskReminderEmail).mockRejectedValue(new Error("SMTP 配置不完整"));

    const result = await scanDueReminders(new Date("2026-06-05T00:30:00.000Z"));

    expect(prisma.reminderLog.update).not.toHaveBeenCalled();
    expect(result).toEqual({
      scanned: 1,
      sent: 0,
      skipped: 0,
      failed: 1,
      reminders: [{ dealId: "deal-1", taskDate: "2026-06-05", scheduledAt, status: "FAILED", error: "SMTP 配置不完整" }]
    });
  });
});
