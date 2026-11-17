import { describe, expect, it } from "vitest";

import { adherence, expectedWorkouts, missingPlanned, parseScheduleForm, weekBounds } from "@/features/training/domain/schedule";

const rules = [
  { weekday: 1, templateId: "lower_a", preferredTime: "09:30", effectiveFrom: "2026-11-23", effectiveTo: null },
  { weekday: 2, templateId: "upper_a", preferredTime: "09:30", effectiveFrom: "2026-11-23", effectiveTo: null },
  { weekday: 4, templateId: "lower_b", preferredTime: "09:30", effectiveFrom: "2026-11-23", effectiveTo: null },
  { weekday: 5, templateId: "upper_b", preferredTime: "09:30", effectiveFrom: "2026-11-23", effectiveTo: null },
];

describe("expectedWorkouts", () => {
  it("produces Mon lower / Tue upper / Thu lower / Fri upper from the rules", () => {
    const week = expectedWorkouts(rules, "2026-11-23", 7);
    expect(week.map((w) => [w.date, w.templateId])).toEqual([
      ["2026-11-23", "lower_a"],
      ["2026-11-24", "upper_a"],
      ["2026-11-26", "lower_b"],
      ["2026-11-27", "upper_b"],
    ]);
  });

  it("ignores dates before a rule is effective (first irregular week is seeded explicitly)", () => {
    expect(expectedWorkouts(rules, "2026-11-16", 7)).toEqual([]);
  });

  it("respects effective_to", () => {
    const ended = rules.map((r) => ({ ...r, effectiveTo: "2026-11-27" }));
    expect(expectedWorkouts(ended, "2026-11-30", 7)).toEqual([]);
  });
});

describe("missingPlanned", () => {
  it("does not re-create a workout that was moved away from its rule date", () => {
    const expected = expectedWorkouts(rules, "2026-11-23", 7);
    const existing = [
      { templateId: "lower_a", originalDate: "2026-11-23", plannedDate: "2026-11-25", status: "moved" as const },
    ];
    const missing = missingPlanned(expected, existing);
    expect(missing.map((m) => m.templateId)).toEqual(["upper_a", "lower_b", "upper_b"]);
  });
});

describe("weekBounds / adherence", () => {
  it("weeks start on Monday", () => {
    expect(weekBounds("2026-11-19")).toEqual({ start: "2026-11-16", end: "2026-11-22" });
    expect(weekBounds("2026-11-22")).toEqual({ start: "2026-11-16", end: "2026-11-22" });
  });

  it("counts completed over planned, moved sessions are not missed, skipped ones are excluded", () => {
    const a = adherence([
      { templateId: "x", originalDate: "d", plannedDate: "d", status: "completed" },
      { templateId: "y", originalDate: "d", plannedDate: "e", status: "moved" },
      { templateId: "z", originalDate: "d", plannedDate: "d", status: "skipped" },
    ]);
    expect(a).toEqual({ planned: 2, completed: 1, ratio: 0.5 });
    expect(adherence([]).ratio).toBeNull();
  });
});

describe("parseScheduleForm", () => {
  const owned = new Set(["t-lower", "t-upper"]);

  it("turns the weekday selects into rules and skips rest days", () => {
    const result = parseScheduleForm({ d1: "t-lower", d2: "t-upper", d3: "", d4: "t-lower", d5: "t-upper", time: "18:00" }, owned);
    expect(result).toEqual({
      ok: true,
      rules: [
        { weekday: 1, templateId: "t-lower" },
        { weekday: 2, templateId: "t-upper" },
        { weekday: 4, templateId: "t-lower" },
        { weekday: 5, templateId: "t-upper" },
      ],
      time: "18:00",
    });
  });

  it("rejects template ids the user does not own", () => {
    expect(parseScheduleForm({ d1: "someone-elses" }, owned)).toEqual({ ok: false, error: "Unknown workout" });
  });

  it("rejects a malformed time and accepts an empty one", () => {
    expect(parseScheduleForm({ d1: "t-lower", time: "25:99" }, owned)).toEqual({ ok: false, error: "Time must be HH:MM" });
    expect(parseScheduleForm({ d1: "t-lower", time: "" }, owned)).toMatchObject({ ok: true, time: null });
  });

  it("allows a week with no training days", () => {
    expect(parseScheduleForm({}, owned)).toEqual({ ok: true, rules: [], time: null });
  });
});
