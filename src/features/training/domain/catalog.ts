/**
 * The full gym catalog comes from free-exercise-db (public domain). This maps
 * its vocabulary onto the app's and defines the equipment filters the library
 * offers. Pure, so the import script and the library page agree.
 */
export const EQUIPMENT = ["machine", "cable", "dumbbell", "barbell", "kettlebell", "bodyweight", "band", "other"] as const;
export type Equipment = (typeof EQUIPMENT)[number];

const SOURCE_EQUIPMENT: Record<string, Equipment> = {
  machine: "machine",
  cable: "cable",
  dumbbell: "dumbbell",
  barbell: "barbell",
  "e-z curl bar": "barbell",
  kettlebells: "kettlebell",
  "body only": "bodyweight",
  bands: "band",
  "medicine ball": "other",
  "exercise ball": "other",
  "foam roll": "other",
  other: "other",
};

/** free-exercise-db's equipment word to the app's; unknown or missing reads as "other". */
export function mapEquipment(source: string | null | undefined): Equipment {
  if (!source) return "other";
  return SOURCE_EQUIPMENT[source.toLowerCase()] ?? "other";
}

/** "Barbell_Bench_Press_-_Medium_Grip" to "barbell-bench-press-medium-grip". */
export function slugFromSourceId(sourceId: string): string {
  return sourceId
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The smallest sensible load step per equipment, in kg; 0 where load is not the variable. */
export function incrementFor(equipment: Equipment): number {
  switch (equipment) {
    case "barbell":
    case "machine":
    case "cable":
      return 2.5;
    case "dumbbell":
      return 2;
    case "kettlebell":
      return 4;
    default:
      return 0;
  }
}

const LOAD_CATEGORIES = new Set(["strength", "powerlifting", "olympic weightlifting", "strongman"]);

export function restFor(category: string): number {
  return LOAD_CATEGORIES.has(category) ? 90 : 60;
}

/** The library's equipment filters. */
export const EQUIPMENT_FILTERS = ["all", "machine", "cable", "free", "body", "other"] as const;
export type EquipmentFilter = (typeof EQUIPMENT_FILTERS)[number];

export function matchesEquipment(filter: EquipmentFilter, equipment: string): boolean {
  switch (filter) {
    case "all":
      return true;
    case "machine":
      return equipment === "machine";
    case "cable":
      return equipment === "cable";
    case "free":
      return equipment === "barbell" || equipment === "dumbbell" || equipment === "kettlebell";
    case "body":
      return equipment === "bodyweight";
    case "other":
      return equipment === "band" || equipment === "other";
  }
}

export function isEquipmentFilter(value: unknown): value is EquipmentFilter {
  return typeof value === "string" && (EQUIPMENT_FILTERS as readonly string[]).includes(value);
}

/** Case- and accent-insensitive "contains" on the name, for the library search box. */
export function matchesQuery(query: string, ...names: (string | null | undefined)[]): boolean {
  const q = normalize(query);
  if (!q) return true;
  return names.some((n) => n && normalize(n).includes(q));
}

function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** The curated program exercises carry coaching cues; the imported catalog does not. */
export function isCurated(ex: { cues: string[] }): boolean {
  return ex.cues.length > 0;
}
