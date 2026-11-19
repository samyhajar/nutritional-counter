import { describe, expect, it } from "vitest";

import { incrementFor, isCurated, mapEquipment, matchesEquipment, matchesQuery, restFor, slugFromSourceId } from "@/features/training/domain/catalog";

describe("exercise catalog mapping", () => {
  it("maps free-exercise-db equipment words onto the app's", () => {
    expect(mapEquipment("body only")).toBe("bodyweight");
    expect(mapEquipment("e-z curl bar")).toBe("barbell");
    expect(mapEquipment("kettlebells")).toBe("kettlebell");
    expect(mapEquipment("bands")).toBe("band");
    expect(mapEquipment("medicine ball")).toBe("other");
    expect(mapEquipment(null)).toBe("other");
    expect(mapEquipment("Machine")).toBe("machine");
  });

  it("builds stable slugs from source ids", () => {
    expect(slugFromSourceId("Barbell_Bench_Press_-_Medium_Grip")).toBe("barbell-bench-press-medium-grip");
    expect(slugFromSourceId("3_4_Sit-Up")).toBe("3-4-sit-up");
  });

  it("picks load steps and rest by equipment and category", () => {
    expect(incrementFor("barbell")).toBe(2.5);
    expect(incrementFor("dumbbell")).toBe(2);
    expect(incrementFor("bodyweight")).toBe(0);
    expect(restFor("strength")).toBe(90);
    expect(restFor("stretching")).toBe(60);
  });

  it("filters by equipment family", () => {
    expect(matchesEquipment("free", "dumbbell")).toBe(true);
    expect(matchesEquipment("free", "machine")).toBe(false);
    expect(matchesEquipment("body", "bodyweight")).toBe(true);
    expect(matchesEquipment("other", "band")).toBe(true);
    expect(matchesEquipment("all", "cable")).toBe(true);
  });

  it("searches names without caring about case or accents", () => {
    expect(matchesQuery("ROW", "Seated cable row")).toBe(true);
    expect(matchesQuery("latzug", "Lat pulldown", "Latzug")).toBe(true);
    expect(matchesQuery("rudern", "Lat pulldown", "Latzug")).toBe(false);
    expect(matchesQuery("", "anything")).toBe(true);
  });

  it("tells the curated program exercises from the imported catalog by their cues", () => {
    expect(isCurated({ cues: ["Brace, then press."] })).toBe(true);
    expect(isCurated({ cues: [] })).toBe(false);
  });
});
