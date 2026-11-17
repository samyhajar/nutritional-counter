/**
 * Conservative, explainable progression suggestions. Pure logic: never writes
 * anything, never changes history, and the owner always has the final say.
 * Text is returned as message keys plus parameters so the UI can render it in
 * the user's language.
 */

export interface PriorSet {
  setType: "warmup" | "working";
  completed: boolean;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  rir: number | null;
}

export interface PriorPerformance {
  date: string;
  sets: PriorSet[];
  painFlag: boolean;
}

export interface ProgressionInput {
  mode: "reps" | "time";
  /** Rep range, or seconds range for timed holds. */
  targetMin: number;
  targetMax: number;
  incrementKg: number;
  prior: PriorPerformance | null;
  /** First weeks back: volume stays low and loads are not pushed. */
  introPhase: boolean;
  /** From the daily check-in, when available. */
  recoveryOk?: boolean;
}

import type { MessageKey, Translate } from "@/lib/i18n/t";

export type SuggestionKind = "start" | "hold" | "increase" | "reduce";

export type SuggestionReasonKey =
  | "suggest.startReason"
  | "suggest.pain"
  | "suggest.recovery"
  | "suggest.reduce"
  | "suggest.someBelow"
  | "suggest.intro"
  | "suggest.increaseTarget"
  | "suggest.increaseWeight"
  | "suggest.noReserve"
  | "suggest.hold";

export interface SuggestionSummary {
  /** `suggest.startSummary`, `suggest.lastTime` or `suggest.lastTimeAt`. */
  key: "suggest.startSummary" | "suggest.lastTime" | "suggest.lastTimeAt";
  /** Compact set description such as "2 × 12" or "12, 10, 9s". */
  sets?: string;
  weight?: number;
  /** Lowest reps-in-reserve across the working sets, when any was logged. */
  rir?: number;
}

export interface Suggestion {
  kind: SuggestionKind;
  /** Suggested load for the next working sets; null when no load applies or is unknown. */
  weightKg: number | null;
  /** Suggested target for the next working sets (reps or seconds). */
  target: number;
  summary: SuggestionSummary;
  reason: { key: SuggestionReasonKey; params: Record<string, string | number> };
}

export function suggestNext(input: ProgressionInput): Suggestion {
  const { mode, targetMin, targetMax, incrementKg, prior, introPhase } = input;
  const unit = mode === "time" ? "unit.s" : "unit.reps";

  const working = prior?.sets.filter((s) => s.setType === "working" && s.completed) ?? [];
  if (!prior || working.length === 0) {
    return {
      kind: "start",
      weightKg: null,
      target: targetMax,
      summary: { key: "suggest.startSummary" },
      reason: { key: "suggest.startReason", params: { target: targetMax, unit } },
    };
  }

  const value = (s: PriorSet) => (mode === "time" ? s.durationSeconds : s.reps) ?? 0;
  const lastWeight = [...working].reverse().find((s) => s.weightKg !== null)?.weightKg ?? null;
  const summary = describe(working, mode, lastWeight);

  const allTop = working.every((s) => value(s) >= targetMax);
  const anyBelow = working.some((s) => value(s) < targetMin);
  const allBelow = working.every((s) => value(s) < targetMin);
  const rirOk = working.every((s) => s.rir === null || s.rir >= 1);

  if (prior.painFlag) return hold(lastWeight, targetMax, summary, "suggest.pain", {});
  if (input.recoveryOk === false) return hold(lastWeight, targetMax, summary, "suggest.recovery", {});
  if (allBelow && lastWeight !== null && incrementKg > 0) {
    const reduced = Math.max(0, round2(lastWeight - incrementKg));
    return {
      kind: "reduce",
      weightKg: reduced,
      target: targetMin,
      summary,
      reason: { key: "suggest.reduce", params: { min: targetMin, unit, weight: reduced } },
    };
  }
  if (anyBelow) return hold(lastWeight, targetMin, summary, "suggest.someBelow", { min: targetMin, unit });
  if (introPhase) return hold(lastWeight, targetMax, summary, "suggest.intro", {});
  if (allTop && rirOk) {
    if (mode === "time" || incrementKg <= 0 || lastWeight === null) {
      const next = mode === "time" ? targetMax + 5 : targetMax + 1;
      return {
        kind: "increase",
        weightKg: lastWeight,
        target: next,
        summary,
        reason: { key: "suggest.increaseTarget", params: { max: targetMax, unit, next } },
      };
    }
    const next = round2(lastWeight + incrementKg);
    return {
      kind: "increase",
      weightKg: next,
      target: targetMin,
      summary,
      reason: { key: "suggest.increaseWeight", params: { max: targetMax, next, weight: lastWeight } },
    };
  }
  if (allTop && !rirOk) return hold(lastWeight, targetMax, summary, "suggest.noReserve", {});
  return hold(lastWeight, targetMax, summary, "suggest.hold", { max: targetMax, unit });
}

function hold(weightKg: number | null, target: number, summary: SuggestionSummary, key: SuggestionReasonKey, params: Record<string, string | number>): Suggestion {
  return { kind: "hold", weightKg, target, summary, reason: { key, params } };
}

function describe(sets: PriorSet[], mode: "reps" | "time", weight: number | null): SuggestionSummary {
  const values = sets.map((s) => (mode === "time" ? s.durationSeconds : s.reps) ?? 0);
  const unit = mode === "time" ? "s" : "";
  const allSame = values.every((v) => v === values[0]);
  const setsText = allSame ? `${sets.length} × ${values[0]}${unit}` : values.map((v) => `${v}${unit}`).join(", ");
  const rirs = sets.map((s) => s.rir).filter((r): r is number => r !== null);
  const rir = rirs.length ? Math.min(...rirs) : undefined;
  return weight !== null ? { key: "suggest.lastTimeAt", sets: setsText, weight, rir } : { key: "suggest.lastTime", sets: setsText, rir };
}

/** Renders a suggestion's summary line with a translator (unit keys are resolved too). */
export function renderSummary(t: Translate, s: SuggestionSummary): string {
  const base = s.key === "suggest.startSummary" ? t(s.key) : t(s.key, { sets: s.sets ?? "", weight: s.weight ?? "" });
  return s.rir === undefined ? base : base + t("suggest.rir", { rir: s.rir });
}

export function renderReason(t: Translate, r: Suggestion["reason"]): string {
  const params = { ...r.params };
  if (typeof params.unit === "string" && params.unit.startsWith("unit.")) params.unit = t(params.unit as MessageKey);
  return t(r.key, params);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
