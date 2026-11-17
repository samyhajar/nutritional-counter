import { eq } from "drizzle-orm";

import type { Db } from "@/lib/db/client";
import { exercise, plannedWorkout, profile, scheduleRule, templateExercise, workoutTemplate } from "@/lib/db/schema";
import { addLocalDays, type LocalDate } from "@/lib/dates/local-date";

import { INTRO_WORKING_SETS, TEMPLATES, WEEKLY_RULES, type TemplateSeed } from "../seed/program";

export interface SeedUserProgramOptions {
  /** The user's local date; weekly rules apply from here unless `rulesFrom` says otherwise. */
  today: LocalDate;
  /** First date the weekly rules generate sessions for (default: today). */
  rulesFrom?: LocalDate;
  /** Concrete sessions to plan before the rules kick in (the owner's irregular first week). */
  firstWeek?: { date: LocalDate; code: TemplateSeed["code"] }[];
  /** Last day of the reduced-volume intro phase (default: today + 13 days). */
  introUntil?: LocalDate;
  /** Preferred session time for the rules. */
  time?: string;
}

export interface SeedUserProgramResult {
  templates: number;
  rules: number;
  planned: number;
}

/**
 * Gives an account its own copy of the four-day upper/lower program: templates
 * with exercises, weekly rules and the intro-volume preference. Idempotent:
 * existing templates and rules are left alone (user edits win). The shared
 * exercise library must already be seeded (scripts/seed.ts).
 *
 * No "server-only" import on purpose: the seed scripts run this from Node.
 */
export async function seedUserProgram(db: Db, userId: string, options: SeedUserProgramOptions): Promise<SeedUserProgramResult> {
  const exerciseRows = await db.select({ id: exercise.id, slug: exercise.slug }).from(exercise);
  const idBySlug = new Map(exerciseRows.map((r) => [r.slug, r.id]));
  if (idBySlug.size === 0) throw new Error("Exercise library is empty; run pnpm seed first.");

  const existingTemplates = await db
    .select({ id: workoutTemplate.id, code: workoutTemplate.code })
    .from(workoutTemplate)
    .where(eq(workoutTemplate.userId, userId));
  const templateIdByCode = new Map(existingTemplates.map((t) => [t.code, t.id]));
  let templates = 0;

  for (const [i, t] of TEMPLATES.entries()) {
    if (templateIdByCode.has(t.code)) continue;
    const [row] = await db
      .insert(workoutTemplate)
      .values({ userId, code: t.code, name: t.name, focus: t.focus, sort: i })
      .returning({ id: workoutTemplate.id });
    templateIdByCode.set(t.code, row!.id);
    const values = t.exercises.flatMap((e, sort) => {
      const exerciseId = idBySlug.get(e.slug);
      if (!exerciseId) return [];
      return [
        {
          templateId: row!.id,
          exerciseId,
          sort,
          workingSets: e.sets,
          repMin: e.repMin,
          repMax: e.repMax,
          timeMinSeconds: e.timeSeconds?.[0] ?? null,
          timeMaxSeconds: e.timeSeconds?.[1] ?? null,
          isMain: e.main ?? false,
        },
      ];
    });
    if (values.length) await db.insert(templateExercise).values(values);
    templates += 1;
  }

  let rules = 0;
  const existingRules = await db.select({ id: scheduleRule.id }).from(scheduleRule).where(eq(scheduleRule.userId, userId));
  if (existingRules.length === 0) {
    const time = options.time ?? "09:30";
    await db.insert(scheduleRule).values(
      WEEKLY_RULES.map((r) => ({
        userId,
        weekday: r.weekday,
        templateId: templateIdByCode.get(r.code)!,
        preferredTime: time,
        effectiveFrom: options.rulesFrom ?? options.today,
      })),
    );
    rules = WEEKLY_RULES.length;
  }

  let planned = 0;
  for (const w of options.firstWeek ?? []) {
    const inserted = await db
      .insert(plannedWorkout)
      .values({ userId, templateId: templateIdByCode.get(w.code)!, plannedDate: w.date, originalDate: w.date, plannedTime: options.time ?? "09:30" })
      .onConflictDoNothing()
      .returning({ id: plannedWorkout.id });
    planned += inserted.length;
  }

  // Intro volume window lives on the profile (created here if onboarding has not run yet).
  const introUntil = options.introUntil ?? addLocalDays(options.today, 13);
  const prof = await db.select({ preferences: profile.preferences }).from(profile).where(eq(profile.userId, userId)).limit(1);
  const prefs = (prof[0]?.preferences ?? {}) as Record<string, unknown>;
  if (!prefs.introVolumeUntil) {
    const preferences = { ...prefs, introVolumeUntil: introUntil, introWorkingSets: INTRO_WORKING_SETS };
    await db
      .insert(profile)
      .values({ userId, preferences })
      .onConflictDoUpdate({ target: profile.userId, set: { preferences, updatedAt: new Date() } });
  }

  return { templates, rules, planned };
}
