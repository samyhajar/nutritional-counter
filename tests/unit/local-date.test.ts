import { describe, expect, it } from "vitest";

import {
  addLocalDays,
  isLocalDate,
  isoWeekday,
  localDateOf,
  localDateRange,
  startOfLocalDate,
} from "@/lib/dates/local-date";

const VIENNA = "Europe/Vienna";

describe("localDateOf", () => {
  it("assigns a late-evening UTC instant to the next Vienna day in winter (UTC+1)", () => {
    expect(localDateOf(new Date("2026-11-16T23:30:00Z"), VIENNA)).toBe("2026-11-17");
  });

  it("assigns a late-evening UTC instant to the next Vienna day in summer (UTC+2)", () => {
    expect(localDateOf(new Date("2026-07-01T22:30:00Z"), VIENNA)).toBe("2026-07-02");
    expect(localDateOf(new Date("2026-07-01T21:59:59Z"), VIENNA)).toBe("2026-07-01");
  });

  it("keeps an instant just before Vienna midnight on the same day", () => {
    expect(localDateOf(new Date("2026-11-16T22:59:59Z"), VIENNA)).toBe("2026-11-16");
  });
});

describe("startOfLocalDate / localDateRange across DST", () => {
  it("2026-10-25 (clocks back) is 25 hours long", () => {
    const { start, end } = localDateRange("2026-10-25", VIENNA);
    expect(start.toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(end.toISOString()).toBe("2026-10-25T23:00:00.000Z");
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(25);
  });

  it("2027-03-28 (clocks forward) is 23 hours long", () => {
    const { start, end } = localDateRange("2027-03-28", VIENNA);
    expect(start.toISOString()).toBe("2027-03-27T23:00:00.000Z");
    expect(end.toISOString()).toBe("2027-03-28T22:00:00.000Z");
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(23);
  });

  it("ranges are half-open and contiguous", () => {
    const a = localDateRange("2026-11-16", VIENNA);
    const b = localDateRange("2026-11-17", VIENNA);
    expect(a.end.getTime()).toBe(b.start.getTime());
    expect(localDateOf(a.end, VIENNA)).toBe("2026-11-17");
    expect(localDateOf(new Date(a.end.getTime() - 1), VIENNA)).toBe("2026-11-16");
  });

  it("start of day is local midnight", () => {
    expect(startOfLocalDate("2026-11-16", VIENNA).toISOString()).toBe("2026-11-15T23:00:00.000Z");
  });
});

describe("calendar helpers", () => {
  it("adds days across month and year boundaries", () => {
    expect(addLocalDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addLocalDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("computes ISO weekdays (Mon=1 … Sun=7)", () => {
    expect(isoWeekday("2026-11-16")).toBe(1); // Monday
    expect(isoWeekday("2026-11-17")).toBe(2); // Tuesday, program start
    expect(isoWeekday("2026-11-22")).toBe(7); // Sunday
  });

  it("validates ISO dates strictly", () => {
    expect(isLocalDate("2026-02-29")).toBe(false);
    expect(isLocalDate("2028-02-29")).toBe(true);
    expect(isLocalDate("2026-11-1")).toBe(false);
    expect(() => addLocalDays("nope", 1)).toThrow(RangeError);
  });
});
