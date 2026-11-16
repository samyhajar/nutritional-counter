/**
 * Seeds the exercise library, the four workout templates, the owner's weekly
 * schedule rules and the first irregular week. Idempotent: existing rows are
 * kept (owner edits win); only missing rows are inserted. Media text comes from
 * src/features/training/seed/exercise-library.json (run fetch-exercise-media first).
 *
 *   pnpm seed
 */
import { config as loadEnv } from "dotenv";
import { and, eq, sql } from "drizzle-orm";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const [{ getDb }, schema, program, libraryModule] = await Promise.all([
    import("../src/lib/db/client"),
    import("../src/lib/db/schema"),
    import("../src/features/training/seed/program"),
    import("../src/features/training/seed/exercise-library.json"),
  ]);
  const library = libraryModule.default as Record<
    string,
    { sourceId: string; primaryMuscles: string[]; secondaryMuscles: string[]; instructions: string[]; images: string[]; license: string }
  >;
  const db = getDb();

  // Owner
  const ownerId = process.env.OWNER_USER_ID ?? (await db.select({ id: schema.user.id }).from(schema.user).limit(1))[0]?.id;
  if (!ownerId) throw new Error("No owner user. Run pnpm owner:provision first.");

  // Exercises (upsert text/media, keep owner-tuned increment/rest/substitutions when present)
  for (const ex of program.EXERCISES) {
    const media = library[ex.slug];
    if (!media) throw new Error(`exercise-library.json has no entry for ${ex.slug}`);
    await db
      .insert(schema.exercise)
      .values({
        slug: ex.slug,
        name: ex.name,
        nameDe: ex.nameDe,
        equipment: ex.equipment,
        pattern: ex.pattern,
        primaryMuscles: media.primaryMuscles,
        secondaryMuscles: media.secondaryMuscles,
        instructions: media.instructions,
        cues: ex.cues,
        mistakes: ex.mistakes,
        substitutions: ex.substitutions,
        images: media.images,
        incrementKg: ex.incrementKg.toFixed(2),
        restSeconds: ex.restSeconds,
        note: ex.note ?? null,
        source: "free-exercise-db",
        sourceId: media.sourceId,
        license: media.license,
      })
      .onConflictDoUpdate({
        target: schema.exercise.slug,
        set: {
          name: ex.name,
          nameDe: ex.nameDe,
          primaryMuscles: media.primaryMuscles,
          secondaryMuscles: media.secondaryMuscles,
          instructions: media.instructions,
          cues: ex.cues,
          mistakes: ex.mistakes,
          images: media.images,
          sourceId: media.sourceId,
          license: media.license,
          updatedAt: new Date(),
        },
      });
  }
  const exerciseRows = await db.select({ id: schema.exercise.id, slug: schema.exercise.slug }).from(schema.exercise);
  const idBySlug = new Map(exerciseRows.map((r) => [r.slug, r.id]));
  console.log(`exercises: ${exerciseRows.length}`);

  // Templates
  const templateIdByCode = new Map<string, string>();
  for (const [i, t] of program.TEMPLATES.entries()) {
    const [row] = await db
      .insert(schema.workoutTemplate)
      .values({ code: t.code, name: t.name, focus: t.focus, sort: i })
      .onConflictDoUpdate({ target: schema.workoutTemplate.code, set: { focus: t.focus, sort: i } })
      .returning({ id: schema.workoutTemplate.id });
    templateIdByCode.set(t.code, row!.id);

    const existing = await db
      .select({ n: sql<number>`count(*)` })
      .from(schema.templateExercise)
      .where(eq(schema.templateExercise.templateId, row!.id));
    if (Number(existing[0]?.n ?? 0) > 0) {
      console.log(`template ${t.code}: exercises already present, keeping owner edits`);
      continue;
    }
    await db.insert(schema.templateExercise).values(
      t.exercises.map((e, sort) => ({
        templateId: row!.id,
        exerciseId: idBySlug.get(e.slug)!,
        sort,
        workingSets: e.sets,
        repMin: e.repMin,
        repMax: e.repMax,
        timeMinSeconds: e.timeSeconds?.[0] ?? null,
        timeMaxSeconds: e.timeSeconds?.[1] ?? null,
        isMain: e.main ?? false,
      })),
    );
    console.log(`template ${t.code}: ${t.exercises.length} exercises`);
  }

  // Weekly rules (only if the owner has none)
  const rules = await db.select({ id: schema.scheduleRule.id }).from(schema.scheduleRule).where(eq(schema.scheduleRule.userId, ownerId));
  if (rules.length === 0) {
    await db.insert(schema.scheduleRule).values(
      program.WEEKLY_RULES.map((r) => ({
        userId: ownerId,
        weekday: r.weekday,
        templateId: templateIdByCode.get(r.code)!,
        preferredTime: r.time,
        effectiveFrom: program.REGULAR_RULES_FROM,
      })),
    );
    console.log(`schedule rules: ${program.WEEKLY_RULES.length} (from ${program.REGULAR_RULES_FROM})`);
  }

  // First irregular week
  for (const w of program.FIRST_WEEK) {
    await db
      .insert(schema.plannedWorkout)
      .values({ userId: ownerId, templateId: templateIdByCode.get(w.code)!, plannedDate: w.date, originalDate: w.date, plannedTime: "09:30" })
      .onConflictDoNothing();
  }
  console.log(`first week: ${program.FIRST_WEEK.length} sessions from ${program.PROGRAM_START}`);

  // Intro volume window on the profile (kept if already set)
  const prof = await db.select({ preferences: schema.profile.preferences }).from(schema.profile).where(eq(schema.profile.userId, ownerId)).limit(1);
  const prefs = (prof[0]?.preferences ?? {}) as Record<string, unknown>;
  if (prof[0] && !prefs.introVolumeUntil) {
    await db
      .update(schema.profile)
      .set({ preferences: { ...prefs, introVolumeUntil: program.INTRO_VOLUME_UNTIL, introWorkingSets: program.INTRO_WORKING_SETS } })
      .where(and(eq(schema.profile.userId, ownerId)));
    console.log(`intro volume: ${program.INTRO_WORKING_SETS} sets until ${program.INTRO_VOLUME_UNTIL}`);
  }
  console.log("seed complete");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
