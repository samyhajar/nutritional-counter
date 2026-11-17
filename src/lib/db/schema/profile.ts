import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const SEX_FOR_FORMULA = ["female", "male"] as const;
export const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active"] as const;
export const GOAL_METHODS = ["manual", "mifflin_st_jeor"] as const;

/** One row per owner. Height and preferences live here; goals are versioned separately. */
export const profile = pgTable(
  "profile",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    displayName: text("display_name"),
    heightCm: numeric("height_cm", { precision: 5, scale: 1 }),
    birthDate: date("birth_date"),
    sexForFormula: text("sex_for_formula", { enum: SEX_FOR_FORMULA }),
    activityLevel: text("activity_level", { enum: ACTIVITY_LEVELS }),
    timezone: text("timezone").notNull().default("Europe/Vienna"),
    locale: text("locale").notNull().default("en"),
    unitSystem: text("unit_system").notNull().default("metric"),
    onboardingComplete: boolean("onboarding_complete").notNull().default(false),
    preferences: jsonb("preferences").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("profile_height_range", sql`${t.heightCm} IS NULL OR (${t.heightCm} BETWEEN 100 AND 250)`),
  ],
);

/**
 * Effective-dated nutrition goals. The goal that applies to a day is the latest
 * version whose effective_from <= that day. Past days are never rewritten.
 */
export const goalVersion = pgTable(
  "goal_version",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    effectiveFrom: date("effective_from").notNull(),
    kcal: integer("kcal").notNull(),
    proteinG: numeric("protein_g", { precision: 6, scale: 1 }).notNull(),
    carbsG: numeric("carbs_g", { precision: 6, scale: 1 }).notNull(),
    fatG: numeric("fat_g", { precision: 6, scale: 1 }).notNull(),
    fiberG: numeric("fiber_g", { precision: 6, scale: 1 }),
    waterMl: integer("water_ml"),
    method: text("method", { enum: GOAL_METHODS }).notNull().default("manual"),
    estimateInputs: jsonb("estimate_inputs"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("goal_version_user_effective_idx").on(t.userId, t.effectiveFrom),
    check("goal_version_kcal_range", sql`${t.kcal} BETWEEN 800 AND 8000`),
    check("goal_version_macros_nonnegative", sql`${t.proteinG} >= 0 AND ${t.carbsG} >= 0 AND ${t.fatG} >= 0`),
  ],
);

/** Manual body-weight (and optional circumference) entries. */
export const bodyMeasurement = pgTable(
  "body_measurement",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    localDate: date("local_date").notNull(),
    measuredAt: timestamp("measured_at", { withTimezone: true }).notNull().defaultNow(),
    weightKg: numeric("weight_kg", { precision: 5, scale: 2 }),
    waistCm: numeric("waist_cm", { precision: 5, scale: 1 }),
    chestCm: numeric("chest_cm", { precision: 5, scale: 1 }),
    armCm: numeric("arm_cm", { precision: 5, scale: 1 }),
    hipCm: numeric("hip_cm", { precision: 5, scale: 1 }),
    thighCm: numeric("thigh_cm", { precision: 5, scale: 1 }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("body_measurement_user_date_idx").on(t.userId, t.localDate),
    check("body_measurement_weight_range", sql`${t.weightKg} IS NULL OR (${t.weightKg} BETWEEN 20 AND 400)`),
  ],
);

/**
 * One optional check-in per local day: 1-5 scales plus hours slept. Feeds the
 * progression engine (low recovery holds loads) and the Progress tab.
 */
export const dailyCheckin = pgTable(
  "daily_checkin",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    localDate: date("local_date").notNull(),
    energy: integer("energy").notNull(),
    soreness: integer("soreness").notNull(),
    sleepQuality: integer("sleep_quality").notNull(),
    sleepHours: numeric("sleep_hours", { precision: 4, scale: 1 }),
    mood: integer("mood"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("daily_checkin_user_date_uq").on(t.userId, t.localDate),
    check("daily_checkin_scales", sql`${t.energy} BETWEEN 1 AND 5 AND ${t.soreness} BETWEEN 1 AND 5 AND ${t.sleepQuality} BETWEEN 1 AND 5 AND (${t.mood} IS NULL OR ${t.mood} BETWEEN 1 AND 5)`),
    check("daily_checkin_sleep_range", sql`${t.sleepHours} IS NULL OR (${t.sleepHours} BETWEEN 0 AND 24)`),
  ],
);

export type DailyCheckin = typeof dailyCheckin.$inferSelect;
export type BodyMeasurement = typeof bodyMeasurement.$inferSelect;
export type Profile = typeof profile.$inferSelect;
export type GoalVersion = typeof goalVersion.$inferSelect;
export type NewGoalVersion = typeof goalVersion.$inferInsert;
