import "server-only";

import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, or } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  exercise,
  exerciseSetting,
  plannedWorkout,
  profile,
  scheduleRule,
  sessionExercise,
  templateExercise,
  workoutSession,
  workoutSet,
  workoutTemplate,
  type Exercise,
  type ExerciseSetting,
  type PlannedWorkout,
  type ScheduleRule,
  type SessionExercise,
  type TemplateExercise,
  type WorkoutSession,
  type WorkoutSet,
  type WorkoutTemplate,
} from "@/lib/db/schema";
import { addLocalDays, compareLocalDates, type LocalDate } from "@/lib/dates/local-date";
import { getLocale } from "@/lib/i18n/server";

import { recoveryOk } from "@/features/checkin/domain/recovery";
import { getCheckin, toCheckinLike } from "@/features/checkin/server/queries";

import { localizeExercise, type LocalizedExercise } from "../domain/localize";

import { expectedWorkouts, missingPlanned } from "../domain/schedule";
import { suggestNext, type PriorPerformance, type Suggestion } from "../domain/progression";

export interface TemplateWithExercises extends WorkoutTemplate {
  exercises: (TemplateExercise & { exercise: LocalizedExercise })[];
}

/** The user's own templates with their exercises (library rows merged with the user's settings). */
export async function listTemplates(userId: string): Promise<TemplateWithExercises[]> {
  const db = getDb();
  const templates = await db
    .select()
    .from(workoutTemplate)
    .where(and(eq(workoutTemplate.userId, userId), eq(workoutTemplate.isActive, true)))
    .orderBy(asc(workoutTemplate.sort));
  if (templates.length === 0) return [];
  const [rows, settings, locale] = await Promise.all([
    db
      .select({ te: templateExercise, ex: exercise })
      .from(templateExercise)
      .innerJoin(exercise, eq(exercise.id, templateExercise.exerciseId))
      .where(inArray(templateExercise.templateId, templates.map((t) => t.id)))
      .orderBy(asc(templateExercise.templateId), asc(templateExercise.sort)),
    getExerciseSettings(userId),
    getLocale(),
  ]);
  return templates.map((t) => ({
    ...t,
    exercises: rows.filter((r) => r.te.templateId === t.id).map((r) => ({ ...r.te, exercise: localizeExercise(applySetting(r.ex, settings.get(r.ex.id)), locale) })),
  }));
}

export async function getTemplateByCode(userId: string, code: string): Promise<TemplateWithExercises | null> {
  const all = await listTemplates(userId);
  return all.find((t) => t.code === code) ?? null;
}

export async function getTemplateById(userId: string, id: string): Promise<TemplateWithExercises | null> {
  const all = await listTemplates(userId);
  return all.find((t) => t.id === id) ?? null;
}

/** Weekly rules in force on `date` for the user. */
export async function listActiveRules(userId: string, date: LocalDate): Promise<ScheduleRule[]> {
  return getDb()
    .select()
    .from(scheduleRule)
    .where(and(eq(scheduleRule.userId, userId), lte(scheduleRule.effectiveFrom, date), or(isNull(scheduleRule.effectiveTo), gte(scheduleRule.effectiveTo, date))))
    .orderBy(asc(scheduleRule.weekday));
}

/** The shared library in the user's language, sorted by localized name, with the user's settings applied. */
export async function listExercises(userId?: string): Promise<LocalizedExercise[]> {
  const [rows, locale] = await Promise.all([getDb().select().from(exercise).where(eq(exercise.isArchived, false)), getLocale()]);
  const settings = userId ? await getExerciseSettings(userId) : new Map<string, ExerciseSetting>();
  return rows
    .map((r) => localizeExercise(applySetting(r, settings.get(r.id)), locale))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

export async function getExerciseBySlug(slug: string, userId?: string): Promise<LocalizedExercise | null> {
  const [rows, locale] = await Promise.all([getDb().select().from(exercise).where(eq(exercise.slug, slug)).limit(1), getLocale()]);
  const ex = rows[0];
  if (!ex) return null;
  const settings = userId ? await getExerciseSettings(userId) : new Map<string, ExerciseSetting>();
  return localizeExercise(applySetting(ex, settings.get(ex.id)), locale);
}

/** The user's per-exercise overrides, keyed by exercise id. */
export async function getExerciseSettings(userId: string): Promise<Map<string, ExerciseSetting>> {
  const rows = await getDb().select().from(exerciseSetting).where(eq(exerciseSetting.userId, userId));
  return new Map(rows.map((r) => [r.exerciseId, r]));
}

/** Library defaults overlaid with one user's settings. Shape stays `Exercise` so screens need no second type. */
export function applySetting(ex: Exercise, setting: ExerciseSetting | undefined): Exercise {
  if (!setting) return ex;
  return {
    ...ex,
    incrementKg: setting.incrementKg ?? ex.incrementKg,
    restSeconds: setting.restSeconds ?? ex.restSeconds,
    note: setting.note ?? ex.note,
  };
}

export interface PlannedWithTemplate extends PlannedWorkout {
  template: WorkoutTemplate;
  session: Pick<WorkoutSession, "id" | "status"> | null;
}

/** Creates any planned rows the weekly rules call for in [from, from+days) and returns the range. */
export async function ensurePlanned(userId: string, from: LocalDate, days: number): Promise<void> {
  const db = getDb();
  const to = addLocalDays(from, days - 1);
  const rules = await db.select().from(scheduleRule).where(eq(scheduleRule.userId, userId));
  const expected = expectedWorkouts(
    rules.map((r) => ({ weekday: r.weekday, templateId: r.templateId, preferredTime: r.preferredTime, effectiveFrom: r.effectiveFrom, effectiveTo: r.effectiveTo })),
    from,
    days,
  );
  if (expected.length === 0) return;
  const existing = await db
    .select({ templateId: plannedWorkout.templateId, originalDate: plannedWorkout.originalDate, plannedDate: plannedWorkout.plannedDate, status: plannedWorkout.status })
    .from(plannedWorkout)
    .where(and(eq(plannedWorkout.userId, userId), gte(plannedWorkout.originalDate, from), lte(plannedWorkout.originalDate, to)));
  const missing = missingPlanned(expected, existing);
  if (missing.length === 0) return;
  await db
    .insert(plannedWorkout)
    .values(missing.map((m) => ({ userId, templateId: m.templateId, plannedDate: m.date, originalDate: m.date, plannedTime: m.time })))
    .onConflictDoNothing();
}

export async function getPlannedRange(userId: string, from: LocalDate, to: LocalDate): Promise<PlannedWithTemplate[]> {
  const db = getDb();
  // One round trip: the non-abandoned session (if any) is joined in directly.
  const rows = await db
    .select({ p: plannedWorkout, t: workoutTemplate, sessionId: workoutSession.id, sessionStatus: workoutSession.status })
    .from(plannedWorkout)
    .innerJoin(workoutTemplate, eq(workoutTemplate.id, plannedWorkout.templateId))
    .leftJoin(workoutSession, and(eq(workoutSession.plannedWorkoutId, plannedWorkout.id), eq(workoutSession.userId, userId), ne(workoutSession.status, "abandoned")))
    .where(and(eq(plannedWorkout.userId, userId), gte(plannedWorkout.plannedDate, from), lte(plannedWorkout.plannedDate, to)))
    .orderBy(asc(plannedWorkout.plannedDate), asc(plannedWorkout.plannedTime));
  const out: PlannedWithTemplate[] = [];
  for (const r of rows) {
    if (out.some((x) => x.id === r.p.id)) continue; // a planned row with more than one session keeps the first
    out.push({ ...r.p, template: r.t, session: r.sessionId && r.sessionStatus ? { id: r.sessionId, status: r.sessionStatus } : null });
  }
  return out;
}

export async function getPlannedById(userId: string, id: string): Promise<PlannedWithTemplate | null> {
  const rows = await getDb()
    .select({ p: plannedWorkout, t: workoutTemplate })
    .from(plannedWorkout)
    .innerJoin(workoutTemplate, eq(workoutTemplate.id, plannedWorkout.templateId))
    .where(and(eq(plannedWorkout.userId, userId), eq(plannedWorkout.id, id)))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  const s = await getDb()
    .select({ id: workoutSession.id, status: workoutSession.status })
    .from(workoutSession)
    .where(and(eq(workoutSession.plannedWorkoutId, id), ne(workoutSession.status, "abandoned")))
    .limit(1);
  return { ...r.p, template: r.t, session: s[0] ?? null };
}

export async function getActiveSession(userId: string): Promise<WorkoutSession | null> {
  const rows = await getDb()
    .select()
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "active")))
    .orderBy(desc(workoutSession.startedAt))
    .limit(1);
  return rows[0] ?? null;
}

export interface SessionExerciseDetail extends SessionExercise {
  exercise: LocalizedExercise;
  substitutedFor: LocalizedExercise | null;
  sets: WorkoutSet[];
  last: PriorPerformance | null;
  suggestion: Suggestion;
}

export interface SessionDetail extends WorkoutSession {
  exercises: SessionExerciseDetail[];
  introPhase: boolean;
}

export async function getSessionDetail(userId: string, sessionId: string): Promise<SessionDetail | null> {
  const db = getDb();
  const sessions = await db
    .select()
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.id, sessionId)))
    .limit(1);
  const session = sessions[0];
  if (!session) return null;

  const [introPhase, settings, locale, checkin, rows] = await Promise.all([
    isIntroPhase(userId, session.localDate),
    getExerciseSettings(userId),
    getLocale(),
    getCheckin(userId, session.localDate),
    db
      .select({ se: sessionExercise, ex: exercise })
      .from(sessionExercise)
      .innerJoin(exercise, eq(exercise.id, sessionExercise.exerciseId))
      .where(eq(sessionExercise.sessionId, sessionId))
      .orderBy(asc(sessionExercise.sort)),
  ]);
  const subIds = rows.map((r) => r.se.substitutedForId).filter((id): id is string => Boolean(id));
  const [sets, subs] = await Promise.all([
    rows.length
      ? db
          .select()
          .from(workoutSet)
          .where(inArray(workoutSet.sessionExerciseId, rows.map((r) => r.se.id)))
          .orderBy(asc(workoutSet.setIndex))
      : [],
    subIds.length ? db.select().from(exercise).where(inArray(exercise.id, subIds)) : [],
  ]);

  const lastByExercise = await getLastPerformances(
    userId,
    rows.map((r) => r.se.exerciseId),
    session.id,
  );
  const exercises: SessionExerciseDetail[] = [];
  for (const r of rows) {
    const ex = localizeExercise(applySetting(r.ex, settings.get(r.ex.id)), locale);
    const last = lastByExercise.get(r.se.exerciseId) ?? null;
    const timed = r.se.timeMaxSeconds !== null && r.se.timeMaxSeconds > 0;
    const suggestion = suggestNext({
      mode: timed ? "time" : "reps",
      targetMin: timed ? (r.se.timeMinSeconds ?? 0) : r.se.repMin,
      targetMax: timed ? (r.se.timeMaxSeconds ?? 0) : r.se.repMax,
      incrementKg: Number(ex.incrementKg),
      prior: last,
      introPhase,
      recoveryOk: recoveryOk(checkin ? toCheckinLike(checkin) : null),
    });
    exercises.push({
      ...r.se,
      exercise: ex,
      substitutedFor: (() => {
        const sub = subs.find((s) => s.id === r.se.substitutedForId);
        return sub ? localizeExercise(sub, locale) : null;
      })(),
      sets: sets.filter((s) => s.sessionExerciseId === r.se.id),
      last,
      suggestion,
    });
  }
  return { ...session, exercises, introPhase };
}

/**
 * Last finished performance for many exercises in two round trips (one
 * DISTINCT ON lookup plus one sets fetch) instead of two per exercise.
 */
export async function getLastPerformances(userId: string, exerciseIds: string[], excludeSessionId?: string): Promise<Map<string, PriorPerformance>> {
  const result = new Map<string, PriorPerformance>();
  const ids = Array.from(new Set(exerciseIds));
  if (ids.length === 0) return result;
  const db = getDb();
  const latest = await db
    .selectDistinctOn([sessionExercise.exerciseId], { se: sessionExercise, s: workoutSession })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(
      and(
        eq(workoutSession.userId, userId),
        eq(workoutSession.status, "finished"),
        inArray(sessionExercise.exerciseId, ids),
        eq(sessionExercise.skipped, false),
        excludeSessionId ? ne(workoutSession.id, excludeSessionId) : undefined,
      ),
    )
    .orderBy(asc(sessionExercise.exerciseId), desc(workoutSession.localDate), desc(workoutSession.startedAt));
  if (latest.length === 0) return result;
  const sets = await db
    .select()
    .from(workoutSet)
    .where(inArray(workoutSet.sessionExerciseId, latest.map((r) => r.se.id)))
    .orderBy(asc(workoutSet.setIndex));
  for (const r of latest) {
    result.set(r.se.exerciseId, {
      date: r.s.localDate,
      painFlag: r.se.painFlag,
      sets: sets.filter((x) => x.sessionExerciseId === r.se.id).map(toPriorSet),
    });
  }
  return result;
}

function toPriorSet(s: WorkoutSet): PriorPerformance["sets"][number] {
  return {
    setType: s.setType,
    completed: s.completed,
    weightKg: s.weightKg === null ? null : Number(s.weightKg),
    reps: s.reps,
    durationSeconds: s.durationSeconds,
    rir: s.rir === null ? null : Number(s.rir),
  };
}

/** Working sets from the most recent finished session (before `excludeSessionId`) that included the exercise. */
export async function getLastPerformance(userId: string, exerciseId: string, excludeSessionId?: string): Promise<PriorPerformance | null> {
  const db = getDb();
  const rows = await db
    .select({ se: sessionExercise, s: workoutSession })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(
      and(
        eq(workoutSession.userId, userId),
        eq(workoutSession.status, "finished"),
        eq(sessionExercise.exerciseId, exerciseId),
        eq(sessionExercise.skipped, false),
        excludeSessionId ? ne(workoutSession.id, excludeSessionId) : undefined,
      ),
    )
    .orderBy(desc(workoutSession.localDate), desc(workoutSession.startedAt))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  const sets = await db.select().from(workoutSet).where(eq(workoutSet.sessionExerciseId, r.se.id)).orderBy(asc(workoutSet.setIndex));
  return {
    date: r.s.localDate,
    painFlag: r.se.painFlag,
    sets: sets.map((s) => ({
      setType: s.setType,
      completed: s.completed,
      weightKg: s.weightKg === null ? null : Number(s.weightKg),
      reps: s.reps,
      durationSeconds: s.durationSeconds,
      rir: s.rir === null ? null : Number(s.rir),
    })),
  };
}

export async function listSessions(userId: string, limit = 30): Promise<WorkoutSession[]> {
  return getDb()
    .select()
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), ne(workoutSession.status, "abandoned")))
    .orderBy(desc(workoutSession.localDate), desc(workoutSession.startedAt))
    .limit(limit);
}

export interface ExerciseHistoryPoint {
  date: LocalDate;
  sessionId: string;
  bestWeightKg: number | null;
  bestReps: number | null;
  workingSets: number;
  volumeKg: number;
}

export async function getExerciseHistory(userId: string, exerciseId: string, limit = 20): Promise<ExerciseHistoryPoint[]> {
  const db = getDb();
  const rows = await db
    .select({ se: sessionExercise, s: workoutSession })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(and(eq(workoutSession.userId, userId), eq(workoutSession.status, "finished"), eq(sessionExercise.exerciseId, exerciseId)))
    .orderBy(desc(workoutSession.localDate))
    .limit(limit);
  if (rows.length === 0) return [];
  const sets = await db
    .select()
    .from(workoutSet)
    .where(and(inArray(workoutSet.sessionExerciseId, rows.map((r) => r.se.id)), eq(workoutSet.setType, "working"), eq(workoutSet.completed, true)));
  return rows.map((r) => {
    const mine = sets.filter((s) => s.sessionExerciseId === r.se.id);
    const weights = mine.map((s) => (s.weightKg === null ? null : Number(s.weightKg))).filter((w): w is number => w !== null);
    const reps = mine.map((s) => s.reps).filter((n): n is number => n !== null);
    return {
      date: r.s.localDate,
      sessionId: r.s.id,
      bestWeightKg: weights.length ? Math.max(...weights) : null,
      bestReps: reps.length ? Math.max(...reps) : null,
      workingSets: mine.length,
      volumeKg: mine.reduce((sum, s) => sum + (s.weightKg === null || s.reps === null ? 0 : Number(s.weightKg) * s.reps), 0),
    };
  });
}

export async function isIntroPhase(userId: string, date: LocalDate): Promise<boolean> {
  const rows = await getDb().select({ preferences: profile.preferences }).from(profile).where(eq(profile.userId, userId)).limit(1);
  const prefs = (rows[0]?.preferences ?? {}) as { introVolumeUntil?: string };
  return Boolean(prefs.introVolumeUntil && compareLocalDates(date, prefs.introVolumeUntil) <= 0);
}

export async function getIntroWorkingSets(userId: string): Promise<number> {
  const rows = await getDb().select({ preferences: profile.preferences }).from(profile).where(eq(profile.userId, userId)).limit(1);
  const prefs = (rows[0]?.preferences ?? {}) as { introWorkingSets?: number };
  return prefs.introWorkingSets ?? 2;
}
