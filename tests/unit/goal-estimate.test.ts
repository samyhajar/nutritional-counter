import { describe, expect, it } from "vitest";

import {
  ageFromBirthDate,
  estimateGoals,
  mifflinStJeorBmr,
} from "@/features/profile/domain/goal-estimate";

describe("mifflinStJeorBmr", () => {
  it("matches the published formula for a 70 kg, 177 cm, 30-year-old male", () => {
    // 10*70 + 6.25*177 - 5*30 + 5 = 700 + 1106.25 - 150 + 5
    expect(mifflinStJeorBmr(70, 177, 30, "male")).toBeCloseTo(1661.25, 2);
  });

  it("applies the female offset", () => {
    expect(mifflinStJeorBmr(70, 177, 30, "female")).toBeCloseTo(1495.25, 2);
  });
});

describe("estimateGoals", () => {
  const base = {
    weightKg: 70,
    heightCm: 177,
    ageYears: 30,
    sex: "male" as const,
    activity: "moderate" as const,
    rate: "recomposition" as const,
  };

  it("produces rounded, internally consistent targets", () => {
    const g = estimateGoals(base);
    expect(g.maintenanceKcal).toBe(Math.round(1661.25 * 1.55)); // 2575
    expect(g.kcal).toBe(2620); // 2574.94 + 50 = 2624.94, rounded to the nearest 10
    expect(g.proteinG).toBe(125); // 70 * 1.8 = 126 -> nearest 5
    expect(g.fatG).toBe(55); // 70 * 0.8 = 56 -> nearest 5
    expect(g.carbsG).toBe(Math.max(0, Math.round((g.kcal - 125 * 4 - 55 * 9) / 4 / 5) * 5));
    expect(g.method).toBe("mifflin_st_jeor");
  });

  it("never returns negative carbs", () => {
    const g = estimateGoals({ ...base, activity: "sedentary", rate: "gentle_loss", proteinPerKg: 4 });
    expect(g.carbsG).toBeGreaterThanOrEqual(0);
  });

  it("keeps a 50 g fat floor", () => {
    const g = estimateGoals({ ...base, weightKg: 45, fatPerKg: 0.5 });
    expect(g.fatG).toBe(50);
  });

  it("rejects implausible inputs instead of guessing", () => {
    expect(() => estimateGoals({ ...base, weightKg: 10 })).toThrow(RangeError);
    expect(() => estimateGoals({ ...base, ageYears: 12 })).toThrow(RangeError);
  });
});

describe("ageFromBirthDate", () => {
  it("counts full years only", () => {
    expect(ageFromBirthDate("1996-11-17", "2026-11-16")).toBe(29);
    expect(ageFromBirthDate("1996-11-16", "2026-11-16")).toBe(30);
  });
});
