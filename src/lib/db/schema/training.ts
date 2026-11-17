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
  primaryKey,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const SET_TYPES = ["warmup", "working"] as const;
export const PLANNED_STATUS = ["planned", "moved", "completed", "skipped"] as const;
export const SESSION_STATUS = ["active", "finished", "abandoned"] as const;
export const WORKOUT_VARIANTS = ["full", "short"] as const;

/** Shared exercise library (seeded, shared by every account). Per-user tweaks live in exercise_setting. */
export const exercise = pgTable("exercise", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameDe: text("name_de"),
  equipment: text("equipment").notNull(),
  pattern: text("pattern"),
  primaryMuscles: text("primary_muscles").array().notNull().default(sql`'{}'::text[]`),
  secondaryMuscles: text("secondary_muscles").array().notNull().default(sql`'{}'::text[]`),
  instructions: text("instructions").array().notNull().default(sql`'{}'::text[]`),
  cues: text("cues").array().notNull().default(sql`'{}'::text[]`),
  mistakes: text("mistakes").array().notNull().default(sql`'{}'::text[]`),
  /** Slugs of acceptable substitutions. */
  substitutions: text("substitutions").array().notNull().default(sql`'{}'::text[]`),
  images: text("images").array().notNull().default(sql`'{}'::text[]`),
  /** German and Arabic name, cues and mistakes: { de: {...}, ar: {...} }. */
  i18n: jsonb("i18n").notNull().default({}),
  /** Holds (plank) are logged in seconds instead of reps. */
  isTimed: boolean("is_timed").notNull().default(false),
  /** Smallest load step for progression suggestions; 0 for bodyweight/timed. */
  incrementKg: numeric("increment_kg", { precision: 5, scale: 2 }).notNull().default("2.5"),
  restSeconds: integer("rest_seconds").notNull().default(90),
  note: text("note"),
  source: text("source"),
  sourceId: text("source_id"),
  license: text("license"),
  isArchived: boolean("is_archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Per-user overrides of the library defaults (smallest load step, rest, a personal note). */
export const exerciseSetting = pgTable(
  "exercise_setting",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "cascade" }),
    incrementKg: numeric("increment_kg", { precision: 5, scale: 2 }),
    restSeconds: integer("rest_seconds"),
    note: text("note"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.exerciseId] })],
);

/** Each account owns its own copy of the workout templates, so edits never leak between users. */
export const workoutTemplate = pgTable(
  "workout_template",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    focus: text("focus"),
    sort: integer("sort").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("workout_template_user_code_uq").on(t.userId, t.code)],
);

export const templateExercise = pgTable(
  "template_exercise",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    templateId: uuid("template_id")
      .notNull()
      .references(() => workoutTemplate.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    sort: integer("sort").notNull(),
    workingSets: integer("working_sets").notNull(),
    repMin: integer("rep_min").notNull().default(0),
    repMax: integer("rep_max").notNull().default(0),
    timeMinSeconds: integer("time_min_seconds"),
    timeMaxSeconds: integer("time_max_seconds"),
    restSeconds: integer("rest_seconds"),
    isMain: boolean("is_main").notNull().default(false),
    notes: text("notes"),
  },
  (t) => [
    index("template_exercise_template_idx").on(t.templateId, t.sort),
    check("template_exercise_sets_range", sql`${t.workingSets} BETWEEN 1 AND 10`),
    check("template_exercise_reps_order", sql`${t.repMin} <= ${t.repMax}`),
  ],
);

/** Weekday rules: 1 = Monday … 7 = Sunday. */
export const scheduleRule = pgTable(
  "schedule_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    templateId: uuid("template_id")
      .notNull()
      .references(() => workoutTemplate.id, { onDelete: "cascade" }),
    preferredTime: time("preferred_time"),
    effectiveFrom: date("effective_from").notNull(),
    effectiveTo: date("effective_to"),
  },
  (t) => [
    index("schedule_rule_user_idx").on(t.userId, t.effectiveFrom),
    check("schedule_rule_weekday_range", sql`${t.weekday} BETWEEN 1 AND 7`),
  ],
);

/**
 * A concrete session on the calendar. Moving a workout changes planned_date but
 * keeps the row (and original_date), so adherence never counts it as missed.
 */
export const plannedWorkout = pgTable(
  "planned_workout",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    templateId: uuid("template_id")
      .notNull()
      .references(() => workoutTemplate.id, { onDelete: "cascade" }),
    plannedDate: date("planned_date").notNull(),
    plannedTime: time("planned_time"),
    originalDate: date("original_date").notNull(),
    status: text("status", { enum: PLANNED_STATUS }).notNull().default("planned"),
    variant: text("variant", { enum: WORKOUT_VARIANTS }).notNull().default("full"),
    moveReason: text("move_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("planned_workout_origin_uq").on(t.userId, t.templateId, t.originalDate),
    index("planned_workout_user_date_idx").on(t.userId, t.plannedDate),
  ],
);

export const workoutSession = pgTable(
  "workout_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    plannedWorkoutId: uuid("planned_workout_id").references(() => plannedWorkout.id, { onDelete: "set null" }),
    templateId: uuid("template_id").references(() => workoutTemplate.id, { onDelete: "set null" }),
    templateName: text("template_name").notNull(),
    templateVersion: integer("template_version").notNull().default(1),
    localDate: date("local_date").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    status: text("status", { enum: SESSION_STATUS }).notNull().default("active"),
    variant: text("variant", { enum: WORKOUT_VARIANTS }).notNull().default("full"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("workout_session_user_date_idx").on(t.userId, t.localDate)],
);

export const sessionExercise = pgTable(
  "session_exercise",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => workoutSession.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    substitutedForId: uuid("substituted_for_id").references(() => exercise.id, { onDelete: "set null" }),
    sort: integer("sort").notNull(),
    targetSets: integer("target_sets").notNull(),
    repMin: integer("rep_min").notNull().default(0),
    repMax: integer("rep_max").notNull().default(0),
    timeMinSeconds: integer("time_min_seconds"),
    timeMaxSeconds: integer("time_max_seconds"),
    restSeconds: integer("rest_seconds").notNull().default(90),
    skipped: boolean("skipped").notNull().default(false),
    painFlag: boolean("pain_flag").notNull().default(false),
    notes: text("notes"),
  },
  (t) => [index("session_exercise_session_idx").on(t.sessionId, t.sort)],
);

export const workoutSet = pgTable(
  "workout_set",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionExerciseId: uuid("session_exercise_id")
      .notNull()
      .references(() => sessionExercise.id, { onDelete: "cascade" }),
    setIndex: integer("set_index").notNull(),
    setType: text("set_type", { enum: SET_TYPES }).notNull().default("working"),
    weightKg: numeric("weight_kg", { precision: 6, scale: 2 }),
    reps: integer("reps"),
    durationSeconds: integer("duration_seconds"),
    rir: numeric("rir", { precision: 3, scale: 1 }),
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    /** Client-generated idempotency key so a retried save never duplicates a set. */
    clientId: text("client_id").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("workout_set_exercise_index_uq").on(t.sessionExerciseId, t.setIndex),
    check("workout_set_index_positive", sql`${t.setIndex} >= 1`),
    check("workout_set_weight_range", sql`${t.weightKg} IS NULL OR (${t.weightKg} BETWEEN 0 AND 500)`),
    check("workout_set_reps_range", sql`${t.reps} IS NULL OR (${t.reps} BETWEEN 0 AND 100)`),
    check("workout_set_duration_range", sql`${t.durationSeconds} IS NULL OR (${t.durationSeconds} BETWEEN 0 AND 3600)`),
    check("workout_set_rir_range", sql`${t.rir} IS NULL OR (${t.rir} BETWEEN 0 AND 10)`),
  ],
);

export type Exercise = typeof exercise.$inferSelect;
export type ExerciseSetting = typeof exerciseSetting.$inferSelect;
export type WorkoutTemplate = typeof workoutTemplate.$inferSelect;
export type TemplateExercise = typeof templateExercise.$inferSelect;
export type ScheduleRule = typeof scheduleRule.$inferSelect;
export type PlannedWorkout = typeof plannedWorkout.$inferSelect;
export type WorkoutSession = typeof workoutSession.$inferSelect;
export type SessionExercise = typeof sessionExercise.$inferSelect;
export type WorkoutSet = typeof workoutSet.$inferSelect;
