/**
 * Nutrient arithmetic. Pure functions, decimal-safe enough for display: every
 * result is rounded to 2 decimals at the end, never in between, and NULL
 * (unknown) is preserved rather than coerced to 0.
 */

export const NUTRIENT_KEYS = ["kcal", "proteinG", "carbsG", "fatG", "fiberG", "sugarG", "satFatG", "saltG"] as const;
export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

/** Nutrients per 100 g (or 100 ml) of a food; null = unknown. */
export type Per100 = Record<NutrientKey, number | null>;

/** Nutrients for a concrete portion; null = unknown. */
export type Amounts = Record<NutrientKey, number | null>;

export type EntryUnit = "g" | "ml" | "serving";

export interface PortionInput {
  quantity: number;
  unit: EntryUnit;
  /** Required for "serving". */
  servingGrams?: number | null;
  /** g per ml; used for "ml". Defaults to 1 (water-like) when unknown. */
  density?: number | null;
  basis: "per_100g" | "per_100ml";
}

/** Total grams a portion represents. */
export function gramsFor(p: PortionInput): number {
  if (!(p.quantity > 0)) throw new RangeError("quantity must be positive");
  switch (p.unit) {
    case "g":
      return p.quantity;
    case "ml":
      return p.quantity * (p.density ?? 1);
    case "serving":
      if (!p.servingGrams || p.servingGrams <= 0) throw new RangeError("serving size unknown");
      return p.quantity * p.servingGrams;
  }
}

/**
 * Amount of the reference unit (100 g or 100 ml) the portion represents.
 * For per_100ml foods logged in grams, density converts back to ml.
 */
export function referenceFactor(p: PortionInput): number {
  const grams = gramsFor(p);
  if (p.basis === "per_100g") return grams / 100;
  const ml = p.unit === "ml" ? p.quantity : grams / (p.density ?? 1);
  return ml / 100;
}

export function scale(per100: Per100, factor: number): Amounts {
  const out = {} as Amounts;
  for (const key of NUTRIENT_KEYS) {
    const v = per100[key];
    out[key] = v === null ? null : round2(v * factor);
  }
  return out;
}

/** kcal from macros with the 4/4/9 convention. Only used when the source gives no energy. */
export function computedKcal(per100: Pick<Per100, "proteinG" | "carbsG" | "fatG">): number | null {
  if (per100.proteinG === null || per100.carbsG === null || per100.fatG === null) return null;
  return round2(per100.proteinG * 4 + per100.carbsG * 4 + per100.fatG * 9);
}

export interface Totals extends Amounts {
  /** Keys for which at least one entry had an unknown value. */
  incomplete: NutrientKey[];
  entries: number;
}

export function sumAmounts(items: Amounts[]): Totals {
  const totals = {} as Amounts;
  const incomplete: NutrientKey[] = [];
  for (const key of NUTRIENT_KEYS) {
    let sum = 0;
    let known = false;
    let missing = false;
    for (const it of items) {
      const v = it[key];
      if (v === null) missing = true;
      else {
        sum += v;
        known = true;
      }
    }
    totals[key] = known ? round2(sum) : null;
    if (missing && items.length) incomplete.push(key);
  }
  return { ...totals, incomplete, entries: items.length };
}

export interface GoalProgress {
  target: number;
  consumed: number;
  /** Remaining toward the target; 0 once reached. */
  remaining: number;
  /** Amount above the target; 0 when not exceeded. */
  over: number;
  /** 0..1 fill for a ring; capped at 1. */
  ratio: number;
}

export function progress(target: number, consumed: number | null): GoalProgress {
  const c = consumed ?? 0;
  const remaining = Math.max(0, round2(target - c));
  const over = Math.max(0, round2(c - target));
  return { target, consumed: round2(c), remaining, over, ratio: target > 0 ? Math.min(1, c / target) : 0 };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Parse a decimal string from the database (numeric columns come back as strings). */
export function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
