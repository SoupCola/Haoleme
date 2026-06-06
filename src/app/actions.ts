"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { changePassword, completeDeal, copyTemplateDeals, deleteDeal, exportDealPassphrase, getCurrentUser, importDealPassphrase, saveDeal, saveReminderSettings, signInUser, signOutUser, signUpUser } from "@/lib/service";
import type { DealInput } from "@/lib/validation";

const SESSION_COOKIE_NAME = "haoleme_session";
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/"
};

function getText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "");
}

function getNumbers(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value));
}

function getDealInput(formData: FormData): DealInput {
  return {
    title: getText(formData, "title"),
    platform: getText(formData, "platform"),
    category: getText(formData, "category"),
    scenario: getText(formData, "scenario"),
    type: getText(formData, "type") as DealInput["type"],
    steps: getText(formData, "steps"),
    url: getText(formData, "url"),
    note: getText(formData, "note"),
    startDate: getText(formData, "startDate"),
    endDate: getText(formData, "endDate"),
    recurrenceType: getText(formData, "recurrenceType") as DealInput["recurrenceType"],
    weekdays: getNumbers(formData, "weekdays"),
    monthDays: getNumbers(formData, "monthDays"),
    periodQuota: Number(getText(formData, "periodQuota") || 1)
  };
}

export async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}

export async function getRequiredUser() {
  const user = await getCurrentUser(await getSessionToken());

  if (!user) {
    throw new Error("请先登录");
  }

  return user;
}

async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt
  });
}

export async function signUpAction(formData: FormData) {
  const input = {
    account: getText(formData, "account"),
    email: getText(formData, "email"),
    password: getText(formData, "password"),
    confirmPassword: getText(formData, "confirmPassword")
  };

  await signUpUser(input);
  const session = await signInUser({ account: input.account, password: input.password });
  await setSessionCookie(session.sessionToken, session.expiresAt);
  revalidatePath("/");
}

export async function signInAction(formData: FormData) {
  const session = await signInUser({ account: getText(formData, "account"), password: getText(formData, "password") });
  await setSessionCookie(session.sessionToken, session.expiresAt);
  revalidatePath("/");
}

export async function changePasswordAction(formData: FormData) {
  const user = await getRequiredUser();
  await changePassword(user.id, {
    currentPassword: getText(formData, "currentPassword"),
    newPassword: getText(formData, "newPassword"),
    confirmPassword: getText(formData, "confirmPassword")
  });
}

export async function signOutAction() {
  const token = await getSessionToken();

  if (token) {
    await signOutUser(token);
  }

  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  revalidatePath("/");
}

export async function saveDealAction(formData: FormData) {
  const user = await getRequiredUser();
  const id = getText(formData, "id");
  await saveDeal(user.id, getDealInput(formData), id || undefined);
}

export async function deleteDealAction(formData: FormData) {
  const user = await getRequiredUser();
  await deleteDeal(user.id, getText(formData, "id"));
}

export async function completeDealAction(formData: FormData) {
  const user = await getRequiredUser();
  await completeDeal(user.id, getText(formData, "dealId"), getText(formData, "completedDate"));
}

export async function copyTemplateDealsAction(formData: FormData) {
  const user = await getRequiredUser();
  await copyTemplateDeals(user.id, getText(formData, "passphrase"));
}

export async function exportDealPassphraseAction(formData: FormData) {
  const user = await getRequiredUser();
  return exportDealPassphrase(user.id, getText(formData, "dealId"));
}

export async function importDealPassphraseAction(formData: FormData) {
  const user = await getRequiredUser();
  await importDealPassphrase(user.id, getText(formData, "passphrase"));
}

export async function saveReminderSettingsAction(formData: FormData) {
  const user = await getRequiredUser();
  await saveReminderSettings(user.id, {
    dealId: getText(formData, "dealId"),
    enabled: getText(formData, "enabled") === "on",
    taskTime: getText(formData, "taskTime"),
    leadMinutes: Number(getText(formData, "leadMinutes"))
  });
}
