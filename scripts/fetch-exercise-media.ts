/**
 * Pulls instructions, muscles and the two demonstration frames for every
 * exercise in the program from free-exercise-db (public domain, The Unlicense)
 * and writes them into the repo:
 *   src/features/training/seed/exercise-library.json
 *   public/exercise-media/<slug>/0.jpg, 1.jpg
 *
 *   pnpm tsx scripts/fetch-exercise-media.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { EXERCISES } from "../src/features/training/seed/program";

const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main";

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
  const res = await fetch(`${BASE}/dist/exercises.json`);
  if (!res.ok) throw new Error(`exercises.json: HTTP ${res.status}`);
  const all = (await res.json()) as SourceExercise[];
  const byId = new Map(all.map((e) => [e.id, e]));

  const missing = EXERCISES.filter((e) => !byId.has(e.sourceId)).map((e) => `${e.slug} -> ${e.sourceId}`);
  if (missing.length) throw new Error(`Unknown free-exercise-db ids:\n  ${missing.join("\n  ")}`);

  const library: Record<string, unknown> = {};
  for (const ex of EXERCISES) {
    const src = byId.get(ex.sourceId)!;
    const dir = path.join("public", "exercise-media", ex.slug);
    await mkdir(dir, { recursive: true });
    const images: string[] = [];
    for (const [i, rel] of src.images.slice(0, 2).entries()) {
      const img = await fetch(`${BASE}/exercises/${rel}`);
      if (!img.ok) throw new Error(`${rel}: HTTP ${img.status}`);
      const file = path.join(dir, `${i}.jpg`);
      await writeFile(file, Buffer.from(await img.arrayBuffer()));
      images.push(`/exercise-media/${ex.slug}/${i}.jpg`);
    }
    library[ex.slug] = {
      sourceId: src.id,
      sourceName: src.name,
      primaryMuscles: src.primaryMuscles,
      secondaryMuscles: src.secondaryMuscles,
      instructions: src.instructions,
      images,
      license: "Unlicense (public domain) — free-exercise-db",
    };
    console.log(`${ex.slug}: ${images.length} images`);
  }

  const out = path.join("src", "features", "training", "seed", "exercise-library.json");
  await writeFile(out, JSON.stringify(library, null, 2) + "\n");
  console.log(`wrote ${out} (${Object.keys(library).length} exercises)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
