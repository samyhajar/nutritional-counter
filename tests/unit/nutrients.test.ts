import { describe, expect, it } from "vitest";

import { computedKcal, gramsFor, progress, referenceFactor, scale, sumAmounts, type Per100 } from "@/features/nutrition/domain/nutrients";

const egg: Per100 = { kcal: 143, proteinG: 12.6, carbsG: 0.7, fatG: 9.5, fiberG: 0, sugarG: 0.7, satFatG: 3.1, saltG: 0.3 };

describe("portions", () => {
  it("Scenario A: three large eggs at 60 g each", () => {
    const factor = referenceFactor({ quantity: 3, unit: "serving", servingGrams: 60, basis: "per_100g" });
    expect(factor).toBe(1.8);
    const amounts = scale(egg, factor);
    expect(amounts.kcal).toBe(257.4);
    expect(amounts.proteinG).toBe(22.68);
  });

  it("converts ml with density and respects per-100ml basis", () => {
    expect(gramsFor({ quantity: 250, unit: "ml", density: 1.03, basis: "per_100ml" })).toBe(257.5);
    expect(referenceFactor({ quantity: 250, unit: "ml", density: 1.03, basis: "per_100ml" })).toBe(2.5);
    expect(referenceFactor({ quantity: 257.5, unit: "g", density: 1.03, basis: "per_100ml" })).toBe(2.5);
    expect(referenceFactor({ quantity: 250, unit: "ml", density: null, basis: "per_100g" })).toBe(2.5);
  });

  it("refuses unknown serving sizes and non-positive quantities", () => {
    expect(() => gramsFor({ quantity: 1, unit: "serving", servingGrams: null, basis: "per_100g" })).toThrow(RangeError);
    expect(() => gramsFor({ quantity: 0, unit: "g", basis: "per_100g" })).toThrow(RangeError);
  });
});

describe("totals and goals", () => {
  it("keeps unknown values unknown and flags incomplete nutrients", () => {
    const a = scale({ ...egg, fiberG: null }, 1);
    const b = scale(egg, 0.5);
    const t = sumAmounts([a, b]);
    expect(t.kcal).toBe(214.5);
    expect(t.fiberG).toBe(0); // only b contributed
    expect(t.incomplete).toEqual(["fiberG"]);
    expect(t.entries).toBe(2);
  });

  it("shows over-target as a positive overshoot, never a negative remainder", () => {
    expect(progress(130, 82)).toEqual({ target: 130, consumed: 82, remaining: 48, over: 0, ratio: 82 / 130 });
    const p = progress(2400, 2650);
    expect(p.remaining).toBe(0);
    expect(p.over).toBe(250);
    expect(p.ratio).toBe(1);
    expect(progress(130, null).consumed).toBe(0);
  });

  it("computes 4/4/9 energy only when all macros are known", () => {
    expect(computedKcal({ proteinG: 10, carbsG: 20, fatG: 5 })).toBe(165);
    expect(computedKcal({ proteinG: 10, carbsG: null, fatG: 5 })).toBeNull();
  });

  it("avoids floating-point drift in sums", () => {
    const items = Array.from({ length: 10 }, () => scale({ ...egg, kcal: 0.1 }, 1));
    expect(sumAmounts(items).kcal).toBe(1);
  });
});
