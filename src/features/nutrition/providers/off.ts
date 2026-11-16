import "server-only";

import { computedKcal, round2 } from "../domain/nutrients";
import type { FoodCandidate } from "./types";

/**
 * Open Food Facts adapter: branded products and barcodes.
 * Data: ODbL (database) + DbCL (contents). Rate limits: 10 searches/min and
 * 15 product reads/min per IP, so results are cached in the catalog on use and
 * search is never wired to type-ahead.
 */
const SEARCH_URL = "https://search.openfoodfacts.org/search";
const PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product";
const FIELDS = "code,product_name,product_name_de,product_name_en,brands,quantity,product_quantity,product_quantity_unit,serving_size,serving_quantity,nutriments,nutrition_data_per,countries_tags,categories_tags";
const ATTRIBUTION = "Contains data from Open Food Facts (openfoodfacts.org), available under the Open Database License (ODbL)";
const LICENSE = "ODbL 1.0 (database), DbCL 1.0 (contents)";
const TIMEOUT_MS = 6000;

function userAgent(): string {
  const contact = process.env.OFF_CONTACT?.trim() || "private single-user app";
  return `NutritionalCounter/0.2 (${contact})`;
}

// Per-instance token bucket; good enough for one owner, and the catalog cache
// means repeat lookups never hit the API.
const bucket = { search: [] as number[], product: [] as number[] };
function allow(kind: "search" | "product", max: number): boolean {
  const now = Date.now();
  bucket[kind] = bucket[kind].filter((t) => now - t < 60_000);
  if (bucket[kind].length >= max) return false;
  bucket[kind].push(now);
  return true;
}

export class ProviderError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = "ProviderError";
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent(), Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (res.status === 429 || res.status === 503) throw new ProviderError("Open Food Facts is busy. Try again in a minute.", true);
  if (!res.ok) throw new ProviderError(`Open Food Facts answered ${res.status}.`, false);
  return res.json();
}

interface OffNutriments {
  [key: string]: number | string | undefined;
}

interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_de?: string;
  product_name_en?: string;
  brands?: string | string[];
  quantity?: string;
  product_quantity?: number | string;
  product_quantity_unit?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  nutrition_data_per?: string;
  nutriments?: OffNutriments;
  countries_tags?: string[];
  categories_tags?: string[];
}

function n(v: number | string | undefined): number | null {
  if (v === undefined || v === null || v === "") return null;
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? round2(x) : null;
}

export function normalizeOffProduct(p: OffProduct): FoodCandidate | null {
  const code = p.code?.trim();
  const name = (p.product_name_de || p.product_name || p.product_name_en || "").trim();
  if (!code || !name) return null;
  const nut = p.nutriments ?? {};
  const liquid = /ml|cl|l\b/i.test(p.product_quantity_unit ?? p.quantity ?? "") || p.nutrition_data_per === "100ml";
  const per100 = {
    kcal: n(nut["energy-kcal_100g"]),
    proteinG: n(nut["proteins_100g"]),
    carbsG: n(nut["carbohydrates_100g"]),
    fatG: n(nut["fat_100g"]),
    fiberG: n(nut["fiber_100g"]),
    sugarG: n(nut["sugars_100g"]),
    satFatG: n(nut["saturated-fat_100g"]),
    saltG: n(nut["salt_100g"]) ?? (n(nut["sodium_100g"]) !== null ? round2(n(nut["sodium_100g"])! * 2.5) : null),
  };
  let energyOrigin: FoodCandidate["energyOrigin"] = "label";
  if (per100.kcal === null) {
    const kj = n(nut["energy-kj_100g"]) ?? n(nut["energy_100g"]);
    if (kj !== null) per100.kcal = round2(kj / 4.184);
    else {
      per100.kcal = computedKcal(per100);
      if (per100.kcal !== null) energyOrigin = "computed_4_4_9";
    }
  }
  const completeness: Record<string, string> = {};
  for (const [k, v] of Object.entries(per100)) if (v === null) completeness[k] = "missing";

  const servings: FoodCandidate["servings"] = [];
  const sq = n(p.serving_quantity);
  if (sq && sq > 0) servings.push({ label: `1 serving (${p.serving_size ?? `${sq} ${liquid ? "ml" : "g"}`})`, grams: sq });
  const pq = n(p.product_quantity);
  if (pq && pq > 0 && pq <= 2000) servings.push({ label: `whole pack (${p.quantity ?? `${pq} ${liquid ? "ml" : "g"}`})`, grams: pq });

  const brands = Array.isArray(p.brands) ? p.brands.join(", ") : (p.brands ?? "");
  return {
    source: "off",
    sourceId: code,
    name,
    nameDe: p.product_name_de?.trim() || null,
    brand: brands.trim() || null,
    barcode: code,
    category: p.categories_tags?.[0]?.replace(/^[a-z]{2}:/, "").replace(/-/g, " ") ?? null,
    basis: liquid ? "per_100ml" : "per_100g",
    density: null,
    per100,
    energyOrigin,
    servings,
    completeness,
    rawPayload: { quantity: p.quantity, serving_size: p.serving_size, countries: p.countries_tags?.slice(0, 5), nutrition_data_per: p.nutrition_data_per },
    license: LICENSE,
    attribution: ATTRIBUTION,
  };
}

export async function searchOff(query: string, options: { limit?: number; preferCountry?: string } = {}): Promise<FoodCandidate[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  if (!allow("search", 8)) throw new ProviderError("Search limit reached (10 per minute). Try again shortly.", true);
  const limit = options.limit ?? 20;
  const words = q.replace(/["\\]/g, " ");
  const countryClause = options.preferCountry ? ` countries_tags:"en:${options.preferCountry}"` : "";
  const url = `${SEARCH_URL}?q=${encodeURIComponent(words + countryClause)}&langs=de,en&page_size=${limit}&fields=${encodeURIComponent(FIELDS)}&sort_by=-unique_scans_n`;
  const json = (await fetchJson(url)) as { hits?: OffProduct[] };
  const hits = (json.hits ?? []).map(normalizeOffProduct).filter((c): c is FoodCandidate => c !== null);
  if (hits.length >= 5 || !options.preferCountry) return hits;
  // Too few local hits: widen to all countries, keeping the local ones first.
  if (!allow("search", 8)) return hits;
  const wide = (await fetchJson(`${SEARCH_URL}?q=${encodeURIComponent(words)}&langs=de,en&page_size=${limit}&fields=${encodeURIComponent(FIELDS)}&sort_by=-unique_scans_n`)) as { hits?: OffProduct[] };
  const seen = new Set(hits.map((h) => h.sourceId));
  for (const p of wide.hits ?? []) {
    const c = normalizeOffProduct(p);
    if (c && !seen.has(c.sourceId)) {
      hits.push(c);
      seen.add(c.sourceId);
    }
  }
  return hits.slice(0, limit);
}

export async function getOffProduct(barcode: string): Promise<FoodCandidate | null> {
  const code = barcode.replace(/\D/g, "");
  if (code.length < 8) return null;
  if (!allow("product", 12)) throw new ProviderError("Barcode lookup limit reached (15 per minute). Try again shortly.", true);
  const json = (await fetchJson(`${PRODUCT_URL}/${code}.json?fields=${encodeURIComponent(FIELDS)}&lc=de`)) as { status?: number; product?: OffProduct };
  if (json.status !== 1 || !json.product) return null;
  return normalizeOffProduct(json.product);
}
