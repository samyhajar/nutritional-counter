import { describe, expect, it } from "vitest";

import { checkinAverages, recoveryOk } from "@/features/checkin/domain/recovery";
import { pickProteinMeal, recommend, type RecommendationInput } from "@/features/nutrition/domain/recommendations";

const base: RecommendationInput = {
  hour: 12,
  entriesCount: 3,
  kcal: { target: 2500, consumed: 1200 },
  protein: { target: 150, consumed: 60 },
  proteinMeal: { id: "m1", name: "Whey + milk", proteinG: 35, kcal: 300 },
  todayWorkout: { name: "Upper A", completed: false },
  tomorrowWorkout: { name: "Lower A" },
  checkin: null,
};

describe("recoveryOk", () => {
  it("is ok without a check-in and with moderate values", () => {
    expect(recoveryOk(null)).toBe(true);
    expect(recoveryOk({ energy: 3, soreness: 3, sleepQuality: 3, sleepHours: 7 })).toBe(true);
  });
  it("is not ok when very sore or exhausted", () => {
    expect(recoveryOk({ energy: 3, soreness: 4, sleepQuality: 3, sleepHours: 7 })).toBe(false);
    expect(recoveryOk({ energy: 1, soreness: 2, sleepQuality: 3, sleepHours: 7 })).toBe(false);
  });
  it("averages check-ins, ignoring missing sleep hours", () => {
    const a = checkinAverages([
      { energy: 4, soreness: 2, sleepQuality: 3, sleepHours: 7 },
      { energy: 3, soreness: 3, sleepQuality: 5, sleepHours: null },
    ]);
    expect(a).toEqual({ count: 2, energy: 3.5, soreness: 2.5, sleepQuality: 4, sleepHours: 7 });
    expect(checkinAverages([]).energy).toBeNull();
  });
});

describe("recommend", () => {
  it("low recovery before a workout comes first", () => {
    const r = recommend({ ...base, checkin: { energy: 1, soreness: 5, sleepQuality: 2, sleepHours: 5 } });
    expect(r?.key).toBe("reco.lowRecovery");
    expect(r?.params.name).toBe("Upper A");
  });
  it("does not warn about recovery once the workout is done", () => {
    const r = recommend({ ...base, checkin: { energy: 1, soreness: 5, sleepQuality: 2, sleepHours: 5 }, todayWorkout: { name: "Upper A", completed: true } });
    expect(r?.key).not.toBe("reco.lowRecovery");
  });
  it("suggests the protein-dense saved meal when there is a gap and headroom", () => {
    const r = recommend(base);
    expect(r?.key).toBe("reco.proteinMeal");
    expect(r?.logMealId).toBe("m1");
    expect(r?.params).toMatchObject({ name: "Whey + milk", protein: 35, gap: 90 });
  });
  it("falls back to a plain protein hint without a suitable meal", () => {
    expect(recommend({ ...base, proteinMeal: null })?.key).toBe("reco.proteinGap");
    expect(recommend({ ...base, proteinMeal: { id: "m2", name: "Big shake", proteinG: 50, kcal: 1600 } })?.key).toBe("reco.proteinGap");
  });
  it("never suggests food before late morning or without a goal", () => {
    expect(recommend({ ...base, hour: 8 })).toBeNull();
    expect(recommend({ ...base, kcal: null, protein: null, tomorrowWorkout: null })).toBeNull();
  });
  it("flags a probably incomplete diary in the afternoon", () => {
    expect(recommend({ ...base, hour: 16, entriesCount: 0, kcal: { target: 2500, consumed: 0 } })?.key).toBe("reco.missingLog");
    expect(recommend({ ...base, hour: 16, kcal: { target: 2500, consumed: 400 } })?.key).toBe("reco.missingLog");
  });
  it("asks for leaner protein when calories are on target but protein is short", () => {
    const r = recommend({ ...base, kcal: { target: 2500, consumed: 2450 }, protein: { target: 150, consumed: 80 } });
    expect(r?.key).toBe("reco.leanProtein");
  });
  it("stays neutral when well over target and prompts prep in the evening", () => {
    expect(recommend({ ...base, kcal: { target: 2500, consumed: 3100 }, protein: { target: 150, consumed: 150 } })?.key).toBe("reco.overTarget");
    expect(recommend({ ...base, hour: 20, kcal: { target: 2500, consumed: 2400 }, protein: { target: 150, consumed: 150 } })?.key).toBe("reco.prepTomorrow");
  });
  it("picks the most protein-dense meal", () => {
    expect(
      pickProteinMeal([
        { id: "a", name: "Oats", proteinG: 20, kcal: 600 },
        { id: "b", name: "Whey", proteinG: 30, kcal: 150 },
        { id: "c", name: "Empty", proteinG: 0, kcal: 0 },
      ])?.id,
    ).toBe("b");
    expect(pickProteinMeal([])).toBeNull();
  });
});
