import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { notificationPreference, pushSubscription, type NotificationPreference } from "@/lib/db/schema";

import type { ReminderPrefs } from "../domain/reminders";

/** Defaults for a user who has never saved the card: meals on at usual times, workout and evening on. */
export const DEFAULT_PREFS: ReminderPrefs = {
  pushEnabled: false,
  breakfastTime: "08:30",
  lunchTime: "12:30",
  dinnerTime: "19:30",
  workoutReminder: true,
  workoutMinutesBefore: 30,
  eveningCheck: true,
  eveningTime: "20:30",
  quietFrom: "22:00",
  quietTo: "07:00",
  maxPerDay: 4,
};

const hhmm = (t: string | null): string | null => (t ? t.slice(0, 5) : null);

export function toReminderPrefs(row: NotificationPreference | null | undefined): ReminderPrefs {
  if (!row) return DEFAULT_PREFS;
  return {
    pushEnabled: row.pushEnabled,
    breakfastTime: hhmm(row.breakfastTime),
    lunchTime: hhmm(row.lunchTime),
    dinnerTime: hhmm(row.dinnerTime),
    workoutReminder: row.workoutReminder,
    workoutMinutesBefore: row.workoutMinutesBefore,
    eveningCheck: row.eveningCheck,
    eveningTime: hhmm(row.eveningTime),
    quietFrom: hhmm(row.quietFrom),
    quietTo: hhmm(row.quietTo),
    maxPerDay: row.maxPerDay,
  };
}

export async function getReminderPrefs(userId: string): Promise<{ prefs: ReminderPrefs; saved: boolean }> {
  const rows = await getDb().select().from(notificationPreference).where(eq(notificationPreference.userId, userId)).limit(1);
  return { prefs: toReminderPrefs(rows[0]), saved: rows.length > 0 };
}

export async function countDevices(userId: string): Promise<number> {
  const rows = await getDb().select({ id: pushSubscription.id }).from(pushSubscription).where(eq(pushSubscription.userId, userId));
  return rows.length;
}
