import "server-only";

import { and, asc, count, desc, eq, exists, gte, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { bodyMeasurement, exercise, foodEntry, goalVersion, plannedWorkout, sessionExercise, workoutSession, workoutSet } from "@/lib/db/schema";
import type { LocalDate } from "@/lib/dates/local-date";
import { getLocale } from "@/lib/i18n/server";

import { localizeExercise, type LocalizedExercise } from "@/features/training/domain/localize";

import { bestE1Rm, type DatedValue, type GoalLike, type NutritionDay } from "../domain/trend";

/** Weight entries in [from, to], one point per measurement, ascending. */
export async function listWeights(userId: string, from: LocalDate, to: LocalDate): Promise<DatedValue[]> {
  const rows = await getDb()
    .select({ date: bodyMeasurement.localDate, weightKg: bodyMeasurement.weightKg })
    .from(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), isNotNull(bodyMeasurement.weightKg), gte(bodyMeasurement.localDate, from), lte(bodyMeasurement.localDate, to)))
    .orderBy(asc(bodyMeasurement.localDate), asc(bodyMeasurement.measuredAt));
  return rows.map((r) => ({ date: r.date, value: Number(r.weightKg) }));
}

/** Daily kcal and protein totals for logged days in [from, to] (one SQL GROUP BY). */
export async function listNutritionDays(userId: string, from: LocalDate, to: LocalDate): Promise<NutritionDay[]> {
  const rows = await getDb()
    .select({
      date: foodEntry.localDate,
      kcal: sql<string>`coalesce(sum(${foodEntry.kcal}), 0)`,
      proteinG: sql<string>`coalesce(sum(${foodEntry.proteinG}), 0)`,
    })
    .from(foodEntry)
    .where(and(eq(foodEntry.userId, userId), isNull(foodEntry.deletedAt), gte(foodEntry.localDate, from), lte(foodEntry.localDate, to)))
    .groupBy(foodEntry.localDate)
    .orderBy(asc(foodEntry.localDate));
  return rows.map((r) => ({ date: r.date, kcal: Number(r.kcal), proteinG: Number(r.proteinG) }));
}

/** Every goal version that could apply up to `to` (small table; resolved per day in the domain). */
export async function listGoalsUntil(userId: string, to: LocalDate): Promise<GoalLike[]> {
  const rows = await getDb()
    .select({ effectiveFrom: goalVersion.effectiveFrom, kcal: goalVersion.kcal, proteinG: goalVersion.proteinG, createdAt: goalVersion.createdAt })
    .from(goalVersion)
    .where(and(eq(goalVersion.userId, userId), lte(goalVersion.effectiveFrom, to)))
    .orderBy(asc(goalVersion.effectiveFrom), asc(goalVersion.createdAt));
  return rows.map((r) => ({ effectiveFrom: r.effectiveFrom, kcal: r.kcal, proteinG: Number(r.proteinG) }));
}

export async function listPlannedStatuses(userId: string, from: LocalDate, to: LocalDate): Promise<{ date: LocalDate; status: string }[]> {
  return getDb()
    .select({ date: plannedWorkout.plannedDate, status: plannedWorkout.status })
    .from(plannedWorkout)
    .where(and(eq(plannedWorkout.userId, userId), gte(plannedWorkout.plannedDate, from), lte(plannedWorkout.plannedDate, to)));
}

export async function listFinishedSessionDates(userId: string, from: LocalDate, to: LocalDate): Promise<LocalDate[]> {
  const rows = await getDb()
    .select({ date: workoutSession.localDate })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "finished"), gte(workoutSession.localDate, from), lte(workoutSession.localDate, to)));
  return rows.map((r) => r.date);
}

export async function countFinishedSessions(userId: string): Promise<number> {
  const rows = await getDb()
    .select({ n: count() })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "finished")));
  return rows[0]?.n ?? 0;
}

export interface PerformedExercise {
  exercise: LocalizedExercise;
  sessions: number;
}

/** Exercises with at least one completed working set in a finished session, most performed first. */
export async function listPerformedExercises(userId: string): Promise<PerformedExercise[]> {
  const db = getDb();
  const hasCompletedSet = exists(
    db
      .select({ one: sql`1` })
      .from(workoutSet)
      .where(and(eq(workoutSet.sessionExerciseId, sessionExercise.id), eq(workoutSet.completed, true), eq(workoutSet.setType, "working"))),
  );
  const [locale, rows] = await Promise.all([
    getLocale(),
    db
      .select({ ex: exercise, sessions: count(sessionExercise.id) })
      .from(sessionExercise)
      .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
      .innerJoin(exercise, eq(exercise.id, sessionExercise.exerciseId))
      .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "finished"), eq(sessionExercise.skipped, false), hasCompletedSet))
      .groupBy(exercise.id)
      .orderBy(desc(count(sessionExercise.id)), asc(exercise.name)),
  ]);
  return rows.map((r) => ({ exercise: localizeExercise(r.ex, locale), sessions: r.sessions }));
}

export interface StrengthPoint {
  date: LocalDate;
  sessionId: string;
  bestWeightKg: number | null;
  bestReps: number | null;
  e1Rm: number | null;
  workingSets: number;
}

/** Per finished session: best weight, best reps and the estimated 1RM; ascending by date. */
export async function listStrengthHistory(userId: string, exerciseId: string, limit = 24): Promise<StrengthPoint[]> {
  const db = getDb();
  const rows = await db
    .select({ seId: sessionExercise.id, sessionId: workoutSession.id, date: workoutSession.localDate })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "finished"), eq(sessionExercise.exerciseId, exerciseId), eq(sessionExercise.skipped, false)))
    .orderBy(desc(workoutSession.localDate), desc(workoutSession.startedAt))
    .limit(limit);
  if (rows.length === 0) return [];
  const sets = await db
    .select({ seId: workoutSet.sessionExerciseId, weightKg: workoutSet.weightKg, reps: workoutSet.reps, completed: workoutSet.completed, setType: workoutSet.setType })
    .from(workoutSet)
    .where(and(inArray(workoutSet.sessionExerciseId, rows.map((r) => r.seId)), eq(workoutSet.completed, true), eq(workoutSet.setType, "working")));
  return rows
    .map((r) => {
      const mine = sets.filter((s) => s.seId === r.seId).map((s) => ({ ...s, weightKg: s.weightKg === null ? null : Number(s.weightKg) }));
      const weights = mine.map((s) => s.weightKg).filter((w): w is number => w !== null);
      const reps = mine.map((s) => s.reps).filter((n): n is number => n !== null);
      return {
        date: r.date,
        sessionId: r.sessionId,
        bestWeightKg: weights.length ? Math.max(...weights) : null,
        bestReps: reps.length ? Math.max(...reps) : null,
        e1Rm: bestE1Rm(mine),
        workingSets: mine.length,
      };
    })
    .reverse();
}
