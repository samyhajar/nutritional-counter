/**
 * Seeds the shared exercise library, then the owner's own program (templates,
 * weekly rules, the irregular first week and the intro-volume window).
 * Idempotent: existing rows are kept (owner edits win); only missing rows are
 * inserted. Media text comes from src/features/training/seed/exercise-library.json
 * (run fetch-exercise-media first). New accounts get their program at
 * registration via seedUserProgram, not from this script.
 *
 *   pnpm seed
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const [{ getDb }, schema, program, libraryModule, { seedUserProgram }, { EXERCISE_I18N }] = await Promise.all([
    import("../src/lib/db/client"),
    import("../src/lib/db/schema"),
    import("../src/features/training/seed/program"),
    import("../src/features/training/seed/exercise-library.json"),
    import("../src/features/training/server/seed-user"),
    import("../src/features/training/seed/exercise-i18n"),
  ]);
  const library = libraryModule.default as Record<
    string,
    { sourceId: string; primaryMuscles: string[]; secondaryMuscles: string[]; instructions: string[]; images: string[]; license: string }
  >;
  const db = getDb();

  // Owner
  const ownerId = process.env.OWNER_USER_ID ?? (await db.select({ id: schema.user.id }).from(schema.user).orderBy(schema.user.createdAt).limit(1))[0]?.id;
  if (!ownerId) throw new Error("No owner user. Run pnpm owner:provision first.");

  // Exercises (upsert text/media, keep owner-tuned increment/rest/substitutions when present)
  for (const ex of program.EXERCISES) {
    const media = library[ex.slug];
    if (!media) throw new Error(`exercise-library.json has no entry for ${ex.slug}`);
    const i18n = EXERCISE_I18N[ex.slug];
    if (!i18n) throw new Error(`exercise-i18n.ts has no entry for ${ex.slug}`);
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
        i18n,
        isTimed: ex.timed ?? false,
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
          i18n,
          isTimed: ex.timed ?? false,
          sourceId: media.sourceId,
          license: media.license,
          updatedAt: new Date(),
        },
      });
  }
  const exerciseRows = await db.select({ id: schema.exercise.id }).from(schema.exercise);
  console.log(`exercises: ${exerciseRows.length}`);

  // The owner's program: templates, weekly rules from 23 Nov, the irregular first week, intro volume.
  const result = await seedUserProgram(db, ownerId, {
    today: program.PROGRAM_START,
    rulesFrom: program.REGULAR_RULES_FROM,
    firstWeek: program.FIRST_WEEK,
    introUntil: program.INTRO_VOLUME_UNTIL,
  });
  console.log(`owner program: ${result.templates} templates added, ${result.rules} rules added, ${result.planned} first-week sessions added`);
  console.log("seed complete");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
