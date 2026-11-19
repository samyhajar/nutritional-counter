import { describe, expect, it } from "vitest";

import { dueReminders, formatMinutes, inQuietHours, minutesOf, type DayState, type ReminderPrefs } from "@/features/notifications/domain/reminders";

const prefs: ReminderPrefs = {
  pushEnabled: true,
  breakfastTime: "08:30",
  lunchTime: "12:30",
  dinnerTime: "19:30",
  workoutReminder: true,
  workoutMinutesBefore: 30,
  eveningCheck: true,
  eveningTime: "20:30",
  quietFrom: null,
  quietTo: null,
  maxPerDay: 4,
};

const quiet = (over: Partial<DayState> = {}): DayState => ({
  loggedSlots: new Set(),
  entriesCount: 0,
  workout: null,
  activeSession: false,
  sentToday: new Set(),
  ...over,
});

describe("reminders", () => {
  it("parses and formats times", () => {
    expect(minutesOf("08:30")).toBe(510);
    expect(minutesOf("19:05:00")).toBe(1145);
    expect(formatMinutes(510)).toBe("08:30");
    expect(formatMinutes(-30)).toBe("23:30");
  });

  it("quiet hours wrap midnight", () => {
    expect(inQuietHours(minutesOf("23:00"), "22:00", "07:00")).toBe(true);
    expect(inQuietHours(minutesOf("03:00"), "22:00", "07:00")).toBe(true);
    expect(inQuietHours(minutesOf("12:00"), "22:00", "07:00")).toBe(false);
    expect(inQuietHours(minutesOf("13:00"), "12:00", "14:00")).toBe(true);
    expect(inQuietHours(minutesOf("13:00"), "12:00", "12:00")).toBe(false);
    expect(inQuietHours(minutesOf("13:00"), null, "14:00")).toBe(false);
  });

  it("sends a meal reminder once its time has passed, within the window, when the slot is empty", () => {
    expect(dueReminders(prefs, quiet(), minutesOf("08:29"))).toEqual([]);
    expect(dueReminders(prefs, quiet(), minutesOf("08:35"))).toEqual([{ kind: "meal:breakfast", at: 510 }]);
    expect(dueReminders(prefs, quiet(), minutesOf("08:55"))).toEqual([]);
    expect(dueReminders(prefs, quiet({ loggedSlots: new Set(["breakfast"]) }), minutesOf("08:35"))).toEqual([]);
  });

  it("never repeats a reminder sent today", () => {
    expect(dueReminders(prefs, quiet({ sentToday: new Set(["meal:breakfast"]) }), minutesOf("08:35"))).toEqual([]);
  });

  it("reminds before a planned workout and not once it is running or done", () => {
    const planned = quiet({ workout: { name: "Lower body", plannedTime: "18:00", status: "planned" } });
    expect(dueReminders(prefs, planned, minutesOf("17:35"))).toEqual([{ kind: "workout", at: minutesOf("17:30") }]);
    expect(dueReminders(prefs, { ...planned, activeSession: true }, minutesOf("17:35"))).toEqual([]);
    expect(dueReminders(prefs, quiet({ workout: { name: "Lower body", plannedTime: "18:00", status: "completed" } }), minutesOf("17:35"))).toEqual([]);
    const noTime = quiet({ workout: { name: "Upper body", plannedTime: null, status: "moved" } });
    expect(dueReminders(prefs, noTime, minutesOf("09:05"))).toEqual([{ kind: "workout", at: minutesOf("09:00") }]);
  });

  it("checks in the evening only when nothing was logged", () => {
    expect(dueReminders(prefs, quiet(), minutesOf("20:40"))).toEqual([{ kind: "evening", at: minutesOf("20:30") }]);
    expect(dueReminders(prefs, quiet({ entriesCount: 3 }), minutesOf("20:40"))).toEqual([]);
  });

  it("respects quiet hours, the daily cap and the master switch", () => {
    expect(dueReminders({ ...prefs, quietFrom: "08:00", quietTo: "09:00" }, quiet(), minutesOf("08:35"))).toEqual([]);
    const capped = quiet({ sentToday: new Set(["meal:lunch", "meal:breakfast", "evening", "workout"]) });
    expect(dueReminders(prefs, capped, minutesOf("19:35"))).toEqual([]);
    expect(dueReminders({ ...prefs, pushEnabled: false }, quiet(), minutesOf("08:35"))).toEqual([]);
  });

  it("orders several due reminders by time and fills the remaining room", () => {
    const both = dueReminders({ ...prefs, dinnerTime: "19:25", eveningTime: "19:20", maxPerDay: 1 }, quiet(), minutesOf("19:30"));
    expect(both).toEqual([{ kind: "evening", at: minutesOf("19:20") }]);
  });
});
