# ADR 0003 — Food data sources and provenance

Date: 2026-11-16 · Status: Accepted (revised the same day: European primary source)

## Context

The owner lives in Vienna and asked for European, publicly accessible food data. The original plan named USDA FoodData Central as the primary generic source; it remains a fallback option only.

## Decision

| Role | Source | Licence / limits |
|---|---|---|
| Generic whole foods (primary) | Swiss Food Composition Database V 7.1 (FSVO, naehrwertdaten.ch), 1,216 generic foods per 100 g edible portion, imported from the official XLSX (EN + DE files joined by food ID) | Free, incl. commercial use in nutrition diary apps, with source acknowledgement (downloads page). Attribution stored on every row |
| Barcode / branded (secondary) | Open Food Facts: search-a-licious (`search.openfoodfacts.org`, Austria first, then all countries) and the v2 product endpoint by barcode | ODbL + DbCL; 10 searches/min, 15 product reads/min; required `User-Agent: NutritionalCounter/<ver> (<contact>)`; never type-ahead; picked products are cached in the catalog |
| Owner entries | Custom foods from labels (e.g. mass gainer) and a clearly labelled generic whey estimate | n/a |
| Optional later | German BLS 4.0 (CC BY 4.0, 7,140 foods, `blsdb.de/assets/uploads/BLS_4_0_2025_DE.zip`), USDA FDC (CC0) | Attribution |
| Rejected | ÖNWT (no dataset), EuroFIR (paid), Frida (licence unclear), Nutritionix / Edamam / FatSecret / Spoonacular | |

## Rules

- `food_item` stores `source`, `source_id`, `license`, `attribution`, `fetched_at`, `raw_payload`, `completeness` and `energy_origin` (`label` | `computed_4_4_9`).
- Swiss values `n.d.` stay NULL (shown as unknown), `tr.` becomes 0 (noted as trace), `<x` keeps x and is noted as a bound.
- Logged entries keep a nutrient snapshot; catalog refreshes never rewrite history.
- Search order: local catalog (Swiss + cached + custom), then Open Food Facts on request.
- Raw and cooked foods are separate catalog entries with explicit names; serving sizes for staples are seeded (`scripts/seed-food.ts`).

## Sources (read 2026-11-16)

naehrwertdaten.ch/en/downloads · naehrwertdaten.ch/en/abbreviations · openfoodfacts.github.io/openfoodfacts-server/api · search.openfoodfacts.org/docs · opendatacommons.org/licenses/odbl/1-0 · blsdb.de/search
