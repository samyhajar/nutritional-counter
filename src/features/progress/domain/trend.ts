/**
 * Pure progress calculations: weight trend, strength estimate, nutrition
 * adherence and training consistency. No framework, no database.
 */
import { addLocalDays, compareLocalDates, type LocalDate } from "@/lib/dates/local-date";

export interface DatedValue {
  date: LocalDate;
  value: number;
}

/** One value per day: the last measurement logged that day (input order is chronological). */
export function lastPerDay(points: DatedValue[]): DatedValue[] {
  const byDate = new Map<LocalDate, DatedValue>();
  for (const p of points) byDate.set(p.date, p);
  return Array.from(byDate.values()).sort((a, b) => compareLocalDates(a.date, b.date));
}

/** Trailing average over the previous `windowDays` days (inclusive), per point. */
export function rollingAverage(points: DatedValue[], windowDays = 7): DatedValue[] {
  const sorted = [...points].sort((a, b) => compareLocalDates(a.date, b.date));
  return sorted.map((p, i) => {
    const from = addLocalDays(p.date, 1 - windowDays);
    let sum = 0;
    let n = 0;
    for (let j = i; j >= 0; j--) {
      const q = sorted[j]!;
      if (compareLocalDates(q.date, from) < 0) break;
      sum += q.value;
      n++;
    }
    return { date: p.date, value: sum / n };
  });
}

/**
 * Average change per week from a least-squares line over the points in the last
 * `days` days. Null with fewer than two points or less than 7 days of span.
 */
export function weeklyRate(points: DatedValue[], days = 28, until?: LocalDate): number | null {
  const sorted = [...points].sort((a, b) => compareLocalDates(a.date, b.date));
  const last = until ?? sorted[sorted.length - 1]?.date;
  if (!last) return null;
  const from = addLocalDays(last, 1 - days);
  const recent = sorted.filter((p) => compareLocalDates(p.date, from) >= 0 && compareLocalDates(p.date, last) <= 0);
  if (recent.length < 2) return null;
  const x = recent.map((p) => dayIndex(p.date));
  const span = x[x.length - 1]! - x[0]!;
  if (span < 7) return null;
  const y = recent.map((p) => p.value);
  const mx = x.reduce((a, b) => a + b, 0) / x.length;
  const my = y.reduce((a, b) => a + b, 0) / y.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < x.length; i++) {
    num += (x[i]! - mx) * (y[i]! - my);
    den += (x[i]! - mx) ** 2;
  }
  if (den === 0) return null;
  return (num / den) * 7;
}

function dayIndex(date: LocalDate): number {
  return Math.round(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86_400_000);
}

/** Epley estimated one-rep max. Returns the weight itself for a single rep. */
export function epley1Rm(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export interface StrengthSet {
  weightKg: number | null;
  reps: number | null;
  completed: boolean;
  setType: string;
}

/** Best estimated 1RM among completed working sets, or null when nothing is loaded. */
export function bestE1Rm(sets: StrengthSet[]): number | null {
  let best: number | null = null;
  for (const s of sets) {
    if (!s.completed || s.setType !== "working" || s.weightKg === null || s.reps === null || s.reps <= 0 || s.weightKg <= 0) continue;
    const e = epley1Rm(s.weightKg, s.reps);
    if (best === null || e > best) best = e;
  }
  return best;
}

export interface NutritionDay {
  date: LocalDate;
  kcal: number;
  proteinG: number;
}

export interface GoalLike {
  effectiveFrom: LocalDate;
  kcal: number;
  proteinG: number;
}

export interface NutritionDayWithTarget extends NutritionDay {
  targetKcal: number | null;
  targetProteinG: number | null;
  logged: boolean;
}

export interface NutritionSummary {
  days: NutritionDayWithTarget[];
  daysInRange: number;
  daysLogged: number;
  avgKcal: number | null;
  avgProteinG: number | null;
  proteinHitDays: number;
  kcalWithinDays: number;
  /** Days that had both a target and a log; the denominator for the two counts above. */
  comparableDays: number;
}

/** The goal in force on a date: latest effective_from <= date. */
export function goalOn(goals: GoalLike[], date: LocalDate): GoalLike | null {
  let best: GoalLike | null = null;
  for (const g of goals) {
    if (compareLocalDates(g.effectiveFrom, date) <= 0 && (!best || compareLocalDates(g.effectiveFrom, best.effectiveFrom) >= 0)) best = g;
  }
  return best;
}

/**
 * Summarizes logged days in [from, to]. Days without entries count as "not
 * logged", never as zero intake. Protein counts as hit at >= target; kcal as
 * within at +/-10 % of target.
 */
export function nutritionSummary(logged: NutritionDay[], goals: GoalLike[], from: LocalDate, to: LocalDate): NutritionSummary {
  const byDate = new Map(logged.map((d) => [d.date, d]));
  const days: NutritionDayWithTarget[] = [];
  for (let d = from; compareLocalDates(d, to) <= 0; d = addLocalDays(d, 1)) {
    const g = goalOn(goals, d);
    const l = byDate.get(d);
    days.push({ date: d, kcal: l?.kcal ?? 0, proteinG: l?.proteinG ?? 0, targetKcal: g?.kcal ?? null, targetProteinG: g?.proteinG ?? null, logged: Boolean(l) });
  }
  const loggedDays = days.filter((d) => d.logged);
  const comparable = loggedDays.filter((d) => d.targetKcal !== null && d.targetProteinG !== null);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return {
    days,
    daysInRange: days.length,
    daysLogged: loggedDays.length,
    avgKcal: avg(loggedDays.map((d) => d.kcal)),
    avgProteinG: avg(loggedDays.map((d) => d.proteinG)),
    proteinHitDays: comparable.filter((d) => d.proteinG >= d.targetProteinG!).length,
    kcalWithinDays: comparable.filter((d) => Math.abs(d.kcal - d.targetKcal!) <= d.targetKcal! * 0.1).length,
    comparableDays: comparable.length,
  };
}

export interface WeekConsistency {
  start: LocalDate;
  planned: number;
  completed: number;
}

/**
 * Per ISO week starting at `firstWeekStart`: planned workouts (excluding
 * skipped) and finished sessions. Sessions outside a plan still count as done.
 */
export function trainingWeeks(planned: { date: LocalDate; status: string }[], sessionDates: LocalDate[], firstWeekStart: LocalDate, weeks: number): WeekConsistency[] {
  const out: WeekConsistency[] = [];
  for (let w = 0; w < weeks; w++) {
    const start = addLocalDays(firstWeekStart, w * 7);
    const end = addLocalDays(start, 6);
    const inWeek = (d: LocalDate) => compareLocalDates(d, start) >= 0 && compareLocalDates(d, end) <= 0;
    out.push({
      start,
      planned: planned.filter((p) => p.status !== "skipped" && inWeek(p.date)).length,
      completed: sessionDates.filter(inWeek).length,
    });
  }
  return out;
}

/** Consecutive weeks (ending with the last entry) that had at least one session. */
export function weekStreak(weeks: WeekConsistency[]): number {
  let n = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i]!.completed > 0) n++;
    else break;
  }
  return n;
}

export const MILESTONES = [4, 16, 30, 50, 100] as const;

export function nextMilestone(totalSessions: number): number | null {
  return MILESTONES.find((m) => m > totalSessions) ?? null;
}

/** Clean axis ticks: steps of 1/2/5 x 10^n, about `count` of them, covering [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (max === min) {
    max = min + 1;
    min = min - 1;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; ticks.length < 12; v += step) {
    ticks.push(Number(v.toFixed(6)));
    if (v >= max - step * 1e-9) break; // the last tick always covers the maximum
  }
  return ticks;
}
