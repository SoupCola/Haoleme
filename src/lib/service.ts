import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";

import { prisma } from "./prisma";
import { getCompletedDailyDeals, getVisibleDailyDeals } from "./deals";
import { toDeal } from "./mapping";
import { dealInputSchema, reminderInputSchema, signInInputSchema, signUpInputSchema, changePasswordInputSchema, type DealInput, type ReminderInput, type SignInInput, type SignUpInput, type ChangePasswordInput } from "./validation";
import { createSessionExpiry, hashPassword, isSessionActive, verifyPassword } from "./auth";
import { collectDueReminderCandidates } from "./reminders";
import { sendTaskReminderEmail } from "./email";

function parseDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function getDefaultExampleDealInput(): DealInput {
  return {
    title: "示例：支付宝签到领积分",
    platform: "支付宝",
    category: "支付",
    scenario: "",
    type: "DAILY",
    steps: "打开支付宝会员中心，完成签到并领取今日积分。",
    url: "",
    note: "新账号默认示例，可编辑或删除。",
    startDate: "2026-06-01",
    endDate: "2026-12-31",
    recurrenceType: "DAILY",
    weekdays: [],
    monthDays: [],
    periodQuota: 1
  };
}

function toDealCreateData(deal: DealInput, userId?: string, isTemplate = false) {
  return {
    userId,
    isTemplate,
    title: deal.title,
    platform: deal.platform,
    category: deal.category,
    scenario: deal.scenario || null,
    type: deal.type,
    steps: deal.steps,
    url: deal.url || null,
    note: deal.note || null,
    startDate: parseDate(deal.startDate),
    endDate: parseDate(deal.endDate),
    recurrenceType: deal.recurrenceType,
    weekdays: JSON.stringify(deal.weekdays),
    monthDays: JSON.stringify(deal.monthDays),
    periodQuota: deal.periodQuota
  };
}

function toDealShareData(deal: {
  title: string;
  platform: string;
  category: string;
  scenario: string | null;
  type: "DAILY" | "ON_DEMAND";
  steps: string;
  url: string | null;
  note: string | null;
  startDate: Date;
  endDate: Date;
  recurrenceType: "DAILY" | "WEEKLY" | "MONTHLY" | "MONTHLY_QUOTA" | "YEARLY_QUOTA";
  weekdays: string;
  monthDays: string;
  periodQuota: number;
  reminderEnabled: boolean;
  reminderTaskTime: string;
  reminderLeadMins: number;
}) {
  return {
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

function toSharedDealCreateData(userId: string, deal: ReturnType<typeof toDealShareData>) {
  return {
    userId,
    isTemplate: false,
    title: deal.title,
    platform: deal.platform,
    category: deal.category,
    scenario: deal.scenario,
    type: deal.type,
    steps: deal.steps,
    url: deal.url,
    note: deal.note,
    startDate: parseDate(deal.startDate),
    endDate: parseDate(deal.endDate),
    recurrenceType: deal.recurrenceType,
    weekdays: JSON.stringify(deal.weekdays),
    monthDays: JSON.stringify(deal.monthDays),
    periodQuota: deal.periodQuota,
    reminderEnabled: deal.reminderEnabled,
    reminderTaskTime: deal.reminderTaskTime,
    reminderLeadMins: deal.reminderLeadMins
  };
}

function encodeSharePart(value: unknown) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function decodeSharePart(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as ReturnType<typeof toDealShareData>;
}

export async function signUpUser(input: SignUpInput) {
  const userInput = signUpInputSchema.parse(input);
  const passwordHash = await hashPassword(userInput.password);
  const exampleDeal = toDealCreateData(getDefaultExampleDealInput(), undefined, false);

  const user = await prisma.user.create({
    data: {
      account: userInput.account,
      email: userInput.email,
      passwordHash,
      deals: {
        create: {
          isTemplate: exampleDeal.isTemplate,
          title: exampleDeal.title,
          platform: exampleDeal.platform,
          category: exampleDeal.category,
          scenario: exampleDeal.scenario,
          type: exampleDeal.type,
          steps: exampleDeal.steps,
          url: exampleDeal.url,
          note: exampleDeal.note,
          startDate: exampleDeal.startDate,
          endDate: exampleDeal.endDate,
          recurrenceType: exampleDeal.recurrenceType,
          weekdays: exampleDeal.weekdays,
          monthDays: exampleDeal.monthDays,
          periodQuota: exampleDeal.periodQuota
        }
      }
    }
  });

  return { id: user.id, account: user.account, email: user.email };
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const passwordInput = changePasswordInputSchema.parse(input);
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user || !(await verifyPassword(passwordInput.currentPassword, user.passwordHash))) {
    throw new Error("当前密码不正确");
  }

  const passwordHash = await hashPassword(passwordInput.newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  revalidatePath("/");
}

export async function signInUser(input: SignInInput) {
  const credentials = signInInputSchema.parse(input);
  const user = await prisma.user.findUnique({ where: { account: credentials.account } });

  if (!user || !(await verifyPassword(credentials.password, user.passwordHash))) {
    throw new Error("账号或密码不正确");
  }

  const expiresAt = createSessionExpiry();
  const session = await prisma.session.create({
    data: {
      token: randomBytes(32).toString("hex"),
      userId: user.id,
      expiresAt
    }
  });

  return {
    user: { id: user.id, account: user.account, email: user.email },
    sessionToken: session.token,
    expiresAt: session.expiresAt
  };
}

export async function getHomeData(userId: string, date: string) {
  const [dealRecords, completions] = await Promise.all([
    prisma.deal.findMany({ where: { userId }, orderBy: [{ type: "asc" }, { createdAt: "desc" }] }),
    prisma.completion.findMany({ where: { userId } })
  ]);

  const deals = dealRecords.map(toDeal);
  const dailyDeals = deals.filter((deal) => deal.type === "DAILY");
  const onDemandDeals = deals.filter((deal) => deal.type === "ON_DEMAND");
  const visibleDailyDeals = getVisibleDailyDeals(dailyDeals, completions, date);
  const completedDailyDeals = getCompletedDailyDeals(dailyDeals, completions, date);

  return {
    deals,
    dailyDeals,
    visibleDailyDeals,
    completedDailyDeals,
    onDemandDeals,
    completions
  };
}

export async function saveDeal(userId: string, input: DealInput, id?: string) {
  const deal = dealInputSchema.parse(input);
  const data = toDealCreateData(deal, userId, false);

  if (id) {
    await prisma.deal.update({ where: { id, userId }, data });
  } else {
    await prisma.deal.create({ data });
  }

  revalidatePath("/");
}

export async function deleteDeal(userId: string, id: string) {
  await prisma.deal.delete({ where: { id, userId } });
  revalidatePath("/");
}

export async function completeDeal(userId: string, dealId: string, completedDate: string) {
  await prisma.completion.upsert({
    where: { userId_dealId_completedDate: { userId, dealId, completedDate } },
    update: {},
    create: { userId, dealId, completedDate }
  });

  revalidatePath("/");
}

export async function getCurrentUser(token: string | undefined, now = new Date()) {
  if (!token) {
    return null;
  }

  const session = await prisma.session.findUnique({ where: { token }, include: { user: true } });

  if (!session || !isSessionActive(session.expiresAt, now)) {
    return null;
  }

  return { id: session.user.id, account: session.user.account, email: session.user.email };
}

export async function signOutUser(token: string) {
  await prisma.session.deleteMany({ where: { token } });
}

export async function importDealPassphrase(userId: string, passphrase: string) {
  if (!passphrase.startsWith("HLM1:")) {
    throw new Error("任务口令不正确");
  }

  const deal = decodeSharePart(passphrase.slice(5));
  await prisma.deal.create({ data: toSharedDealCreateData(userId, deal) });
  revalidatePath("/");
}

export async function exportDealPassphrase(userId: string, dealId: string) {
  const deals = await prisma.deal.findMany({ where: { id: dealId, userId } });
  const deal = deals[0];

  if (!deal) {
    throw new Error("任务不存在");
  }

  return `HLM1:${encodeSharePart(toDealShareData(deal))}`;
}

export async function copyTemplateDeals(userId: string, passphrase: string) {
  if (!process.env.TEMPLATE_COPY_PASSPHRASE || passphrase !== process.env.TEMPLATE_COPY_PASSPHRASE) {
    throw new Error("模板口令不正确");
  }

  const templates = await prisma.deal.findMany({ where: { isTemplate: true }, orderBy: { createdAt: "asc" } });
  const data = templates.map((template) => ({
    userId,
    isTemplate: false,
    title: template.title,
    platform: template.platform,
    category: template.category,
    scenario: template.scenario,
    type: template.type,
    steps: template.steps,
    url: template.url,
    note: template.note,
    startDate: template.startDate,
    endDate: template.endDate,
    recurrenceType: template.recurrenceType,
    weekdays: template.weekdays,
    monthDays: template.monthDays,
    periodQuota: template.periodQuota,
    reminderEnabled: template.reminderEnabled,
    reminderTaskTime: template.reminderTaskTime,
    reminderLeadMins: template.reminderLeadMins
  }));

  if (data.length > 0) {
    await prisma.deal.createMany({ data });
  }

  revalidatePath("/");
  return data.length;
}

export async function saveReminderSettings(userId: string, input: ReminderInput) {
  const reminder = reminderInputSchema.parse(input);

  await prisma.deal.updateMany({
    where: { id: reminder.dealId, userId },
    data: {
      reminderEnabled: reminder.enabled,
      reminderTaskTime: reminder.taskTime,
      reminderLeadMins: reminder.leadMinutes
    }
  });

  revalidatePath("/");
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

type ReminderDealRecord = Awaited<ReturnType<typeof prisma.deal.findMany>>[number] & {
  user?: { email: string } | null;
};

export async function scanDueReminders(now = new Date()) {
  const today = formatDate(now);
  const dealRecords = (await prisma.deal.findMany({ where: { reminderEnabled: true, isTemplate: false }, include: { user: true } })) as ReminderDealRecord[];
  const completions = await prisma.completion.findMany({ where: { completedDate: { startsWith: today.slice(0, 4) } } });
  const visibleDeals = getVisibleDailyDeals(dealRecords.map(toDeal), completions, today);
  const candidates = collectDueReminderCandidates(visibleDeals, [today], now);
  const reminders = [];

  for (const candidate of candidates) {
    const deal = dealRecords.find((record) => record.id === candidate.dealId);

    if (!deal?.userId || !deal.user?.email) {
      reminders.push({ ...candidate, status: "SKIPPED" });
      continue;
    }

    const existingLog = await prisma.reminderLog.findUnique({ where: { dealId_taskDate_scheduledAt: candidate } });

    if (existingLog?.status === "SENT") {
      reminders.push({ ...candidate, status: "SKIPPED" });
      continue;
    }

    const log = existingLog ?? (await prisma.reminderLog.create({ data: { userId: deal.userId, dealId: candidate.dealId, taskDate: candidate.taskDate, scheduledAt: candidate.scheduledAt } }));

    try {
      await sendTaskReminderEmail({
        to: deal.user.email,
        taskTitle: deal.title,
        taskDate: candidate.taskDate,
        taskTime: deal.reminderTaskTime
      });
      await prisma.reminderLog.update({ where: { id: log.id }, data: { status: "SENT" } });
      reminders.push({ ...candidate, status: "SENT" });
    } catch (error) {
      reminders.push({ ...candidate, status: "FAILED", error: error instanceof Error ? error.message : "邮件发送失败" });
    }
  }

  return {
    scanned: candidates.length,
    sent: reminders.filter((reminder) => reminder.status === "SENT").length,
    skipped: reminders.filter((reminder) => reminder.status === "SKIPPED").length,
    failed: reminders.filter((reminder) => reminder.status === "FAILED").length,
    reminders
  };
}
