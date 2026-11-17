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

export const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export interface ScheduleFormResult {
  ok: true;
  /** One rule per weekday that has a template; rest days are simply absent. */
  rules: { weekday: number; templateId: string }[];
  time: string | null;
}

/**
 * Reads the Settings schedule form: fields `d1`…`d7` hold a template id or "" for
 * rest, `time` an optional HH:MM. Only the user's own template ids are accepted.
 */
export function parseScheduleForm(fields: Record<string, unknown>, ownedTemplateIds: Set<string>): ScheduleFormResult | { ok: false; error: string } {
  const rules: { weekday: number; templateId: string }[] = [];
  for (let weekday = 1; weekday <= 7; weekday += 1) {
    const raw = fields[`d${weekday}`];
    if (typeof raw !== "string" || raw === "") continue;
    if (!ownedTemplateIds.has(raw)) return { ok: false, error: "Unknown workout" };
    rules.push({ weekday, templateId: raw });
  }
  const rawTime = typeof fields.time === "string" ? fields.time.trim() : "";
  if (rawTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime)) return { ok: false, error: "Time must be HH:MM" };
  return { ok: true, rules, time: rawTime || null };
}
