/**
 * Imports the Swiss Food Composition Database (FSVO, naehrwertdaten.ch) into
 * the food catalog. Generic foods only, per 100 g edible portion, English names
 * with German names joined by the stable food ID.
 *
 *   pnpm food:import            # downloads the current XLSX files
 *   pnpm food:import <dir>      # uses <dir>/en.xlsx and <dir>/de.xlsx
 *
 * Licence: free, incl. commercial use (e.g. nutrition diary apps), subject to
 * acknowledgement of the source. Attribution is stored on every row.
 */
import { config as loadEnv } from "dotenv";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import * as XLSX from "xlsx";

loadEnv({ path: ".env.local" });
loadEnv();

const FILES = {
  en: "https://naehrwertdaten.ch/wp-content/uploads/2026/07/Swiss_food_composition_database.xlsx",
  de: "https://naehrwertdaten.ch/wp-content/uploads/2026/07/Schweizer_Nahrwertdatenbank.xlsx",
};
const VERSION = "V 7.1";
const ATTRIBUTION = `Swiss Food Composition Database ${VERSION}, Federal Food Safety and Veterinary Office FSVO, naehrwertdaten.ch`;
const LICENSE = "Free use incl. commercial, with source acknowledgement (naehrwertdaten.ch/en/downloads)";

// 0-based column positions in the "Generic Foods" sheet (header on row 3).
const COL = { id: 0, name: 3, synonyms: 4, category: 5, density: 6, kj: 8, kcal: 11, fat: 14, satFat: 17, carbs: 41, sugar: 44, fiber: 50, protein: 53, salt: 56, sodiumMg: 116 } as const;

type Cell = string | number | null | undefined;
interface Parsed {
  value: number | null;
  note?: "missing" | "trace" | `below:${string}`;
}

function parseCell(raw: Cell): Parsed {
  if (raw === null || raw === undefined || raw === "") return { value: null, note: "missing" };
  if (typeof raw === "number") return { value: raw };
  const s = String(raw).trim();
  if (s === "n.d." || s === "k.A." || s === "-") return { value: null, note: "missing" };
  if (s === "tr." || s === "Sp.") return { value: 0, note: "trace" };
  if (s.startsWith("<")) {
    const n = Number(s.slice(1).replace(",", "."));
    return Number.isFinite(n) ? { value: n, note: `below:${s}` } : { value: null, note: "missing" };
  }
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? { value: n } : { value: null, note: "missing" };
}

function text(v: Cell): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s : null;
}

async function loadWorkbook(dir: string | undefined, lang: "en" | "de"): Promise<Cell[][]> {
  let buffer: Buffer;
  if (dir) {
    buffer = await readFile(path.join(dir, `${lang}.xlsx`));
  } else {
    const cacheDir = path.join(".cache", "swiss-fcdb");
    await mkdir(cacheDir, { recursive: true });
    const res = await fetch(FILES[lang]);
    if (!res.ok) throw new Error(`${FILES[lang]}: HTTP ${res.status}`);
    buffer = Buffer.from(await res.arrayBuffer());
    await writeFile(path.join(cacheDir, `${lang}.xlsx`), buffer);
  }
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheet = wb.Sheets[wb.SheetNames[0]!]!;
  return XLSX.utils.sheet_to_json<Cell[]>(sheet, { header: 1, raw: true });
}

async function main() {
  const dir = process.argv[2];
  const [{ getDb }, schema] = await Promise.all([import("../src/lib/db/client"), import("../src/lib/db/schema")]);
  const db = getDb();

  const [en, de] = await Promise.all([loadWorkbook(dir, "en"), loadWorkbook(dir, "de")]);
  const header = en[2] ?? [];
  if (String(header[COL.kcal]) !== "Energy, kilocalories (kcal)" || String(header[COL.protein]) !== "Protein (g)") {
    throw new Error(`Unexpected column layout: ${JSON.stringify([header[COL.kcal], header[COL.protein]])}`);
  }
  const deById = new Map<number, Cell[]>();
  for (const row of de.slice(3)) if (typeof row[COL.id] === "number") deById.set(row[COL.id] as number, row);

  type Row = typeof schema.foodItem.$inferInsert;
  const rows: Row[] = [];
  for (const row of en.slice(3)) {
    const id = row[COL.id];
    const name = text(row[COL.name]);
    if (typeof id !== "number" || !name) continue;
    const d = deById.get(id);
    const completeness: Record<string, string> = {};
    const take = (key: string, col: number): string | null => {
      const p = parseCell(row[col]);
      if (p.note) completeness[key] = p.note;
      return p.value === null ? null : String(p.value);
    };
    const density = parseCell(row[COL.density]).value;
    rows.push({
      source: "swiss",
      sourceId: String(id),
      name,
      nameDe: d ? text(d[COL.name]) : null,
      synonyms: [text(row[COL.synonyms]), d ? text(d[COL.synonyms]) : null].filter(Boolean).join(" | ") || null,
      category: text(row[COL.category]),
      basis: "per_100g",
      density: density === null ? null : String(density),
      kcal: take("kcal", COL.kcal),
      kj: take("kj", COL.kj),
      proteinG: take("proteinG", COL.protein),
      carbsG: take("carbsG", COL.carbs),
      fatG: take("fatG", COL.fat),
      fiberG: take("fiberG", COL.fiber),
      sugarG: take("sugarG", COL.sugar),
      satFatG: take("satFatG", COL.satFat),
      saltG: take("saltG", COL.salt),
      sodiumMg: take("sodiumMg", COL.sodiumMg),
      energyOrigin: "label",
      completeness,
      rawPayload: { version: VERSION, categoryDe: d ? text(d[COL.category]) : null },
      license: LICENSE,
      attribution: ATTRIBUTION,
      fetchedAt: new Date(),
    });
  }
  console.log(`parsed ${rows.length} generic foods (${rows.filter((r) => r.nameDe).length} with German names)`);

  const BATCH = 100;
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    await db
      .insert(schema.foodItem)
      .values(chunk)
      .onConflictDoUpdate({
        target: [schema.foodItem.source, schema.foodItem.sourceId],
        set: {
          name: schema.foodItem.name,
          nameDe: schema.foodItem.nameDe,
          synonyms: schema.foodItem.synonyms,
          category: schema.foodItem.category,
          density: schema.foodItem.density,
          kcal: schema.foodItem.kcal,
          kj: schema.foodItem.kj,
          proteinG: schema.foodItem.proteinG,
          carbsG: schema.foodItem.carbsG,
          fatG: schema.foodItem.fatG,
          fiberG: schema.foodItem.fiberG,
          sugarG: schema.foodItem.sugarG,
          satFatG: schema.foodItem.satFatG,
          saltG: schema.foodItem.saltG,
          sodiumMg: schema.foodItem.sodiumMg,
          completeness: schema.foodItem.completeness,
          rawPayload: schema.foodItem.rawPayload,
          attribution: schema.foodItem.attribution,
          fetchedAt: new Date(),
          updatedAt: new Date(),
        },
      });
    process.stdout.write(`\r${Math.min(i + BATCH, rows.length)}/${rows.length}`);
  }
  console.log("\nimport complete");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
