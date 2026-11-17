/**
 * Daily check-in rules. Pure: no framework, no database.
 * Scales are 1 (worst) to 5 (best), except soreness where 5 is the most sore.
 */

export interface CheckinLike {
  energy: number;
  soreness: number;
  sleepQuality: number;
  sleepHours: number | null;
}

/**
 * Recovery is "ok" unless the check-in says otherwise: very sore (4-5) or
 * very low energy (1). A missing check-in never blocks progression.
 */
export function recoveryOk(checkin: CheckinLike | null | undefined): boolean {
  if (!checkin) return true;
  return checkin.soreness <= 3 && checkin.energy >= 2;
}

export interface CheckinAverages {
  count: number;
  energy: number | null;
  soreness: number | null;
  sleepQuality: number | null;
  sleepHours: number | null;
}

export function checkinAverages(items: CheckinLike[]): CheckinAverages {
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  return {
    count: items.length,
    energy: avg(items.map((c) => c.energy)),
    soreness: avg(items.map((c) => c.soreness)),
    sleepQuality: avg(items.map((c) => c.sleepQuality)),
    sleepHours: avg(items.flatMap((c) => (c.sleepHours === null ? [] : [c.sleepHours]))),
  };
}
