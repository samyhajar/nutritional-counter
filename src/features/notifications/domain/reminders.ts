import type { MealSlot } from "@/features/nutrition/domain/entry";

export type ReminderKind = "meal:breakfast" | "meal:lunch" | "meal:dinner" | "workout" | "evening";

/** The user's choices, times as "HH:MM" in their own local time; null means off. */
export interface ReminderPrefs {
  pushEnabled: boolean;
  breakfastTime: string | null;
  lunchTime: string | null;
  dinnerTime: string | null;
  workoutReminder: boolean;
  workoutMinutesBefore: number;
  eveningCheck: boolean;
  eveningTime: string | null;
  quietFrom: string | null;
  quietTo: string | null;
  maxPerDay: number;
}

/** What the day looks like right now, so a reminder is only sent when there is still something to do. */
export interface DayState {
  loggedSlots: ReadonlySet<MealSlot>;
  entriesCount: number;
  workout: { name: string; plannedTime: string | null; status: "planned" | "moved" | "completed" | "skipped" } | null;
  activeSession: boolean;
  sentToday: ReadonlySet<ReminderKind>;
}

export interface DueReminder {
  kind: ReminderKind;
  /** The minute of the local day it was due at. */
  at: number;
}

/** "HH:MM" or "HH:MM:SS" to minutes since local midnight. */
export function minutesOf(time: string): number {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

export function formatMinutes(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Quiet hours may wrap midnight (22:00 to 07:00). Equal bounds mean no quiet hours. */
export function inQuietHours(nowMinutes: number, from: string | null, to: string | null): boolean {
  if (!from || !to) return false;
  const a = minutesOf(from);
  const b = minutesOf(to);
  if (a === b) return false;
  return a < b ? nowMinutes >= a && nowMinutes < b : nowMinutes >= a || nowMinutes < b;
}

const DEFAULT_WORKOUT_TIME = "09:30";

/**
 * The reminders due right now: each one's time has passed within the window,
 * it has not been sent today, the day still calls for it, the daily cap is not
 * reached and it is not quiet hours. Pure, so the cron's decisions are testable.
 */
export function dueReminders(prefs: ReminderPrefs, day: DayState, nowMinutes: number, windowMinutes = 20): DueReminder[] {
  if (!prefs.pushEnabled) return [];
  if (inQuietHours(nowMinutes, prefs.quietFrom, prefs.quietTo)) return [];
  const candidates: DueReminder[] = [];

  const meals: [ReminderKind, MealSlot, string | null][] = [
    ["meal:breakfast", "breakfast", prefs.breakfastTime],
    ["meal:lunch", "lunch", prefs.lunchTime],
    ["meal:dinner", "dinner", prefs.dinnerTime],
  ];
  for (const [kind, slot, time] of meals) {
    if (time && !day.loggedSlots.has(slot)) candidates.push({ kind, at: minutesOf(time) });
  }

  if (prefs.workoutReminder && day.workout && (day.workout.status === "planned" || day.workout.status === "moved") && !day.activeSession) {
    const at = Math.max(0, minutesOf(day.workout.plannedTime ?? DEFAULT_WORKOUT_TIME) - prefs.workoutMinutesBefore);
    candidates.push({ kind: "workout", at });
  }

  if (prefs.eveningCheck && prefs.eveningTime && day.entriesCount === 0) {
    candidates.push({ kind: "evening", at: minutesOf(prefs.eveningTime) });
  }

  const due = candidates
    .filter((c) => !day.sentToday.has(c.kind))
    .filter((c) => c.at <= nowMinutes && nowMinutes - c.at < windowMinutes)
    .sort((a, b) => a.at - b.at);
  const room = Math.max(0, prefs.maxPerDay - day.sentToday.size);
  return due.slice(0, room);
}
