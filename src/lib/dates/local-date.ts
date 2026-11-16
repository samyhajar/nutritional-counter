import { TZDate } from "@date-fns/tz";
import { format, isValid, parse } from "date-fns";

export const DEFAULT_TIMEZONE = "Europe/Vienna";

/** Calendar date in ISO form, e.g. "2026-11-16". Always interpreted in a timezone. */
export type LocalDate = string;

const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== "string" || !LOCAL_DATE_PATTERN.test(value)) return false;
  const parsed = parse(value, "yyyy-MM-dd", new Date(0));
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === value;
}

/** The local calendar date that contains the given instant. */
export function localDateOf(instant: Date, timezone: string = DEFAULT_TIMEZONE): LocalDate {
  return format(new TZDate(instant, timezone), "yyyy-MM-dd");
}

/** Today's local date (injectable clock for tests). */
export function todayLocal(timezone: string = DEFAULT_TIMEZONE, now: Date = new Date()): LocalDate {
  return localDateOf(now, timezone);
}

/** UTC instant at which the given local date begins (local midnight). */
export function startOfLocalDate(date: LocalDate, timezone: string = DEFAULT_TIMEZONE): Date {
  assertLocalDate(date);
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const local = new TZDate(y, m - 1, d, 0, 0, 0, 0, timezone);
  return new Date(local.getTime());
}

/** Half-open UTC range [start, end) covering the whole local day, DST-safe. */
export function localDateRange(
  date: LocalDate,
  timezone: string = DEFAULT_TIMEZONE,
): { start: Date; end: Date } {
  const start = startOfLocalDate(date, timezone);
  const end = startOfLocalDate(addLocalDays(date, 1), timezone);
  return { start, end };
}

export function addLocalDays(date: LocalDate, days: number): LocalDate {
  assertLocalDate(date);
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  // Pure UTC arithmetic on a calendar date so neither the machine timezone nor
  // DST can shift the day (date-fns addDays would use local time).
  const base = new Date(Date.UTC(y, m - 1, d));
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export function isoWeekday(date: LocalDate): number {
  assertLocalDate(date);
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertLocalDate(value: string): asserts value is LocalDate {
  if (!isLocalDate(value)) throw new RangeError(`Invalid local date: ${value}`);
}
