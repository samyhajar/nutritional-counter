import { describe, expect, it } from "vitest";

import { bestE1Rm, epley1Rm, goalOn, lastPerDay, nextMilestone, niceTicks, nutritionSummary, rollingAverage, trainingWeeks, weekStreak, weeklyRate } from "@/features/progress/domain/trend";

describe("lastPerDay", () => {
  it("keeps the last value of each day, sorted by date", () => {
    expect(
      lastPerDay([
        { date: "2026-11-02", value: 74 },
        { date: "2026-11-01", value: 80 },
        { date: "2026-11-02", value: 73.4 },
      ]),
    ).toEqual([
      { date: "2026-11-01", value: 80 },
      { date: "2026-11-02", value: 73.4 },
    ]);
  });
});

describe("rollingAverage", () => {
  it("averages the trailing window by date, not by index", () => {
    const pts = [
      { date: "2026-11-01", value: 80 },
      { date: "2026-11-02", value: 82 },
      { date: "2026-11-20", value: 70 },
    ];
    const avg = rollingAverage(pts, 7);
    expect(avg[1]!.value).toBe(81);
    expect(avg[2]!.value).toBe(70); // the earlier points fall outside the 7-day window
  });
});

describe("weeklyRate", () => {
  it("returns kg per week from a least-squares fit", () => {
    const pts = Array.from({ length: 15 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, value: 80 - i * 0.05 }));
    expect(weeklyRate(pts, 28)).toBeCloseTo(-0.35, 5);
  });
  it("needs at least two points and a 7-day span", () => {
    expect(weeklyRate([{ date: "2026-11-01", value: 80 }])).toBeNull();
    expect(
      weeklyRate([
        { date: "2026-11-01", value: 80 },
        { date: "2026-11-04", value: 79 },
      ]),
    ).toBeNull();
  });
  it("ignores points outside the window", () => {
    const pts = [
      { date: "2026-01-01", value: 95 },
      { date: "2026-11-01", value: 80 },
      { date: "2026-11-15", value: 80 },
    ];
    expect(weeklyRate(pts, 28)).toBe(0);
  });
});

describe("strength estimate", () => {
  it("uses Epley and keeps single reps as-is", () => {
    expect(epley1Rm(100, 1)).toBe(100);
    expect(epley1Rm(60, 10)).toBeCloseTo(80);
  });
  it("picks the best completed working set and ignores warm-ups and empty sets", () => {
    expect(
      bestE1Rm([
        { weightKg: 100, reps: 5, completed: true, setType: "warmup" },
        { weightKg: 60, reps: 10, completed: true, setType: "working" },
        { weightKg: 70, reps: 6, completed: true, setType: "working" },
        { weightKg: 90, reps: 3, completed: false, setType: "working" },
        { weightKg: null, reps: 12, completed: true, setType: "working" },
      ]),
    ).toBeCloseTo(84);
    expect(bestE1Rm([])).toBeNull();
  });
});

describe("nutritionSummary", () => {
  const goals = [
    { effectiveFrom: "2026-11-01", kcal: 2000, proteinG: 130 },
    { effectiveFrom: "2026-11-05", kcal: 2500, proteinG: 150 },
  ];
  it("resolves the goal in force per day", () => {
    expect(goalOn(goals, "2026-11-04")!.kcal).toBe(2000);
    expect(goalOn(goals, "2026-11-05")!.kcal).toBe(2500);
    expect(goalOn(goals, "2026-10-31")).toBeNull();
  });
  it("treats unlogged days as not logged, never as zero", () => {
    const s = nutritionSummary(
      [
        { date: "2026-11-04", kcal: 1900, proteinG: 135 },
        { date: "2026-11-06", kcal: 2900, proteinG: 120 },
      ],
      goals,
      "2026-11-03",
      "2026-11-06",
    );
    expect(s.daysInRange).toBe(4);
    expect(s.daysLogged).toBe(2);
    expect(s.avgKcal).toBe(2400);
    expect(s.proteinHitDays).toBe(1);
    expect(s.kcalWithinDays).toBe(1);
    expect(s.comparableDays).toBe(2);
    expect(s.days.find((d) => d.date === "2026-11-05")!.logged).toBe(false);
  });
  it("has no averages with no logs", () => {
    const s = nutritionSummary([], goals, "2026-11-03", "2026-11-04");
    expect(s.avgKcal).toBeNull();
    expect(s.daysLogged).toBe(0);
  });
});

describe("training consistency", () => {
  const planned = [
    { date: "2026-11-02", status: "completed" },
    { date: "2026-11-03", status: "skipped" },
    { date: "2026-11-05", status: "planned" },
    { date: "2026-11-09", status: "planned" },
  ];
  it("counts planned (not skipped) and done per ISO week", () => {
    const weeks = trainingWeeks(planned, ["2026-11-02", "2026-11-05", "2026-11-14"], "2026-11-02", 2);
    expect(weeks).toEqual([
      { start: "2026-11-02", planned: 2, completed: 2 },
      { start: "2026-11-09", planned: 1, completed: 1 },
    ]);
  });
  it("streak counts trailing weeks with a session", () => {
    expect(
      weekStreak([
        { start: "a", planned: 2, completed: 0 },
        { start: "b", planned: 2, completed: 1 },
        { start: "c", planned: 2, completed: 2 },
      ]),
    ).toBe(2);
    expect(
      weekStreak([
        { start: "a", planned: 2, completed: 1 },
        { start: "b", planned: 2, completed: 0 },
      ]),
    ).toBe(0);
  });
  it("milestones", () => {
    expect(nextMilestone(0)).toBe(4);
    expect(nextMilestone(4)).toBe(16);
    expect(nextMilestone(120)).toBeNull();
  });
});

describe("niceTicks", () => {
  it("produces round steps covering the range", () => {
    expect(niceTicks(72.3, 74.1, 4)).toEqual([72, 72.5, 73, 73.5, 74, 74.5]);
    expect(niceTicks(0, 2600, 4)).toEqual([0, 1000, 2000, 3000]);
  });
  it("handles a flat series", () => {
    expect(niceTicks(73, 73, 4).length).toBeGreaterThan(1);
  });
});
