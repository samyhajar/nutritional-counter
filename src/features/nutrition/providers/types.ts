import type { Per100 } from "../domain/nutrients";

export interface ServingCandidate {
  label: string;
  grams: number;
}

/** A food found at a provider, normalized but not yet stored in the catalog. */
export interface FoodCandidate {
  source: "swiss" | "off" | "custom";
  sourceId: string;
  name: string;
  nameDe: string | null;
  brand: string | null;
  barcode: string | null;
  category: string | null;
  basis: "per_100g" | "per_100ml";
  density: number | null;
  per100: Per100;
  energyOrigin: "label" | "computed_4_4_9";
  servings: ServingCandidate[];
  completeness: Record<string, string>;
  rawPayload: unknown;
  license: string;
  attribution: string;
}
