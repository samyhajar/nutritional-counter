import { describe, expect, it } from "vitest";

import { renderReason, renderSummary, suggestNext, type PriorSet } from "@/features/training/domain/progression";
import { createT } from "@/lib/i18n/t";

const set = (reps: number, weightKg: number, rir: number | null = 2, extra: Partial<PriorSet> = {}): PriorSet => ({
  setType: "working",
  completed: true,
  weightKg,
  reps,
  durationSeconds: null,
  rir,
  ...extra,
});

const base = { mode: "reps" as const, targetMin: 10, targetMax: 12, incrementKg: 1, introPhase: false };

describe("suggestNext", () => {
  it("Scenario E: 2 × 12 strict curls at 8 kg with reserve → suggest 9 kg, never 12 kg", () => {
    const s = suggestNext({ ...base, prior: { date: "2026-11-17", painFlag: false, sets: [set(12, 8), set(12, 8)] } });
    expect(s.kind).toBe("increase");
    expect(s.weightKg).toBe(9);
    expect(s.summary).toEqual({ key: "suggest.lastTimeAt", sets: "2 × 12", weight: 8, rir: 2 });
    expect(renderSummary(createT("en"), s.summary)).toBe("Last time: 2 × 12 at 8 kg (RIR 2)");
    expect(s.reason.key).toBe("suggest.increaseWeight");
    expect(renderReason(createT("en"), s.reason)).toContain("9 kg");
    expect(renderReason(createT("de"), s.reason)).toContain("9 kg");
  });

  it("holds when reps are inside the range but not at the top", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: false, sets: [set(12, 8), set(10, 8)] } });
    expect(s.kind).toBe("hold");
    expect(s.weightKg).toBe(8);
  });

  it("holds when any set fell below the range", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: false, sets: [set(12, 8), set(8, 8)] } });
    expect(s.kind).toBe("hold");
  });

  it("reduces when every set fell below the range", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: false, sets: [set(7, 10), set(6, 10)] } });
    expect(s.kind).toBe("reduce");
    expect(s.weightKg).toBe(9);
  });

  it("never increases after a pain flag", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: true, sets: [set(12, 8), set(12, 8)] } });
    expect(s.kind).toBe("hold");
    expect(s.reason.key).toBe("suggest.pain");
    expect(renderReason(createT("en"), s.reason)).toMatch(/pain/i);
  });

  it("never increases during the intro phase", () => {
    const s = suggestNext({ ...base, introPhase: true, prior: { date: "d", painFlag: false, sets: [set(12, 8), set(12, 8)] } });
    expect(s.kind).toBe("hold");
  });

  it("never increases when RIR was 0", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: false, sets: [set(12, 8, 0), set(12, 8, 0)] } });
    expect(s.kind).toBe("hold");
  });

  it("treats unknown RIR as acceptable, not as failure", () => {
    const s = suggestNext({ ...base, prior: { date: "d", painFlag: false, sets: [set(12, 8, null), set(12, 8, null)] } });
    expect(s.kind).toBe("increase");
  });

  it("holds when recovery is poor", () => {
    const s = suggestNext({ ...base, recoveryOk: false, prior: { date: "d", painFlag: false, sets: [set(12, 8), set(12, 8)] } });
    expect(s.kind).toBe("hold");
  });

  it("starts light with no prior session and ignores warm-ups", () => {
    expect(suggestNext({ ...base, prior: null }).kind).toBe("start");
    const warmupOnly = { date: "d", painFlag: false, sets: [set(10, 4, 5, { setType: "warmup" })] };
    expect(suggestNext({ ...base, prior: warmupOnly }).kind).toBe("start");
  });

  it("timed holds progress by seconds, not kilograms", () => {
    const hold = (sec: number): PriorSet => ({ setType: "working", completed: true, weightKg: null, reps: null, durationSeconds: sec, rir: null });
    const s = suggestNext({ mode: "time", targetMin: 30, targetMax: 45, incrementKg: 0, introPhase: false, prior: { date: "d", painFlag: false, sets: [hold(45), hold(45), hold(45)] } });
    expect(s.kind).toBe("increase");
    expect(s.weightKg).toBeNull();
    expect(s.target).toBe(50);
  });

  it("machine increments are respected (2.5 kg steps)", () => {
    const s = suggestNext({ ...base, incrementKg: 2.5, prior: { date: "d", painFlag: false, sets: [set(12, 40), set(12, 40), set(12, 40)] } });
    expect(s.weightKg).toBe(42.5);
  });
});
