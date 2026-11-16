/**
 * Conservative, explainable progression suggestions. Pure logic: never writes
 * anything, never changes history, and the owner always has the final say.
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

export type SuggestionKind = "start" | "hold" | "increase" | "reduce";

export interface Suggestion {
  kind: SuggestionKind;
  /** Suggested load for the next working sets; null when no load applies or is unknown. */
  weightKg: number | null;
  /** Suggested target for the next working sets (reps or seconds). */
  target: number;
  summary: string;
  reason: string;
}

export function suggestNext(input: ProgressionInput): Suggestion {
  const { mode, targetMin, targetMax, incrementKg, prior, introPhase } = input;
  const unit = mode === "time" ? "s" : "reps";

  const working = prior?.sets.filter((s) => s.setType === "working" && s.completed) ?? [];
  if (!prior || working.length === 0) {
    return {
      kind: "start",
      weightKg: null,
      target: targetMax,
      summary: "First session: start light.",
      reason: `Pick a weight you could do for ${targetMax} ${unit} with 2–3 reps still in reserve. Progress comes from the next sessions, not this one.`,
    };
  }

  const value = (s: PriorSet) => (mode === "time" ? s.durationSeconds : s.reps) ?? 0;
  const lastWeight = [...working].reverse().find((s) => s.weightKg !== null)?.weightKg ?? null;
  const summary = describe(working, mode, lastWeight);

  const allTop = working.every((s) => value(s) >= targetMax);
  const anyBelow = working.some((s) => value(s) < targetMin);
  const allBelow = working.every((s) => value(s) < targetMin);
  const rirOk = working.every((s) => s.rir === null || s.rir >= 1);

  if (prior.painFlag) {
    return hold(lastWeight, targetMax, summary, "Pain was flagged last time. Keep the load, move comfortably, and stop if it returns.");
  }
  if (input.recoveryOk === false) {
    return hold(lastWeight, targetMax, summary, "Recovery looks low today. Keep the load and aim for clean reps.");
  }
  if (allBelow && lastWeight !== null && incrementKg > 0) {
    const reduced = Math.max(0, round2(lastWeight - incrementKg));
    return {
      kind: "reduce",
      weightKg: reduced,
      target: targetMin,
      summary,
      reason: `Every set stayed below ${targetMin} ${unit}. Drop to about ${reduced} kg so you can work inside the range.`,
    };
  }
  if (anyBelow) {
    return hold(lastWeight, targetMin, summary, `Some sets were below ${targetMin} ${unit}. Keep the weight and bring every set into the range first.`);
  }
  if (introPhase) {
    return hold(lastWeight, targetMax, summary, "First two weeks back: technique and recovery come first, so loads stay where they are.");
  }
  if (allTop && rirOk) {
    if (mode === "time" || incrementKg <= 0 || lastWeight === null) {
      const next = mode === "time" ? targetMax + 5 : targetMax + 1;
      return {
        kind: "increase",
        weightKg: lastWeight,
        target: next,
        summary,
        reason: `All sets reached ${targetMax} ${unit} with reserve. Try ${next} ${unit} next time.`,
      };
    }
    const next = round2(lastWeight + incrementKg);
    return {
      kind: "increase",
      weightKg: next,
      target: targetMin,
      summary,
      reason: `All sets reached ${targetMax} reps with reps in reserve. Consider ${next} kg if that step is available; otherwise keep ${lastWeight} kg and add reps.`,
    };
  }
  if (allTop && !rirOk) {
    return hold(lastWeight, targetMax, summary, "You hit the top of the range but with nothing left in the tank. Repeat it once more before adding weight.");
  }
  return hold(lastWeight, targetMax, summary, `Keep the weight and work toward ${targetMax} ${unit} on every set.`);
}

function hold(weightKg: number | null, target: number, summary: string, reason: string): Suggestion {
  return { kind: "hold", weightKg, target, summary, reason };
}

function describe(sets: PriorSet[], mode: "reps" | "time", weight: number | null): string {
  const values = sets.map((s) => (mode === "time" ? s.durationSeconds : s.reps) ?? 0);
  const unit = mode === "time" ? "s" : "";
  const allSame = values.every((v) => v === values[0]);
  const reps = allSame ? `${sets.length} × ${values[0]}${unit}` : values.map((v) => `${v}${unit}`).join(", ");
  const rirs = sets.map((s) => s.rir).filter((r): r is number => r !== null);
  const rirText = rirs.length ? ` (RIR ${Math.min(...rirs)})` : "";
  return weight !== null ? `Last time: ${reps} at ${weight} kg${rirText}` : `Last time: ${reps}${rirText}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
