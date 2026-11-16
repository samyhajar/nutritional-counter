import { computedKcal, gramsFor, num, referenceFactor, scale, type Amounts, type EntryUnit, type Per100 } from "./nutrients";

/** The subset of a catalog row the snapshot needs (numeric columns arrive as strings). */
export interface FoodLike {
  basis: "per_100g" | "per_100ml";
  density: string | number | null;
  kcal: string | number | null;
  proteinG: string | number | null;
  carbsG: string | number | null;
  fatG: string | number | null;
  fiberG: string | number | null;
  sugarG: string | number | null;
  satFatG: string | number | null;
  saltG: string | number | null;
  energyOrigin: "label" | "computed_4_4_9";
}

export interface Portion {
  quantity: number;
  unit: EntryUnit;
  servingGrams?: number | null;
}

export interface Snapshot {
  gramsTotal: number;
  amounts: Amounts;
  energyOrigin: "label" | "computed_4_4_9";
}

export function per100Of(food: FoodLike): Per100 {
  return {
    kcal: num(food.kcal),
    proteinG: num(food.proteinG),
    carbsG: num(food.carbsG),
    fatG: num(food.fatG),
    fiberG: num(food.fiberG),
    sugarG: num(food.sugarG),
    satFatG: num(food.satFatG),
    saltG: num(food.saltG),
  };
}

/** Nutrient snapshot for a portion of a food; energy falls back to 4/4/9 only when the source has none. */
export function buildSnapshot(food: FoodLike, portion: Portion): Snapshot {
  const per100 = per100Of(food);
  let energyOrigin = food.energyOrigin;
  if (per100.kcal === null) {
    per100.kcal = computedKcal(per100);
    if (per100.kcal !== null) energyOrigin = "computed_4_4_9";
  }
  const input = { quantity: portion.quantity, unit: portion.unit, servingGrams: portion.servingGrams ?? null, density: num(food.density), basis: food.basis };
  return { gramsTotal: Math.round(gramsFor(input) * 100) / 100, amounts: scale(per100, referenceFactor(input)), energyOrigin };
}

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export const SLOT_LABELS: Record<MealSlot, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snacks & shakes" };
export const SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

export function defaultSlotFor(hour: number): MealSlot {
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 21) return "dinner";
  return "snack";
}
