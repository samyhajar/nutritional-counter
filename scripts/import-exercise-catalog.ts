/**
 * Imports the whole free-exercise-db catalog (about 870 exercises, public
 * domain) into the shared `exercise` table, next to the 65 curated program
 * exercises. Idempotent: an exercise already present (same source id or slug)
 * is skipped. Images stay on the source's CDN (two frames each); cues,
 * mistakes and translations are empty, so the app shows the English name and
 * the source instructions for these.
 *
 *   pnpm exercises:import
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv();

const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main";
const LICENSE = "Unlicense (public domain) — free-exercise-db";

interface SourceExercise {
  id: string;
  name: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  images: string[];
  equipment: string | null;
  category: string;
}

async function main() {
  const [{ getDb }, schema, catalog] = await Promise.all([import("../src/lib/db/client"), import("../src/lib/db/schema"), import("../src/features/training/domain/catalog")]);
  const db = getDb();
  const res = await fetch(`${BASE}/dist/exercises.json`);
  if (!res.ok) throw new Error(`exercises.json: HTTP ${res.status}`);
  const all = (await res.json()) as SourceExercise[];

  const existing = await db.select({ slug: schema.exercise.slug, sourceId: schema.exercise.sourceId }).from(schema.exercise);
  const slugs = new Set(existing.map((e) => e.slug));
  const sourceIds = new Set(existing.map((e) => e.sourceId).filter(Boolean));

  const rows: (typeof schema.exercise.$inferInsert)[] = [];
  let skipped = 0;
  for (const src of all) {
    if (!src.images?.length || sourceIds.has(src.id)) {
      skipped += 1;
      continue;
    }
    let slug = catalog.slugFromSourceId(src.id);
    if (!slug) continue;
    if (slugs.has(slug)) slug = `${slug}-2`;
    if (slugs.has(slug)) {
      skipped += 1;
      continue;
    }
    slugs.add(slug);
    const equipment = catalog.mapEquipment(src.equipment);
    rows.push({
      slug,
      name: src.name,
      nameDe: null,
      equipment,
      pattern: src.category,
      primaryMuscles: src.primaryMuscles,
      secondaryMuscles: src.secondaryMuscles,
      instructions: src.instructions,
      cues: [],
      mistakes: [],
      substitutions: [],
      images: src.images.slice(0, 2).map((rel) => `${BASE}/exercises/${rel}`),
      i18n: {},
      isTimed: src.category === "stretching",
      incrementKg: catalog.incrementFor(equipment).toFixed(2),
      restSeconds: catalog.restFor(src.category),
      source: "free-exercise-db",
      sourceId: src.id,
      license: LICENSE,
    });
  }

  let inserted = 0;
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const result = await db.insert(schema.exercise).values(chunk).onConflictDoNothing({ target: schema.exercise.slug }).returning({ id: schema.exercise.id });
    inserted += result.length;
    console.log(`${Math.min(i + 50, rows.length)}/${rows.length}`);
  }
  console.log(`source ${all.length}, skipped ${skipped} (already present or without images), inserted ${inserted}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
