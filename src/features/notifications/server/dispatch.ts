import "server-only";

import { TZDate } from "@date-fns/tz";
import { and, eq, exists, sql } from "drizzle-orm";

import { getDay } from "@/features/nutrition/server/queries";
import { ensurePlanned, getActiveSession, getPlannedRange } from "@/features/training/server/queries";
import { todayLocal } from "@/lib/dates/local-date";
import { getDb } from "@/lib/db/client";
import { isLocale } from "@/lib/i18n/locales";
import { createT } from "@/lib/i18n/t";
import { notificationLog, notificationPreference, profile, pushSubscription } from "@/lib/db/schema";
import type { MessageKey } from "@/lib/i18n/t";

import { dueReminders, formatMinutes, type ReminderKind } from "../domain/reminders";
import { pushConfigured, sendToUser, type PushPayload } from "./push";
import { toReminderPrefs } from "./queries";

export interface DispatchReport {
  configured: boolean;
  users: number;
  sent: number;
  failed: number;
  kinds: Partial<Record<ReminderKind, number>>;
}

/**
 * One cron tick: for every account with reminders on and at least one device,
 * work out the local time, see what is due and still undone, push it and log
 * it. Safe to call as often as every few minutes; the log makes it idempotent.
 */
export async function dispatchReminders(now = new Date()): Promise<DispatchReport> {
  const report: DispatchReport = { configured: pushConfigured(), users: 0, sent: 0, failed: 0, kinds: {} };
  if (!report.configured) return report;
  const db = getDb();
  const users = await db
    .select({ pref: notificationPreference, timezone: profile.timezone, locale: profile.locale })
    .from(notificationPreference)
    .innerJoin(profile, eq(profile.userId, notificationPreference.userId))
    .where(and(eq(notificationPreference.pushEnabled, true), exists(db.select({ one: sql`1` }).from(pushSubscription).where(eq(pushSubscription.userId, notificationPreference.userId)))));
  report.users = users.length;

  for (const { pref, timezone, locale } of users) {
    const userId = pref.userId;
    const local = new TZDate(now, timezone);
    const nowMinutes = local.getHours() * 60 + local.getMinutes();
    const today = todayLocal(timezone, now);
    const prefs = toReminderPrefs(pref);
    await ensurePlanned(userId, today, 1);
    const [day, planned, active, sent] = await Promise.all([
      getDay(userId, today),
      getPlannedRange(userId, today, today),
      getActiveSession(userId),
      db.select({ kind: notificationLog.kind }).from(notificationLog).where(and(eq(notificationLog.userId, userId), eq(notificationLog.localDate, today))),
    ]);
    const workout = planned.find((p) => p.status !== "skipped") ?? planned[0] ?? null;
    const due = dueReminders(
      prefs,
      {
        loggedSlots: new Set(day.entries.map((e) => e.mealSlot)),
        entriesCount: day.entries.length,
        workout: workout ? { name: workout.template.name, plannedTime: workout.plannedTime ? workout.plannedTime.slice(0, 5) : null, status: workout.status } : null,
        activeSession: active !== null,
        sentToday: new Set(sent.map((s) => s.kind as ReminderKind)),
      },
      nowMinutes,
    );
    const t = createT(isLocale(locale) ? locale : "en");
    for (const item of due) {
      const payload = buildPayload(t, item.kind, { workoutName: workout?.template.name ?? "", workoutTime: formatMinutes(workout?.plannedTime ? minutesFromTime(workout.plannedTime) : 570), today });
      const delivered = await sendToUser(userId, payload);
      if (delivered > 0) {
        await db.insert(notificationLog).values({ userId, kind: item.kind, localDate: today }).onConflictDoNothing();
        report.sent += 1;
        report.kinds[item.kind] = (report.kinds[item.kind] ?? 0) + 1;
      } else {
        report.failed += 1;
      }
    }
  }
  return report;
}

function minutesFromTime(time: string): number {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

function buildPayload(t: ReturnType<typeof createT>, kind: ReminderKind, ctx: { workoutName: string; workoutTime: string; today: string }): PushPayload {
  if (kind.startsWith("meal:")) {
    const slot = kind.slice(5) as "breakfast" | "lunch" | "dinner";
    const slotName = t(`slot.${slot}` as MessageKey);
    return { title: t("push.mealTitle", { slot: slotName }), body: t("push.mealBody", { slot: slotName }), url: `/food/add?date=${ctx.today}&slot=${slot}` };
  }
  if (kind === "workout") {
    return { title: t("push.workoutTitle", { name: ctx.workoutName }), body: t("push.workoutBody", { time: ctx.workoutTime }), url: "/train" };
  }
  return { title: t("push.eveningTitle"), body: t("push.eveningBody"), url: `/food/add?date=${ctx.today}&slot=dinner` };
}
