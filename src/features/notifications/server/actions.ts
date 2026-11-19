"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { requireUser } from "@/lib/auth/server";
import { getDb } from "@/lib/db/client";
import { getI18n } from "@/lib/i18n/server";
import { notificationPreference, pushSubscription } from "@/lib/db/schema";

import { pushConfigured, sendToUser } from "./push";
import { DEFAULT_PREFS } from "./queries";

const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
const optionalTime = z.preprocess((v) => (v === "" || v === undefined ? null : v), hhmm.nullable());
const flag = z.preprocess((v) => v === "on" || v === "true" || v === "1", z.boolean());

const prefsSchema = z.object({
  breakfastOn: flag,
  breakfastTime: optionalTime,
  lunchOn: flag,
  lunchTime: optionalTime,
  dinnerOn: flag,
  dinnerTime: optionalTime,
  workoutReminder: flag,
  workoutMinutesBefore: z.coerce.number().int().min(0).max(240),
  eveningCheck: flag,
  eveningTime: optionalTime,
  quietFrom: optionalTime,
  quietTo: optionalTime,
  maxPerDay: z.coerce.number().int().min(1).max(12),
});

/** Saves the reminder choices; a meal that is switched off keeps no time. */
export async function saveReminderPrefsAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const parsed = prefsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/settings?error=reminders#reminders");
  const p = parsed.data;
  const values = {
    breakfastTime: p.breakfastOn ? (p.breakfastTime ?? DEFAULT_PREFS.breakfastTime) : null,
    lunchTime: p.lunchOn ? (p.lunchTime ?? DEFAULT_PREFS.lunchTime) : null,
    dinnerTime: p.dinnerOn ? (p.dinnerTime ?? DEFAULT_PREFS.dinnerTime) : null,
    workoutReminder: p.workoutReminder,
    workoutMinutesBefore: p.workoutMinutesBefore,
    eveningCheck: p.eveningCheck,
    eveningTime: p.eveningTime ?? DEFAULT_PREFS.eveningTime,
    quietFrom: p.quietFrom,
    quietTo: p.quietTo,
    maxPerDay: p.maxPerDay,
    updatedAt: new Date(),
  };
  await getDb()
    .insert(notificationPreference)
    .values({ userId: session.userId, ...values })
    .onConflictDoUpdate({ target: notificationPreference.userId, set: values });
  revalidatePath("/settings");
  redirect("/settings?saved=reminders#reminders");
}

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

/** Stores this device's push subscription and turns reminders on for the account. */
export async function subscribePushAction(input: unknown): Promise<{ ok: boolean }> {
  const session = await requireUser();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const db = getDb();
  const userAgent = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  const row = { userId: session.userId, endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth, userAgent, failureCount: 0 };
  await db.batch([
    db.insert(pushSubscription).values(row).onConflictDoUpdate({ target: pushSubscription.endpoint, set: row }),
    db
      .insert(notificationPreference)
      .values({ userId: session.userId, ...prefsForInsert(), pushEnabled: true })
      .onConflictDoUpdate({ target: notificationPreference.userId, set: { pushEnabled: true, updatedAt: new Date() } }),
  ]);
  revalidatePath("/settings");
  return { ok: true };
}

function prefsForInsert() {
  const d = DEFAULT_PREFS;
  return {
    breakfastTime: d.breakfastTime,
    lunchTime: d.lunchTime,
    dinnerTime: d.dinnerTime,
    workoutReminder: d.workoutReminder,
    workoutMinutesBefore: d.workoutMinutesBefore,
    eveningCheck: d.eveningCheck,
    eveningTime: d.eveningTime,
    quietFrom: d.quietFrom,
    quietTo: d.quietTo,
    maxPerDay: d.maxPerDay,
  };
}

/** Forgets this device. Other devices keep their reminders. */
export async function unsubscribePushAction(endpoint: string): Promise<{ ok: boolean }> {
  const session = await requireUser();
  if (typeof endpoint !== "string" || !endpoint) return { ok: false };
  await getDb()
    .delete(pushSubscription)
    .where(and(eq(pushSubscription.userId, session.userId), eq(pushSubscription.endpoint, endpoint)));
  revalidatePath("/settings");
  return { ok: true };
}

/** Pushes a test notification to every device of the signed-in user. */
export async function sendTestPushAction(): Promise<{ ok: boolean; delivered: number }> {
  const session = await requireUser();
  if (!pushConfigured()) return { ok: false, delivered: 0 };
  const { t } = await getI18n();
  const delivered = await sendToUser(session.userId, { title: t("push.testTitle"), body: t("push.testBody"), url: "/today" });
  return { ok: delivered > 0, delivered };
}
