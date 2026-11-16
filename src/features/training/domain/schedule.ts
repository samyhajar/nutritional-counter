import { addLocalDays, compareLocalDates, isoWeekday, type LocalDate } from "@/lib/dates/local-date";

export interface RuleLike {
  weekday: number;
  templateId: string;
  preferredTime: string | null;
  effectiveFrom: LocalDate;
  effectiveTo: LocalDate | null;
}

export interface PlannedLike {
  templateId: string;
  originalDate: LocalDate;
  plannedDate: LocalDate;
  status: "planned" | "moved" | "completed" | "skipped";
}

export interface ExpectedWorkout {
  templateId: string;
  date: LocalDate;
  time: string | null;
}

/** Which workouts the weekly rules call for on each date of [from, from + days). */
export function expectedWorkouts(rules: RuleLike[], from: LocalDate, days: number): ExpectedWorkout[] {
  const out: ExpectedWorkout[] = [];
  for (let i = 0; i < days; i += 1) {
    const date = addLocalDays(from, i);
    const weekday = isoWeekday(date);
    for (const rule of rules) {
      if (rule.weekday !== weekday) continue;
      if (compareLocalDates(date, rule.effectiveFrom) < 0) continue;
      if (rule.effectiveTo && compareLocalDates(date, rule.effectiveTo) > 0) continue;
      out.push({ templateId: rule.templateId, date, time: rule.preferredTime });
    }
  }
  return out;
}

/**
 * Expected workouts that have no planned row yet. Identity is (template, original
 * date), so a workout that was moved away from its rule date is not re-created.
 */
export function missingPlanned(expected: ExpectedWorkout[], existing: PlannedLike[]): ExpectedWorkout[] {
  const keys = new Set(existing.map((p) => `${p.templateId}|${p.originalDate}`));
  return expected.filter((e) => !keys.has(`${e.templateId}|${e.date}`));
}

/** Monday-based week containing the date. */
export function weekBounds(date: LocalDate): { start: LocalDate; end: LocalDate } {
  const start = addLocalDays(date, 1 - isoWeekday(date));
  return { start, end: addLocalDays(start, 6) };
}

export interface Adherence {
  planned: number;
  completed: number;
  /** 0–1, or null when nothing was planned. */
  ratio: number | null;
}

/** Completed planned sessions over planned sessions. Skipped rest days do not count against the owner. */
export function adherence(planned: PlannedLike[]): Adherence {
  const counted = planned.filter((p) => p.status !== "skipped");
  const completed = counted.filter((p) => p.status === "completed").length;
  return { planned: counted.length, completed, ratio: counted.length ? completed / counted.length : null };
}
