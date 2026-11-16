# ADR 0003 — Food data sources and provenance

Date: 2026-11-16 · Status: Accepted

## Decision

| Role | Source | Licence / limits |
|---|---|---|
| Generic whole foods (primary) | USDA FoodData Central, Foundation + SR Legacy only | Public domain (CC0); 1,000 requests/hour per key; caching allowed; key kept server-side |
| Barcode / branded (secondary) | Open Food Facts v2 product endpoint | ODbL + DbCL; 15 product reads/min, 10 searches/min; never used for type-ahead; required `User-Agent: NutritionalCounter/<ver> (<contact>)`; private single-user use triggers no share-alike publication |
| Curated staples | Seeded `food_item` rows with explicit raw/cooked/dry state and sources | — |
| Optional later | BLS 4.0 (Germany, free since Dec 2025, DOI 10.25826/Data20251217-134202-0), Swiss FCDB V7.1 | Attribution required |
| Rejected | ÖNWT (no dataset or API), EuroFIR (paid), Frida (licence unconfirmed), Nutritionix / Edamam / FatSecret / Spoonacular (no usable free tier or caching bans) | |

## Rules

- Every `food_item` stores `source`, `source_id`, `license`, `fetched_at`, `raw_payload`, `completeness` and `energy_origin` (`label` | `atwater_general` | `computed_4_4_9`). USDA energy: nutrient 1008, else 2047, else computed and labelled.
- Missing nutrients stay NULL and are shown as missing, never 0.
- Logged entries keep a nutrient snapshot; catalog refreshes never rewrite history.
- Search order: local catalog, then USDA on demand, then Open Food Facts by barcode or explicit branded search.

## Sources (read 2026-11-16)

fdc.nal.usda.gov/api-guide · fdc.nal.usda.gov/data-documentation · api.data.gov/docs/developer-manual · openfoodfacts.github.io/openfoodfacts-server/api · world.openfoodfacts.org/data · opendatacommons.org/licenses/odbl/1-0 · blsdb.de/faq · naehrwertdaten.ch
