"use server";

import { and, asc, eq, gte, isNull, lte, notExists, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { requireUser } from "@/lib/auth/server";
import { addLocalDays, isLocalDate, todayLocal } from "@/lib/dates/local-date";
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
} from "@/lib/db/schema";

import { parseScheduleForm } from "../domain/schedule";
import { getExerciseSettings, getIntroWorkingSets, isIntroPhase } from "./queries";

async function ownerTimezone(userId: string): Promise<string> {
  const rows = await getDb().select({ tz: profile.timezone }).from(profile).where(eq(profile.userId, userId)).limit(1);
  return rows[0]?.tz ?? "Europe/Vienna";
}

function revalidateTraining() {
  revalidatePath("/train");
  revalidatePath("/today");
}

// ---------------------------------------------------------------------------
// Starting and finishing sessions
// ---------------------------------------------------------------------------

const startSchema = z.object({
  plannedWorkoutId: z.string().uuid().optional(),
  templateCode: z.string().min(1).optional(),
  /** For backfilling a past session. Defaults to today. */
  date: z.string().refine(isLocalDate).optional(),
  variant: z.enum(["full", "short"]).default("full"),
});

export async function startWorkoutAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const input = startSchema.parse(Object.fromEntries(formData));
  const db = getDb();

  // Resume an active session instead of starting a second one.
  const active = await db
    .select({ id: workoutSession.id })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, session.userId), eq(workoutSession.status, "active")))
    .limit(1);
  if (active[0] && !input.date) redirect(`/train/session/${active[0].id}`);

  let templateId: string | null = null;
  let plannedId: string | null = null;
  let variant = input.variant;
  if (input.plannedWorkoutId) {
    const planned = await db
      .select()
      .from(plannedWorkout)
      .where(and(eq(plannedWorkout.id, input.plannedWorkoutId), eq(plannedWorkout.userId, session.userId)))
      .limit(1);
    if (!planned[0]) throw new Error("Planned workout not found");
    templateId = planned[0].templateId;
    plannedId = planned[0].id;
    variant = planned[0].variant;
  } else if (input.templateCode) {
    const t = await db
      .select({ id: workoutTemplate.id })
      .from(workoutTemplate)
      .where(and(eq(workoutTemplate.userId, session.userId), eq(workoutTemplate.code, input.templateCode)))
      .limit(1);
    templateId = t[0]?.id ?? null;
  }
  if (!templateId) throw new Error("No template selected");

  const template = (await db.select().from(workoutTemplate).where(and(eq(workoutTemplate.id, templateId), eq(workoutTemplate.userId, session.userId))).limit(1))[0];
  if (!template) throw new Error("Template not found");
  const settings = await getExerciseSettings(session.userId);
  const items = await db
    .select({ te: templateExercise, ex: exercise })
    .from(templateExercise)
    .innerJoin(exercise, eq(exercise.id, templateExercise.exerciseId))
    .where(eq(templateExercise.templateId, templateId))
    .orderBy(asc(templateExercise.sort));

  const localDate = input.date ?? todayLocal(await ownerTimezone(session.userId));
  const intro = await isIntroPhase(session.userId, localDate);
  const introSets = await getIntroWorkingSets(session.userId);
  const selected = variant === "short" ? items.filter((i) => i.te.isMain) : items;

  const [created] = await db
    .insert(workoutSession)
    .values({
      userId: session.userId,
      plannedWorkoutId: plannedId,
      templateId,
      templateName: template.name,
      templateVersion: template.version,
      localDate,
      variant,
      status: input.date ? "finished" : "active",
      endedAt: input.date ? new Date() : null,
    })
    .returning({ id: workoutSession.id });

  if (selected.length) {
    await db.insert(sessionExercise).values(
      selected.map((i, sort) => ({
        sessionId: created!.id,
        exerciseId: i.te.exerciseId,
        sort,
        targetSets: intro ? Math.min(i.te.workingSets, introSets) : i.te.workingSets,
        repMin: i.te.repMin,
        repMax: i.te.repMax,
        timeMinSeconds: i.te.timeMinSeconds,
        timeMaxSeconds: i.te.timeMaxSeconds,
        restSeconds: i.te.restSeconds ?? settings.get(i.ex.id)?.restSeconds ?? i.ex.restSeconds,
      })),
    );
  }
  revalidateTraining();
  redirect(`/train/session/${created!.id}`);
}

export async function finishWorkoutAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const sessionId = z.string().uuid().parse(formData.get("sessionId"));
  const notes = z.string().max(1000).optional().parse(formData.get("notes") ?? undefined);
  const db = getDb();
  const rows = await db
    .update(workoutSession)
    .set({ status: "finished", endedAt: new Date(), notes: notes || null, updatedAt: new Date() })
    .where(and(eq(workoutSession.id, sessionId), eq(workoutSession.userId, session.userId)))
    .returning({ plannedWorkoutId: workoutSession.plannedWorkoutId });
  const plannedId = rows[0]?.plannedWorkoutId;
  if (plannedId) {
    await db.update(plannedWorkout).set({ status: "completed", updatedAt: new Date() }).where(eq(plannedWorkout.id, plannedId));
  }
  revalidateTraining();
  redirect(`/train/session/${sessionId}`);
}

export async function abandonWorkoutAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const sessionId = z.string().uuid().parse(formData.get("sessionId"));
  await getDb()
    .update(workoutSession)
    .set({ status: "abandoned", endedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(workoutSession.id, sessionId), eq(workoutSession.userId, session.userId)));
  revalidateTraining();
  redirect("/train");
}

// ---------------------------------------------------------------------------
// Sets (idempotent by client id + set index)
// ---------------------------------------------------------------------------

const setSchema = z.object({
  sessionExerciseId: z.string().uuid(),
  setIndex: z.number().int().min(1).max(20),
  setType: z.enum(["warmup", "working"]).default("working"),
  weightKg: z.number().min(0).max(500).nullable(),
  reps: z.number().int().min(0).max(100).nullable(),
  durationSeconds: z.number().int().min(0).max(3600).nullable(),
  rir: z.number().min(0).max(10).nullable(),
  completed: z.boolean(),
  clientId: z.string().min(8).max(64),
});

export type SetInput = z.infer<typeof setSchema>;

export interface SetResult {
  ok: boolean;
  setId?: string;
  completedAt?: string | null;
  error?: string;
}

export async function saveSetAction(raw: SetInput): Promise<SetResult> {
  const session = await requireUser();
  const parsed = setSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid set" };
  const input = parsed.data;
  const db = getDb();

  // Ownership: the session exercise must belong to one of the owner's sessions.
  const owner = await db
    .select({ id: sessionExercise.id })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(and(eq(sessionExercise.id, input.sessionExerciseId), eq(workoutSession.userId, session.userId)))
    .limit(1);
  if (!owner[0]) return { ok: false, error: "Not your session" };

  const completedAt = input.completed ? new Date() : null;
  const values = {
    sessionExerciseId: input.sessionExerciseId,
    setIndex: input.setIndex,
    setType: input.setType,
    weightKg: input.weightKg === null ? null : input.weightKg.toFixed(2),
    reps: input.reps,
    durationSeconds: input.durationSeconds,
    rir: input.rir === null ? null : input.rir.toFixed(1),
    completed: input.completed,
    completedAt,
    clientId: input.clientId,
  };
  const rows = await db
    .insert(workoutSet)
    .values(values)
    .onConflictDoUpdate({
      target: [workoutSet.sessionExerciseId, workoutSet.setIndex],
      set: {
        setType: values.setType,
        weightKg: values.weightKg,
        reps: values.reps,
        durationSeconds: values.durationSeconds,
        rir: values.rir,
        completed: values.completed,
        // Keep the first completion time when a completed set is merely edited.
        completedAt: sql`CASE WHEN ${workoutSet.completed} AND ${values.completed} THEN ${workoutSet.completedAt} ELSE ${completedAt} END`,
        updatedAt: new Date(),
      },
    })
    .returning({ id: workoutSet.id, completedAt: workoutSet.completedAt });
  return { ok: true, setId: rows[0]?.id, completedAt: rows[0]?.completedAt?.toISOString() ?? null };
}

export async function deleteSetAction(input: { sessionExerciseId: string; setIndex: number }): Promise<SetResult> {
  const session = await requireUser();
  const db = getDb();
  const owner = await db
    .select({ id: sessionExercise.id })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(and(eq(sessionExercise.id, input.sessionExerciseId), eq(workoutSession.userId, session.userId)))
    .limit(1);
  if (!owner[0]) return { ok: false, error: "Not your session" };
  await db.delete(workoutSet).where(and(eq(workoutSet.sessionExerciseId, input.sessionExerciseId), eq(workoutSet.setIndex, input.setIndex)));
  return { ok: true };
}

const exerciseUpdateSchema = z.object({
  sessionExerciseId: z.string().uuid(),
  skipped: z.boolean().optional(),
  painFlag: z.boolean().optional(),
  notes: z.string().max(500).nullable().optional(),
  substituteExerciseId: z.string().uuid().nullable().optional(),
});

export async function updateSessionExerciseAction(raw: z.infer<typeof exerciseUpdateSchema>): Promise<SetResult> {
  const session = await requireUser();
  const parsed = exerciseUpdateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  const input = parsed.data;
  const db = getDb();
  const current = await db
    .select({ se: sessionExercise })
    .from(sessionExercise)
    .innerJoin(workoutSession, eq(workoutSession.id, sessionExercise.sessionId))
    .where(and(eq(sessionExercise.id, input.sessionExerciseId), eq(workoutSession.userId, session.userId)))
    .limit(1);
  if (!current[0]) return { ok: false, error: "Not your session" };

  const patch: Partial<typeof sessionExercise.$inferInsert> = {};
  if (input.skipped !== undefined) patch.skipped = input.skipped;
  if (input.painFlag !== undefined) patch.painFlag = input.painFlag;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.substituteExerciseId !== undefined) {
    if (input.substituteExerciseId) {
      const original = current[0].se.substitutedForId ?? current[0].se.exerciseId;
      patch.exerciseId = input.substituteExerciseId;
      patch.substitutedForId = input.substituteExerciseId === original ? null : original;
    }
  }
  await db.update(sessionExercise).set(patch).where(eq(sessionExercise.id, input.sessionExerciseId));
  revalidatePath(`/train/session/${current[0].se.sessionId}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Planning: move, skip, variant
// ---------------------------------------------------------------------------

const planSchema = z.object({
  plannedWorkoutId: z.string().uuid(),
  action: z.enum(["move", "skip", "unskip", "variant"]),
  date: z.string().refine(isLocalDate).optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  reason: z.string().max(200).optional(),
  variant: z.enum(["full", "short"]).optional(),
});

export async function updatePlannedWorkoutAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const input = planSchema.parse(Object.fromEntries(formData));
  const db = getDb();
  const rows = await db
    .select()
    .from(plannedWorkout)
    .where(and(eq(plannedWorkout.id, input.plannedWorkoutId), eq(plannedWorkout.userId, session.userId)))
    .limit(1);
  const planned = rows[0];
  if (!planned) throw new Error("Planned workout not found");

  if (input.action === "move" && input.date) {
    const backToOrigin = input.date === planned.originalDate;
    await db
      .update(plannedWorkout)
      .set({
        plannedDate: input.date,
        plannedTime: input.time ? input.time : planned.plannedTime,
        status: planned.status === "completed" ? "completed" : backToOrigin ? "planned" : "moved",
        moveReason: input.reason || null,
        updatedAt: new Date(),
      })
      .where(eq(plannedWorkout.id, planned.id));
  } else if (input.action === "skip") {
    await db.update(plannedWorkout).set({ status: "skipped", moveReason: input.reason || null, updatedAt: new Date() }).where(eq(plannedWorkout.id, planned.id));
  } else if (input.action === "unskip") {
    await db.update(plannedWorkout).set({ status: planned.plannedDate === planned.originalDate ? "planned" : "moved", updatedAt: new Date() }).where(eq(plannedWorkout.id, planned.id));
  } else if (input.action === "variant" && input.variant) {
    await db.update(plannedWorkout).set({ variant: input.variant, updatedAt: new Date() }).where(eq(plannedWorkout.id, planned.id));
  }
  revalidateTraining();
  redirect("/train");
}

// ---------------------------------------------------------------------------
// Template and exercise editing
// ---------------------------------------------------------------------------

const templateExerciseSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["update", "up", "down", "replace", "remove"]),
  workingSets: z.coerce.number().int().min(1).max(10).optional(),
  repMin: z.coerce.number().int().min(0).max(100).optional(),
  repMax: z.coerce.number().int().min(0).max(100).optional(),
  restSeconds: z.coerce.number().int().min(0).max(600).optional(),
  exerciseId: z.string().uuid().optional(),
});

export async function updateTemplateExerciseAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const input = templateExerciseSchema.parse(Object.fromEntries(formData));
  const db = getDb();
  const rows = await db
    .select({ te: templateExercise })
    .from(templateExercise)
    .innerJoin(workoutTemplate, eq(workoutTemplate.id, templateExercise.templateId))
    .where(and(eq(templateExercise.id, input.id), eq(workoutTemplate.userId, session.userId)))
    .limit(1);
  const row = rows[0]?.te;
  if (!row) throw new Error("Template exercise not found");

  if (input.action === "update") {
    const repMin = input.repMin ?? row.repMin;
    const repMax = input.repMax ?? row.repMax;
    await db
      .update(templateExercise)
      .set({ workingSets: input.workingSets ?? row.workingSets, repMin: Math.min(repMin, repMax), repMax, restSeconds: input.restSeconds ?? row.restSeconds })
      .where(eq(templateExercise.id, row.id));
  } else if (input.action === "replace" && input.exerciseId) {
    await db.update(templateExercise).set({ exerciseId: input.exerciseId }).where(eq(templateExercise.id, row.id));
  } else if (input.action === "remove") {
    await db.delete(templateExercise).where(eq(templateExercise.id, row.id));
  } else if (input.action === "up" || input.action === "down") {
    const siblings = await db.select().from(templateExercise).where(eq(templateExercise.templateId, row.templateId)).orderBy(asc(templateExercise.sort));
    const index = siblings.findIndex((s) => s.id === row.id);
    const swapWith = siblings[input.action === "up" ? index - 1 : index + 1];
    if (swapWith) {
      await db.batch([
        db.update(templateExercise).set({ sort: swapWith.sort }).where(eq(templateExercise.id, row.id)),
        db.update(templateExercise).set({ sort: row.sort }).where(eq(templateExercise.id, swapWith.id)),
      ]);
    }
  }
  await db.update(workoutTemplate).set({ version: sql`${workoutTemplate.version} + 1`, updatedAt: new Date() }).where(eq(workoutTemplate.id, row.templateId));
  const code = (await db.select({ code: workoutTemplate.code }).from(workoutTemplate).where(eq(workoutTemplate.id, row.templateId)).limit(1))[0]?.code;
  revalidateTraining();
  redirect(code ? `/train/plan/${code}` : "/train");
}

const addTemplateExerciseSchema = z.object({ templateId: z.string().uuid(), exerciseId: z.string().uuid(), back: z.string().optional() });

export async function addTemplateExerciseAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const input = addTemplateExerciseSchema.parse(Object.fromEntries(formData));
  const db = getDb();
  const owned = await db
    .select({ id: workoutTemplate.id })
    .from(workoutTemplate)
    .where(and(eq(workoutTemplate.id, input.templateId), eq(workoutTemplate.userId, session.userId)))
    .limit(1);
  if (!owned[0]) throw new Error("Template not found");
  const [ex] = await db.select({ isTimed: exercise.isTimed }).from(exercise).where(eq(exercise.id, input.exerciseId)).limit(1);
  if (!ex) throw new Error("Exercise not found");
  const siblings = await db.select({ sort: templateExercise.sort }).from(templateExercise).where(eq(templateExercise.templateId, input.templateId));
  const sort = siblings.length ? Math.max(...siblings.map((s) => s.sort)) + 1 : 0;
  await db.insert(templateExercise).values(
    ex.isTimed
      ? { templateId: input.templateId, exerciseId: input.exerciseId, sort, workingSets: 3, repMin: 0, repMax: 0, timeMinSeconds: 30, timeMaxSeconds: 45 }
      : { templateId: input.templateId, exerciseId: input.exerciseId, sort, workingSets: 2, repMin: 10, repMax: 12 },
  );
  await db.update(workoutTemplate).set({ version: sql`${workoutTemplate.version} + 1`, updatedAt: new Date() }).where(eq(workoutTemplate.id, input.templateId));
  const code = (await db.select({ code: workoutTemplate.code }).from(workoutTemplate).where(eq(workoutTemplate.id, input.templateId)).limit(1))[0]?.code;
  revalidateTraining();
  revalidatePath("/train/library");
  if (input.back && input.back.startsWith("/train/library")) redirect(input.back as "/train/library");
  redirect(code ? `/train/plan/${code}` : "/train");
}

const exerciseSettingsSchema = z.object({
  id: z.string().uuid(),
  incrementKg: z.coerce.number().min(0).max(50),
  restSeconds: z.coerce.number().int().min(0).max(600),
  note: z.string().max(300).optional().or(z.literal("")),
});

/** Per-user override of the library defaults; the shared exercise row is never modified. */
export async function updateExerciseSettingsAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const input = exerciseSettingsSchema.parse(Object.fromEntries(formData));
  const db = getDb();
  const rows = await db.select({ slug: exercise.slug }).from(exercise).where(eq(exercise.id, input.id)).limit(1);
  if (!rows[0]) throw new Error("Exercise not found");
  const values = { incrementKg: input.incrementKg.toFixed(2), restSeconds: input.restSeconds, note: input.note || null, updatedAt: new Date() };
  await db
    .insert(exerciseSetting)
    .values({ userId: session.userId, exerciseId: input.id, ...values })
    .onConflictDoUpdate({ target: [exerciseSetting.userId, exerciseSetting.exerciseId], set: values });
  revalidateTraining();
  redirect(`/train/exercise/${rows[0].slug}`);
}

// ---------------------------------------------------------------------------
// Weekly schedule (which template on which weekday)
// ---------------------------------------------------------------------------

/**
 * Replaces the weekly rules from today on. Earlier rules are closed (not
 * deleted) so past weeks keep their history; untouched future sessions that
 * the old rules created are removed and re-materialized from the new rules.
 */
export async function saveScheduleAction(formData: FormData): Promise<void> {
  const session = await requireUser();
  const db = getDb();
  const owned = await db.select({ id: workoutTemplate.id }).from(workoutTemplate).where(eq(workoutTemplate.userId, session.userId));
  const parsed = parseScheduleForm(Object.fromEntries(formData), new Set(owned.map((t) => t.id)));
  if (!parsed.ok) throw new Error(parsed.error);

  const today = todayLocal(await ownerTimezone(session.userId));
  const yesterday = addLocalDays(today, -1);

  await db.batch([
    // Rules that started before today end yesterday; rules starting today or later are replaced outright.
    db
      .update(scheduleRule)
      .set({ effectiveTo: yesterday })
      .where(and(eq(scheduleRule.userId, session.userId), lte(scheduleRule.effectiveFrom, yesterday), or(isNull(scheduleRule.effectiveTo), gte(scheduleRule.effectiveTo, today)))),
    db.delete(scheduleRule).where(and(eq(scheduleRule.userId, session.userId), gte(scheduleRule.effectiveFrom, today))),
    // Untouched future sessions (never started, never moved) are regenerated from the new rules.
    db.delete(plannedWorkout).where(
      and(
        eq(plannedWorkout.userId, session.userId),
        eq(plannedWorkout.status, "planned"),
        gte(plannedWorkout.originalDate, today),
        notExists(db.select({ id: workoutSession.id }).from(workoutSession).where(eq(workoutSession.plannedWorkoutId, plannedWorkout.id))),
      ),
    ),
  ]);
  if (parsed.rules.length) {
    await db.insert(scheduleRule).values(
      parsed.rules.map((r) => ({ userId: session.userId, weekday: r.weekday, templateId: r.templateId, preferredTime: parsed.time, effectiveFrom: today })),
    );
  }
  revalidateTraining();
  revalidatePath("/settings");
  redirect("/train");
}
