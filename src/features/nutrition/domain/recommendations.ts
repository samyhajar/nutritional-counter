/**
 * Deterministic daily recommendations for the Today screen. Pure rules, evaluated
 * in priority order; at most one is shown. Text travels as message keys.
 *
 * Guard rails (by construction): no rule ever advises eating below the target
 * or pushing a workout harder; suggestions only ever add protein, point out a
 * possibly incomplete diary, or ask to hold loads.
 */
import { recoveryOk, type CheckinLike } from "@/features/checkin/domain/recovery";

export interface GoalProgressLike {
  target: number;
  consumed: number;
}

export interface RecommendationInput {
  /** Local hour of the day, 0-23. */
  hour: number;
  entriesCount: number;
  kcal: GoalProgressLike | null;
  protein: GoalProgressLike | null;
  /** The saved meal with the most protein per kcal, if any. */
  proteinMeal: { id: string; name: string; proteinG: number; kcal: number } | null;
  todayWorkout: { name: string; completed: boolean } | null;
  tomorrowWorkout: { name: string } | null;
  checkin: CheckinLike | null;
}

export type RecommendationKey = "reco.lowRecovery" | "reco.proteinMeal" | "reco.proteinGap" | "reco.leanProtein" | "reco.missingLog" | "reco.overTarget" | "reco.prepTomorrow";

export interface Recommendation {
  id: string;
  key: RecommendationKey;
  params: Record<string, string | number>;
  /** Optional one-tap action: log the suggested saved meal. */
  logMealId?: string;
}

export function recommend(input: RecommendationInput): Recommendation | null {
  const { hour, kcal, protein, proteinMeal, todayWorkout, tomorrowWorkout, checkin } = input;

  // 1. Low recovery before today's workout: loads are held, say so up front.
  if (checkin && !recoveryOk(checkin) && todayWorkout && !todayWorkout.completed) {
    return { id: "lowRecovery", key: "reco.lowRecovery", params: { name: todayWorkout.name } };
  }

  // 2. Diary probably incomplete: little logged by mid-afternoon.
  if (hour >= 15 && (input.entriesCount === 0 || (kcal && kcal.consumed < kcal.target * 0.25))) {
    return { id: "missingLog", key: "reco.missingLog", params: {} };
  }

  // 3. Protein gap with calorie headroom: suggest the best saved meal, else a hint.
  if (protein && kcal && hour >= 11) {
    const gap = protein.target - protein.consumed;
    const headroom = kcal.target - kcal.consumed;
    if (gap >= 30 && headroom >= 150) {
      if (proteinMeal && proteinMeal.kcal <= headroom + 100 && proteinMeal.proteinG >= 15) {
        return { id: "proteinMeal", key: "reco.proteinMeal", params: { name: proteinMeal.name, protein: Math.round(proteinMeal.proteinG), gap: Math.round(gap) }, logMealId: proteinMeal.id };
      }
      return { id: "proteinGap", key: "reco.proteinGap", params: { gap: Math.round(gap) } };
    }
    // 4. Calories near target but protein well short: swap, do not add.
    if (Math.abs(kcal.consumed - kcal.target) <= kcal.target * 0.1 && protein.consumed < protein.target * 0.7) {
      return { id: "leanProtein", key: "reco.leanProtein", params: { gap: Math.round(gap) } };
    }
  }

  // 5. Well over target: one neutral sentence, no restriction advice.
  if (kcal && kcal.consumed > kcal.target * 1.2) {
    return { id: "overTarget", key: "reco.overTarget", params: { over: Math.round(kcal.consumed - kcal.target) } };
  }

  // 6. Evening: tomorrow's workout prep.
  if (hour >= 18 && tomorrowWorkout) {
    return { id: "prepTomorrow", key: "reco.prepTomorrow", params: { name: tomorrowWorkout.name } };
  }

  return null;
}

/** The saved meal with the most protein per kcal (ties: more protein), for the protein rule. */
export function pickProteinMeal<T extends { id: string; name: string; proteinG: number; kcal: number }>(meals: T[]): T | null {
  let best: T | null = null;
  for (const m of meals) {
    if (m.kcal <= 0 || m.proteinG <= 0) continue;
    if (!best || m.proteinG / m.kcal > best.proteinG / best.kcal || (m.proteinG / m.kcal === best.proteinG / best.kcal && m.proteinG > best.proteinG)) best = m;
  }
  return best;
}
