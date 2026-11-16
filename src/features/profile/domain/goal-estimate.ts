/**
 * Calorie and macro target estimation. Deterministic, transparent, and always
 * presented as an estimate the owner can override. Not medical advice.
 */

export type SexForFormula = "female" | "male";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type RateGoal = "gentle_loss" | "recomposition" | "maintain" | "lean_gain";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

/** Daily kcal adjustment applied on top of estimated maintenance. */
export const RATE_ADJUSTMENTS: Record<RateGoal, number> = {
  gentle_loss: -250,
  recomposition: 50,
  maintain: 0,
  lean_gain: 200,
};

export interface EstimateInputs {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: SexForFormula;
  activity: ActivityLevel;
  rate: RateGoal;
  /** Defaults to 1.8 g per kg body weight. */
  proteinPerKg?: number;
  /** Defaults to 0.8 g per kg body weight, floor 50 g. */
  fatPerKg?: number;
}

export interface GoalEstimate {
  bmrKcal: number;
  maintenanceKcal: number;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  method: "mifflin_st_jeor";
  inputs: EstimateInputs;
}

/** Mifflin-St Jeor resting energy expenditure (kcal/day). */
export function mifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: SexForFormula,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return sex === "male" ? base + 5 : base - 161;
}

export function estimateGoals(inputs: EstimateInputs): GoalEstimate {
  validateInputs(inputs);
  const bmr = mifflinStJeorBmr(inputs.weightKg, inputs.heightCm, inputs.ageYears, inputs.sex);
  const maintenance = bmr * ACTIVITY_FACTORS[inputs.activity];
  const kcal = roundTo(maintenance + RATE_ADJUSTMENTS[inputs.rate], 10);

  const proteinG = roundTo(inputs.weightKg * (inputs.proteinPerKg ?? 1.8), 5);
  const fatG = Math.max(50, roundTo(inputs.weightKg * (inputs.fatPerKg ?? 0.8), 5));
  const carbsG = Math.max(0, roundTo((kcal - proteinG * 4 - fatG * 9) / 4, 5));

  return {
    bmrKcal: Math.round(bmr),
    maintenanceKcal: Math.round(maintenance),
    kcal,
    proteinG,
    fatG,
    carbsG,
    method: "mifflin_st_jeor",
    inputs,
  };
}

export function ageFromBirthDate(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

function validateInputs(i: EstimateInputs): void {
  if (!(i.weightKg >= 30 && i.weightKg <= 300)) throw new RangeError("weightKg out of range");
  if (!(i.heightCm >= 100 && i.heightCm <= 250)) throw new RangeError("heightCm out of range");
  if (!(i.ageYears >= 16 && i.ageYears <= 100)) throw new RangeError("ageYears out of range");
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}
