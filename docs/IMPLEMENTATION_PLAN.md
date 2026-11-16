# Nutritional Counter — Phase 0 Discovery & Implementation Plan

> Status: APPROVED 2026-11-16 — implementation in progress, one phase at a time.
> Date: 2026-11-16 · Timezone: Europe/Vienna · Audience: single owner · Repo: `c:\Users\samyh\Projects\nutritional-counter`

## Context

The owner wants a private, installable, mobile-first PWA that acts as a daily companion for nutrition, a four-day upper/lower strength program, recovery and long-term consistency. The pasted brief asks for a Phase 0 deliverable first: inspect the repo, verify current framework/provider facts against official docs, decide architecture, model the data, define calculation rules and the progression algorithm, map screens, and lay out milestones with test gates. Implementation starts only after approval.

Everything marked **[verified]** was read today from the cited official page by research agents; **[unverified]** items could not be confirmed from an official source and are treated as risks.

---

## 1. Repository inspection — findings

- `c:\Users\samyh\Projects\nutritional-counter` exists and is **completely empty** (0 files, 0 folders, not a git repository).
- Nothing to preserve. The app is scaffolded **in place** in this folder (never `nutritional-counter/nutritional-counter`). `git init` happens in Phase 1.
- Context7 MCP is not available in this session; research was done against official docs via web search/fetch. A Supabase MCP connector exists but is unauthorized; it is not needed under the recommended architecture.
- **Timing flag:** the brief's first-week exception starts **Tuesday 17 Nov 2026 — tomorrow**. The training module (Phase 3) cannot exist by then. Plan: the schedule seed keeps that date as the program start, and session logging supports **backfilling past sessions by date**, so the first week can be logged by hand once Phase 3 ships. The intro reduced-volume window (2 working sets) is stored as a dated program phase, not hardcoded.

---

## 2. Executive architecture recommendation

**Choose: Vercel (Hobby) + Neon Postgres (Free) + Drizzle ORM + Better Auth (email/password + passkeys).** Total running cost: **€0/month** at this scale.

| Concern | Decision | Why |
|---|---|---|
| Hosting / runtime | Vercel Hobby, Fluid compute (default), Node runtime | Hobby permits personal non-commercial use [verified: vercel.com/legal/terms §4]. 300 s function limit is ample. Preview deployments per branch. |
| Persistent data | **Neon Postgres Free** (not Vercel filesystem, not SQLite, not localStorage) | Vercel Postgres no longer exists; new projects use Marketplace Neon [verified]. Neon Free: 1 GB/project, 100 CU-h/month, scale-to-zero after 5 min (~300 ms cold start), 6 h point-in-time history, permanent not a trial [verified: neon.com/pricing]. Never pauses outright. |
| Why not Supabase | Rejected | Free projects **pause after 7 days of inactivity** [verified] — unacceptable for a reminder app that must wake unattended; would also couple auth to a second vendor. |
| Why not another managed auth vendor (Clerk, Auth0, WorkOS) | Rejected | Extra vendor + recurring cost for one user; passkeys achievable in-app. |
| ORM / migrations | Drizzle ORM **0.45.x stable** + drizzle-kit 0.31.x, `drizzle-orm/neon-http` + `db.batch()` for atomic multi-statement writes | Docs now also offer 1.0.0-rc; stay on the stable line and pin [verified]. `neon-http` does not support `db.transaction()` [verified]; `batch()` runs as one Neon transaction. Use `neon-serverless` Pool only for the bulk food-table import script. |
| Auth | **Better Auth 1.7.x** + `@better-auth/passkey` + `@better-auth/drizzle-adapter`; `disableSignUp: true`; rate-limit storage `database`; optional `twoFactor` (TOTP) plugin later | Auth.js/next-auth v5 is still beta and in security-only maintenance by the Better Auth team, who recommend Better Auth for new projects [verified]. Auth.js passkeys are flagged experimental. Lucia is deprecated [verified]. Better Auth is MIT, acquired by Vercel July 2026 [verified]. |
| Owner provisioning | One-time `pnpm owner:provision` script (reads email + password from an interactive prompt or a shell-scoped env var, never from a committed file); then passkey enrolment from the iPhone on first login | No default password, no signup route. |
| Validation | Zod 4.x (`import * as z from "zod"`) at every boundary | [verified] |
| Dates | date-fns 4.x + `@date-fns/tz` (`TZDate.tz("Europe/Vienna")`) | Temporal is not in stable Safari [verified]; a 20 kB polyfill is not worth it. |
| PWA | `app/manifest.ts` + **hand-written service worker** (`public/sw.js`): precache static shell, cache-first for exercise media, **network-only for HTML and API**; IndexedDB "today snapshot" for offline read | Official Next.js PWA guide pattern [verified]. `@serwist/next` classic mode needs `--webpack`; `@serwist/turbopack` exists but adds esbuild + a route. Re-evaluate Serwist in Phase 5 only if precaching needs outgrow a hand-written SW. |
| Push | `web-push` (VAPID) from a server action; iOS 16.4+ Home Screen apps only; declarative Web Push on iOS 18.4+ | Phase 5, see §9. |
| Charts | Recharts 3.x via `next/dynamic`, Progress tab only | shadcn/ui charts build on it [verified]; ~150 kB gzip so never on Today tab. |
| UI | Tailwind CSS 4.3 (`@theme` tokens), shadcn/ui primitives (Radix), Lucide icons | [verified] |
| Tests | Vitest 5 + RTL 16 (jsdom) for domain/components; Playwright 1.65 for E2E against `next build && next start` | Vitest cannot run async Server Components → Playwright [verified]. |
| Package manager | pnpm 10, Node 22 LTS | Vitest 5 needs Node ≥ 22.12 [verified]. |

**Decisions the brief listed (§18) → resolved:**

1. Neon + Better Auth (above).
2. Food data: USDA FDC (primary, CC0) + Open Food Facts (barcode/branded, ODbL) + optional BLS 4.0 import (German names). See §6.2.
3. Exercise media: free-exercise-db (public domain) + wger German aliases (CC-BY-SA, attributed) + optional Everkinetic SVGs. See §7.3.
4. PWA: hand-written SW now; Serwist only if needed.
5. Offline writes: **defer**. MVP = online-first with idempotent, retried mutations and honest "not saved" states; read-only offline view of today. **(Owner question Q1.)**
6. iOS notifications: in-app reminders first; Web Push only on installed PWA, iOS 16.4+, opt-in, see §9.
7. Owner provisioning: script above + passkey enrolment.
8. Offline diary: reliable online logging first **(Q1)**.
9. Calorie estimate: Mifflin-St Jeor × activity factor ± rate-of-change adjustment, editable, labelled estimate. See §6.1.
10. Future AI: LLM may only *propose* structured entries that reference catalog IDs; the deterministic engine computes values; nothing saves without confirmation. See §6.5.

---

## 3. Dependency choices (official docs consulted)

| Package | Version (2026-11-16) | Notes / source |
|---|---|---|
| next | 16.4.6 | App Router + Turbopack default; `proxy.ts` replaces `middleware.ts`; `await params/cookies()`; Cache Components on by default in new apps — we will set `cacheComponents: false` initially and opt in per route later. nextjs.org/blog/next-16-4, nextjs.org/docs/app/guides/upgrading/version-16 |
| react, react-dom | 19.3.x | Ships with 16.4 |
| typescript | 5.x, `strict: true`, `noUncheckedIndexedAccess` | |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | `@import "tailwindcss"` + `@theme`; tailwindcss.com/docs/theme |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 | orm.drizzle.team/docs/connect-neon, /docs/batch-api |
| @neondatabase/serverless | 1.2.1 | neon.com/docs/serverless/serverless-driver |
| better-auth, @better-auth/passkey, @better-auth/drizzle-adapter | 1.7.25 | better-auth.com/docs/plugins/passkey, /docs/integrations/next, /docs/concepts/rate-limit |
| zod | 4.6.7 | zod.dev |
| date-fns, @date-fns/tz | 4.4.0, 1.5.0 | github.com/date-fns/tz |
| web-push | latest | nextjs.org/docs/app/guides/progressive-web-apps |
| recharts | 3.10.1 | dynamic import only |
| lucide-react, class-variance-authority, radix primitives via shadcn | latest | |
| vitest, @testing-library/react, jsdom | 5.1.0, 16.3.3 | nextjs.org/docs/app/guides/testing/vitest |
| @playwright/test | 1.65.1 | nextjs.org/docs/app/guides/testing/playwright |
| eslint 9 (flat config) + typescript-eslint, prettier | latest | `next lint` was removed in 16 |

Not chosen: next-pwa (unmaintained since 2022), @tremor/react (stuck on React 18), Auth.js, Lucia, TanStack Query (not needed; server actions + `useOptimistic` + a tiny mutation queue suffice).

---

## 4. Repository structure (in place, feature-sliced)

```
nutritional-counter/
  .env.example                 # documented vars, no secrets
  package.json  pnpm-lock.yaml  next.config.ts  postcss.config.mjs  tsconfig.json
  drizzle.config.ts  vitest.config.ts  playwright.config.ts  eslint.config.mjs
  docs/
    IMPLEMENTATION_PLAN.md     # this plan, committed on approval
    adr/0001-hosting-db.md  0002-auth.md  0003-food-sources.md  0004-exercise-media.md  0005-pwa-offline.md
    OPERATIONS.md              # backups, restore, env, provisioning, cost
    CREDITS.md                 # data/media attributions (USDA, OFF, wger, BLS…)
  drizzle/                     # generated SQL migrations + meta
  scripts/
    provision-owner.ts         # one-time owner creation
    seed.ts                    # exercises, templates, program, profile defaults
    import-food-table.ts       # optional BLS/Swiss XLSX importer
    backup.ps1 / backup.sh     # pg_dump wrapper
  public/
    manifest icons (192/512/maskable), apple-touch-icon-180.png, sw.js
    exercise-media/<slug>/0.jpg 1.jpg
  src/
    app/
      layout.tsx  manifest.ts  globals.css  proxy.ts (at src/ root)
      (auth)/login/page.tsx  (auth)/login/passkey/...
      (app)/layout.tsx          # tab bar, safe areas, auth guard
      (app)/today/  (app)/food/  (app)/train/  (app)/progress/  (app)/settings/
      api/auth/[...all]/route.ts   api/push/route.ts   api/export/route.ts
    features/
      nutrition/  { components/, domain/ (pure: totals, remaining, portions, goal-estimate), server/ (actions, queries), providers/ (usda, off, local-table) }
      training/   { components/, domain/ (schedule, progression, volume), server/ }
      progress/   { components/, domain/ (trend, weekly-avg), server/ }
      notifications/ { domain/ (quiet hours, cadence), server/ (push) }
      profile/    { onboarding, goals }
    components/ui/   components/layout/
    lib/
      auth/ (better-auth config, requireOwner())  db/ (client, schema/*.ts)  validation/  dates/  units/  integrations/ (fetch with timeout, rate limiter)  idempotency/
    styles/tokens.css
  tests/
    unit/  integration/  e2e/
```

Rules: `server-only` import in every `server/` module and `lib/db`; `domain/` is framework-free pure TS and 100% unit-tested; React components never compute nutrition or progression.

---

## 5. Data model

### 5.1 ERD (Mermaid)

```mermaid
erDiagram
  user ||--o| profile : has
  user ||--o{ session : has
  user ||--o{ passkey : has
  user ||--o{ account : has
  user ||--o{ goal_version : sets
  user ||--o{ food_item : owns_custom
  food_item ||--o{ food_serving : has
  user ||--o{ food_entry : logs
  food_item ||--o{ food_entry : referenced_by
  user ||--o{ saved_meal : owns
  saved_meal ||--o{ saved_meal_item : contains
  food_item ||--o{ saved_meal_item : uses
  exercise ||--o{ exercise_media : has
  exercise ||--o{ exercise_alias : has
  exercise ||--o{ exercise_substitution : offers
  user ||--o{ workout_template : owns
  workout_template ||--o{ template_exercise : contains
  exercise ||--o{ template_exercise : used_in
  user ||--o{ program_phase : defines
  user ||--o{ schedule_rule : defines
  workout_template ||--o{ schedule_rule : assigns
  user ||--o{ planned_workout : has
  workout_template ||--o{ planned_workout : instantiates
  planned_workout ||--o| workout_session : fulfilled_by
  user ||--o{ workout_session : performs
  workout_session ||--o{ session_exercise : includes
  exercise ||--o{ session_exercise : instance_of
  session_exercise ||--o{ workout_set : has
  user ||--o{ exercise_setting : configures
  exercise ||--o{ exercise_setting : for
  user ||--o{ body_measurement : records
  user ||--o{ daily_checkin : records
  user ||--o{ supplement_log : records
  user ||--o| notification_preference : has
  user ||--o{ push_subscription : has
  user ||--o{ audit_event : generates
  user ||--o{ idempotency_key : uses

  user { uuid id PK  text email UK  text name  bool email_verified  timestamptz created_at }
  profile { uuid user_id PK,FK  numeric height_cm  text sex_for_formula  date birth_date  text timezone  text locale  text unit_system  bool onboarding_complete  jsonb preferences }
  goal_version { uuid id PK  uuid user_id FK  date effective_from  numeric kcal  numeric protein_g  numeric carbs_g  numeric fat_g  numeric fiber_g  numeric water_ml  text method  jsonb estimate_inputs  text note  timestamptz created_at }
  food_item { uuid id PK  uuid owner_id FK "null = shared catalog"  text source "usda|off|bls|swiss|custom"  text source_id  text name  text brand  text basis "per_100g|per_100ml"  text state "raw|cooked|dry|n/a"  numeric kcal  numeric protein_g  numeric carbs_g  numeric fat_g  numeric fiber_g  numeric sat_fat_g  numeric sugar_g  numeric sodium_mg  text energy_origin "label|atwater_general|computed_4_4_9"  jsonb raw_payload  jsonb completeness  text license  timestamptz fetched_at  text barcode  tsvector search }
  food_serving { uuid id PK  uuid food_item_id FK  text label  numeric grams  numeric ml  bool is_default  int sort }
  food_entry { uuid id PK  uuid user_id FK  uuid food_item_id FK  date local_date  timestamptz consumed_at  text meal_slot  numeric quantity  text unit "g|ml|serving"  uuid serving_id FK  numeric grams_total  numeric kcal  numeric protein_g  numeric carbs_g  numeric fat_g  numeric fiber_g  numeric sat_fat_g  numeric sugar_g  numeric sodium_mg  text snapshot_name  jsonb snapshot_source  text note  timestamptz created_at  timestamptz updated_at  timestamptz deleted_at }
  saved_meal { uuid id PK  uuid user_id FK  text name  text kind "meal|shake"  numeric servings  bool is_favorite  timestamptz deleted_at }
  saved_meal_item { uuid id PK  uuid saved_meal_id FK  uuid food_item_id FK  numeric quantity  text unit  uuid serving_id FK  int sort }
  exercise { uuid id PK  uuid owner_id FK "null = seeded"  text slug UK  text name  text movement_pattern  text equipment  text[] primary_muscles  text[] secondary_muscles  text[] setup_cues  text[] execution_cues  text[] mistakes  text[] safety_notes  text tempo  int rest_seconds  text source  text license  text license_author }
  exercise_alias { uuid id PK  uuid exercise_id FK  text alias  text lang }
  exercise_media { uuid id PK  uuid exercise_id FK  text path  text kind  text license  text attribution  int sort }
  exercise_substitution { uuid exercise_id FK  uuid substitute_id FK  text reason }
  exercise_setting { uuid user_id FK  uuid exercise_id FK  numeric increment_kg  numeric[] available_loads_kg  text unit  text note }
  workout_template { uuid id PK  uuid user_id FK  text code "upper_a|lower_a|…"  text name  int version  bool is_active  timestamptz created_at }
  template_exercise { uuid id PK  uuid template_id FK  uuid exercise_id FK  int sort  int working_sets  int rep_min  int rep_max  int rest_seconds  text notes  bool is_main  text time_seconds "for plank" }
  program_phase { uuid id PK  uuid user_id FK  date starts_on  date ends_on  int working_sets_override  int rir_target  text label }
  schedule_rule { uuid id PK  uuid user_id FK  int weekday  uuid template_id FK  time preferred_time  date effective_from  date effective_to }
  planned_workout { uuid id PK  uuid user_id FK  uuid template_id FK  date planned_date  time planned_time  text status "planned|moved|completed|skipped|rest"  text variant "full|short|home"  date original_date  text move_reason  int sort  timestamptz created_at }
  workout_session { uuid id PK  uuid user_id FK  uuid planned_workout_id FK  uuid template_id FK  int template_version  date local_date  timestamptz started_at  timestamptz ended_at  text status "active|paused|finished|abandoned"  text variant  text notes  int readiness  timestamptz created_at }
  session_exercise { uuid id PK  uuid session_id FK  uuid exercise_id FK  uuid substituted_for FK  int sort  int target_sets  int rep_min  int rep_max  bool skipped  bool pain_flag  text notes }
  workout_set { uuid id PK  uuid session_exercise_id FK  int set_index  text set_type "warmup|working|drop"  numeric weight_kg  int reps  int duration_seconds  numeric rir  text form_quality "good|ok|poor"  bool completed  timestamptz completed_at  text client_id UK  timestamptz created_at  timestamptz updated_at }
  body_measurement { uuid id PK  uuid user_id FK  date local_date  timestamptz measured_at  numeric weight_kg  numeric waist_cm  numeric chest_cm  numeric arm_cm  numeric hip_cm  numeric thigh_cm  text note }
  daily_checkin { uuid id PK  uuid user_id FK  date local_date  int energy  int soreness  int sleep_quality  numeric sleep_hours  int mood  text note }
  supplement_log { uuid id PK  uuid user_id FK  date local_date  text supplement  numeric amount  text unit  timestamptz taken_at }
  notification_preference { uuid user_id PK  bool workout_reminder  time workout_reminder_time  bool evening_plan  bool nutrition_checkin  time quiet_from  time quiet_to  int max_per_day  bool push_enabled }
  push_subscription { uuid id PK  uuid user_id FK  text endpoint UK  text p256dh  text auth  text user_agent  timestamptz created_at  timestamptz last_success_at  int failure_count }
  audit_event { uuid id PK  uuid user_id FK  text action  text entity  uuid entity_id  jsonb before  jsonb after  timestamptz at  text ip_hash }
  idempotency_key { text key PK  uuid user_id FK  text action  jsonb response  timestamptz created_at }
```

Better Auth owns `user`, `session`, `account`, `verification`, `passkey`, `rate_limit` (generated by its CLI into the Drizzle schema; we never hand-edit them).

### 5.2 Schema rules

- UUID v7 primary keys (time-ordered), `user_id` on every owner table, FK + composite index `(user_id, local_date)` on all diary-style tables.
- `numeric(10,3)` for quantities and nutrient grams, `numeric(8,2)` for kcal and weight; never `float`. Totals computed with SQL `SUM` (exact); TS preview math rounds only at display.
- CHECK constraints: quantities > 0, nutrients ≥ 0 or NULL (missing stays NULL, never 0), reps 0–100, weight 0–500, RIR 0–10, set_index ≥ 1, statuses in enums, `rep_min <= rep_max`.
- UTC `timestamptz` everywhere plus `local_date date` computed server-side in the profile timezone at write time. All "today" queries hit `local_date`.
- **Snapshots:** `food_entry` stores all nutrient values and `snapshot_source` at logging time; provider refreshes update `food_item` only.
- **Versioned history:** `goal_version.effective_from` (point-in-time lookup); `workout_template.version` bumps on edit and `workout_session.template_version` pins what was performed; `program_phase` dates the intro volume override.
- Soft delete only on `food_entry` and `saved_meal` (undo within the app); everything else is hard delete with an `audit_event` row. Permanent-delete policy: soft-deleted rows purge after 30 days via a daily job.
- Idempotency: every write action accepts a client-generated `client_id`/key; `workout_set.client_id` is UNIQUE; `idempotency_key` table dedupes other actions for 24 h.
- Migrations via `drizzle-kit generate` → reviewed SQL → `drizzle-kit migrate` run from CI/local against the target branch, **never** on every Vercel deploy. Neon branches give a dev DB and a preview DB.

---

## 6. Nutrition engine

### 6.1 Calculation rules (pure functions in `features/nutrition/domain`)

```
gramsFor(entry):        unit g → quantity; ml → quantity × density (default 1.0 unless serving defines); serving → quantity × serving.grams
scale(nutrient, grams): nutrient_per_100 × grams / 100     (NULL stays NULL; result flagged partial)
entryKcal:              food_item.kcal scaled (energy_origin carried over); if kcal NULL and macros present → 4P+4C+9F, energy_origin = computed_4_4_9 (shown as "≈ computed")
dayTotals(entries):     SQL SUM per nutrient over non-deleted entries for local_date; "incomplete" badge if any entry has NULL for that nutrient
remaining(target, consumed): target − consumed if ≥ 0, else null; over = consumed − target if > 0
percent:                min(consumed/target, 1.0) for the ring; the "over" label shows the excess
goalFor(date):          latest goal_version with effective_from ≤ date
weeklyAverage:          mean over days that have ≥ 1 entry (days with zero entries are shown as "not logged", not as 0 kcal)
```

Invariants (documented in code and unit-tested): nutrients never negative; NULL never coerced to 0; totals independent of entry order; a goal change never rewrites past days; day boundaries use Europe/Vienna (tested across the 2026-10-25 and 2027-03-28 DST switches).

**Target estimation at onboarding (editable, labelled "estimate"):**

```
bmr   = Mifflin-St Jeor(weight_kg, height_cm, age, sex_for_formula)      // if sex not provided, show both and let the owner pick
tdee  = bmr × activity_factor (1.2 / 1.375 / 1.55 / 1.725 chosen by owner)
kcal  = tdee + rate_adjustment   // owner picks: maintain 0; lean gain +150…+250; recomposition 0…+100; gentle loss −250
protein_g = 130 default (≈1.8 g/kg at 70 kg), editable
fat_g     = 0.8 × weight_kg (floor 50 g), editable
carbs_g   = (kcal − 4·protein − 9·fat) / 4
```
UI copy: "This is an estimate. Adjust after 2–3 weeks based on your weight trend." Stored as `goal_version` with `method` and `estimate_inputs` so the derivation stays auditable. A "re-estimate" action proposes a new version; nothing is applied silently.

### 6.2 Food data sources (verified today)

| Source | Role | Terms | Attribution text |
|---|---|---|---|
| **USDA FoodData Central** (Foundation + SR Legacy; Branded excluded) | Primary generic foods | Public domain / CC0; 1,000 req/h per key; caching permitted; API key server-side [verified] | "U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. fdc.nal.usda.gov" |
| **Open Food Facts** v2 product endpoint | Barcode + branded (Austrian products ~24k) | ODbL/DbCL; 15 product reads/min, 10 searches/min, **no type-ahead against their API**; required `User-Agent: NutritionalCounter/x.y (contact)`; private use has no share-alike publication duty [verified] | "Contains data from Open Food Facts (openfoodfacts.org), available under the Open Database License (ODbL)" |
| **BLS 4.0** (Germany) — optional import | German food names, Austrian-relevant staples | Free since Dec 2025, app development explicitly permitted, cite DOI 10.25826/Data20251217-134202-0 [verified]; download URL to confirm manually | per BLS citation |
| Swiss FCDB V7.1 — optional | Alternative EU table | Free incl. commercial, attribution [verified] | "Swiss Food Composition Database, FSVO" |
| Rejected | ÖNWT (no dataset/API, commercial), EuroFIR (paid), Frida (licence unconfirmed), Nutritionix/Edamam/FatSecret/Spoonacular (no usable free tier or caching bans) | | |

Provider design:
- `FoodSearchProvider { search(query, locale?), getById(id) }` with adapters `usda`, `off`, `localTable`; each normalizes to `food_item` per 100 g/ml and sets `completeness` + `energy_origin` (USDA: nutrient 1008 → else 2047 Atwater general → else computed; verified that Foundation rows lack 1008).
- Search flow: debounce 300 ms → **local catalog first** (Postgres full-text on `food_item.search`) → USDA on demand ("Search more") → OFF only by barcode or explicit "branded" toggle. Results cached into `food_item` on first use, so repeats never hit the API.
- Server-side rate limiter per provider, 6 s timeout, typed error states, manual-entry fallback always visible.
- Seed ~60 curated staples (eggs by size, chicken breast raw/cooked, rice dry/cooked, oats, milk 3.5 %/1.5 %, banana, peanut butter, whey generic) with explicit `state` so Scenario B never conflates dry/cooked.

### 6.3 Logging flows

Primary: Food tab → Add → (recent | favorites | saved meals | search) → quantity sheet (unit chips: g / ml / serving; +/− steps; last used portion preselected) → macro preview with provenance badge → Save. Target ≤ 10 s after first use.

Fast paths in MVP: repeat recent, favorites, saved meals, shake recipes (adjustable ingredients, computed totals), "copy yesterday's meal". Later: barcode (zxing-js, since iOS has no BarcodeDetector [verified]), natural-language with review, photos.

### 6.4 Shakes & supplements

`saved_meal.kind = 'shake'` with items; seeded templates: Whey + milk; Oats/banana/peanut butter/milk (+whey); Mass gainer (custom food from label, scoop weight as serving). Logging a shake expands to one `food_entry` per ingredient linked by `group_id` so edits stay granular. Supplement checklist (creatine 3–5 g informational range, owner-set amount) lives in `supplement_log` and **never** contributes to nutrient totals.

### 6.5 Recommendations (deterministic, Phase 4)

Rule list evaluated server-side, each returning `{id, text, reason, dismissible}`; max 1 shown on Today. Examples: protein gap ≥ 30 g with kcal headroom → suggest a favorite high-protein saved meal; kcal within 10 % of target but protein < 70 % → lean protein suggestion; < 25 % kcal by 15:00 → "Is anything missing from your diary?" (explicit "not logged ≠ not eaten" wording); tomorrow's template → prep prompt. No rule ever advises eating less than 1,200 kcal or more than target + 20 %. Future LLM layer only emits `{food_item_id, quantity, unit}` proposals.

---

## 7. Training system

### 7.1 Scheduling

- `schedule_rule` rows: Mon→Upper A, Tue→Lower A, Thu→Upper B, Fri→Lower B, preferred 09:30.
- `planned_workout` instances are **materialized lazily** for the next 14 days when the Today/Train screen loads (idempotent upsert on `(user_id, planned_date, template_id)`), with the seeded first-week override: Tue 17 Nov Upper A, Thu 19 Lower A, Fri 20 Upper B, Sat 21 Lower B; normal rules from Mon 23 Nov 2026.
- **Move workout**: updates `planned_date`/`planned_time`, keeps the row id, sets `status = moved`, stores `original_date`, re-sorts the week; never counts as missed. Variants `full|short|home` pick which `template_exercise.is_main` rows are shown.
- Adherence = `planned_workout` rows with `status = completed` ÷ planned rows per week; rest days and sauna/wellness logs are never counted as sessions.

### 7.2 Active workout logging

Start = `workout_session` created from the planned row with the template version pinned, `program_phase` applied (intro: `working_sets = 2`, RIR target 2–3). Each exercise row is prefilled from `lastComparableSets()` or planned targets. Tapping ✓ on a prefilled set saves immediately via server action with `client_id` (UUID generated on the client); UI shows `pending → saved → failed (retry)` per set. Warm-up sets are `set_type = warmup`. Rest timer: Web Audio chime (unlocked on first tap, iOS has no vibration [verified]) + Wake Lock (iOS 16.4+/18.4 in Home Screen apps [verified]).

### 7.3 Exercise library and media (verified)

- **free-exercise-db** (Unlicense/public domain, 876 exercises, 2 JPG frames each, self-hosting explicitly allowed; updated 2026-09) → copy the ~25 needed exercises' JSON + images into `public/exercise-media` at seed time.
- **wger** (CC-BY-SA 3.0/4.0 per record, 638 German translations, public read API) → German aliases stored with `license`/`license_author` per alias; credits screen in Settings.
- Optional **Everkinetic** SVG line art (CC-BY-SA 4.0) if the JPGs look dated.
- Rejected: MuscleWiki (no self-hosting), ExerciseDB ($199, no redistribution; unnecessary).
- Equipment at John Reed Schwedenplatz is **unknown**; every seeded exercise lists machine/dumbbell/cable substitutions and `exercise_setting.available_loads_kg` is owner-configurable (defaults: dumbbells 1 kg steps to 10 kg then 2 kg; machines 2.5/5 kg; "unknown" allowed).

### 7.4 Progressive overload (pseudocode, `features/training/domain/progression.ts`)

```
suggestNext(exercise, history, settings, phase, checkin?) -> Suggestion | null

  prior = latest finished session containing exercise with same equipment & unit, working sets only, completed = true
  if none: return { kind: "start_light", text: "First session: pick a weight you can do for the top of the rep range with 2–3 reps in reserve." }

  sets = prior.workingSets
  topReached = every(sets, s => s.reps >= rep_max)
  belowRange = some(sets, s => s.reps < rep_min)
  rirOk      = every(sets, s => s.rir == null || s.rir >= 1)       // null RIR ⇒ treated as unknown, not as failure
  formOk     = every(sets, s => s.form_quality != "poor") && !prior.pain_flag
  recoveryOk = checkin == null || (checkin.soreness <= 3 && checkin.energy >= 2)

  if prior.pain_flag:                       return hold(sets, "Pain was flagged last time; keep the load and focus on comfort.")
  if !formOk || !recoveryOk:                return hold(sets, "Hold the weight until form/recovery feel good.")
  if belowRange:                            return hold_or_reduce(sets, step(settings, -1), "Some sets were below the rep range.")
  if topReached && rirOk:
       next = nextAvailableLoad(settings, sets.weight)          // from available_loads_kg or increment_kg; null if unknown
       if next == null:                     return hold(sets, "Reached the top of the range — use the next available weight if there is one.")
       return { kind: "increase", weight: next, text: `Last time: ${fmt(sets)} with ${rir} reps in reserve. Consider ${next} kg if available.` }
  return hold(sets, "Keep the weight and aim for more reps in the range.")

Rules: phase.intro ⇒ never suggest an increase in the first 2 weeks; suggestions are labelled "suggestion", never auto-applied, never modify logged data; machine loads are not treated as equivalent across machines (equipment key includes exercise id, not just pattern).
```

Scenario E check: 2×12 at 8 kg, RIR 2, dumbbells available [8, 9, 10] → "Consider 9 kg"; if `available_loads_kg` unknown → hold with hint; never 12 kg.

---

## 8. Privacy & security model (single owner)

- **Auth**: Better Auth session cookies: `HttpOnly`, `Secure`, `SameSite=Lax`, 30-day expiry with sliding refresh, revocable from Settings ("sign out everywhere"). Email + password (scrypt) with `disableSignUp: true`; passkey enrolment after first login; optional TOTP later. Built-in rate limiting (login 3/10 s) with DB storage; `proxy.ts` redirects unauthenticated page loads; **every** server action, route handler and page calls `requireOwner()` (throws 401/403) — client guards are cosmetic.
- Owner identity pinned by `OWNER_USER_ID` env; `requireOwner()` rejects any other user even if one somehow exists.
- All queries filter by `user_id` from the session; a Vitest integration suite asserts each query builder includes the owner predicate. Optional later hardening: Postgres RLS with `SET LOCAL app.user_id`.
- Secrets only in Vercel env + local `.env.local` (gitignored); `.env.example` documents `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `OWNER_USER_ID`, `USDA_API_KEY`, `OFF_CONTACT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- Headers via `next.config.ts`: CSP (self + fonts), `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options`, `Permissions-Policy` (camera self), HSTS; authenticated responses `Cache-Control: private, no-store`; SW never caches `/api` or HTML.
- Logging: Vercel logs only action name + duration + error class; no food names, weights or tokens. Error tracking (optional Sentry free) with PII scrubbing.
- Data ownership: `/api/export` (JSON + CSV zip, authenticated), "Delete all my data" action with typed confirmation; `OPERATIONS.md` documents Neon ownership, 6 h PITR limit, weekly `pg_dump` to local disk (script) and a tested restore drill.
- Dependency scanning: `pnpm audit` in CI + Dependabot.

---

## 9. PWA / iOS limitations and mitigations (verified against WebKit/Apple docs)

| Capability | iOS status | Mitigation |
|---|---|---|
| Installed web app | iOS 26+: every Home Screen site opens as a web app; manifest icons used (keep 180 px `apple-touch-icon`); `apple-touch-startup-image` is the only splash mechanism | Ship manifest + apple meta tags; a single dark splash set for current iPhone sizes |
| Safe areas / status bar | `viewport-fit=cover` + `env(safe-area-inset-*)`; **open WebKit bug 301994** (status bar glitch in 26.x/27.x) | Opaque status-bar colour matching the header; don't rely on edge-to-edge painting |
| Storage persistence | Home Screen apps exempt from the 7-day ITP purge; call `navigator.storage.persist()` | Call on first launch; keep IndexedDB snapshot small |
| Background Sync / Periodic Sync | Not supported | Sync queue flushes on foreground/visibility change only |
| Web Push | iOS 16.4+ Home Screen apps only; permission from a tap; 3 silent pushes ⇒ subscription revoked; no `pushsubscriptionchange` event; declarative push on 18.4+ | Phase 5; always `event.waitUntil(showNotification())`; server records failures and asks to re-subscribe in app; prefer declarative payload with SW fallback; frequency cap + quiet hours enforced server-side |
| Scheduling pushes | Vercel Hobby legacy cron ≥ daily (±59 min); Schedules beta ≥ 15 min | Daily cron computes next 24 h of reminders; delivery jitter is acceptable for "morning reminder"; exact-minute reminders are not promised |
| Vibration | Not supported | Audio chime + visual flash |
| Wake Lock | iOS 16.4 (18.4 in Home Screen apps) | Use during active workout |
| BarcodeDetector | Flag-only, broken | zxing-js with `getUserMedia` (works in standalone since 13.4) — later phase |
| Passkeys in standalone | Works in Safari; standalone behaviour **[unverified]** by Apple docs, a forum report of flaky prompts | Keep password login as fallback; test on device in Phase 1 gate |
| Cache leakage | n/a | Network-only for HTML/API; SW caches only `/_next/static`, icons, exercise media |

---

## 10. Screen map and UI design concept

**Tabs:** Today · Food · Train · Progress · Settings, plus a centre Quick Add sheet (Log food / Log weight / Start workout / Log water).

| Screen | Key content | Primary action |
|---|---|---|
| Today | greeting + date + "Upper A today" card with Start; protein ring (primary), kcal/carbs/fat bars with consumed / target / remaining or "X over"; one recommendation; quick-log favorites; entries grouped by meal slot; week strip (planned/done/moved); optional check-in | Start workout (1 tap), Add food (1 tap) |
| Food › Diary | date picker (swipe days), meal slots, per-entry edit/delete/duplicate, day totals footer | Add |
| Food › Add | tabs Recent / Favorites / Meals / Search; quantity sheet; provenance badge (USDA · OFF · custom · estimate) | Save |
| Food › Saved meals & shakes | editable recipes with computed totals | Log ×1 / ×2 |
| Train › Plan | this week, upcoming, Move / Short version / Skip; templates editor (reorder, substitute, sets/reps) | Start |
| Train › Active | sticky header (elapsed, progress, rest timer), exercise cards with image, cues, last performance, suggestion with reason, set rows (kg / reps / RIR / ✓), add/remove set, pain flag, notes | Complete set |
| Train › History | sessions list, per-exercise history | |
| Progress | weight trend (4/8/12 w), per-exercise strength chart, 7/30-day nutrition, monthly calendar, milestones (4/16/30 sessions) | Log weight |
| Settings | profile, goals (versions), schedule rules, exercise loads/increments, notifications, passkeys/sessions, export, delete data, credits/attribution | |
| Onboarding (first login) | profile → activity & rate → estimated goals (editable) → schedule confirm → done | |

**Visual direction** (tokens in `styles/tokens.css` via `@theme`, dark-first with full light mode):

- Surfaces `--color-bg oklch(0.17 0.02 260)` (charcoal-navy), `--color-surface oklch(0.22 0.02 260)`, raised `0.26`; text warm off-white `oklch(0.95 0.01 80)`; muted `0.72`.
- Accent progress `--color-accent oklch(0.72 0.14 160)` (emerald/sage); achievement `--color-gold oklch(0.82 0.11 85)`; warning amber; over-target uses an outline pattern + label, not colour alone.
- Type: Inter or Geist for UI, tabular-nums for all metrics; numeric hierarchy 32/20/15/13.
- Spacing 4-pt grid, cards radius 16, 44 px minimum targets, bottom tab bar with `env(safe-area-inset-bottom)`.
- Motion: 150–200 ms ease-out, ring fill animates once; `prefers-reduced-motion` disables.
- Component inventory: TabBar, QuickAddSheet, MetricRing, MacroBar, WorkoutCard, EntryRow, QuantitySheet, ProvenanceBadge, ExerciseCard, SetRow, RestTimer, WeekStrip, Chart wrappers, EmptyState, SyncStatusPill, Toast.

Design workflow: Fabo is not available in this session. Per the owner's decision (Q4), no separate preview route; real screens are built from these tokens and reviewed on the iPhone at each phase gate.

---

## 11. Milestones, estimates, dependencies and test gates

Estimates are focused working sessions (≈ 2–3 h each).

| Phase | Scope | Est. | Depends on | Gate (must pass) |
|---|---|---|---|---|
| **0 Docs** | Commit this plan as `docs/IMPLEMENTATION_PLAN.md` + 5 ADRs + `.env.example` | 1 | approval | — |
| **1 Foundation** | `git init`, pnpm, Next 16.4 scaffold in place, Tailwind tokens, shadcn base, tab layout with safe areas, manifest + icons + SW shell; Neon project (dev + prod branches), Drizzle schema v1 (auth + profile + goals), migrations; Better Auth (password, passkey, rate limit, sessions), `proxy.ts`, `requireOwner()`; provision script; onboarding + goals; CI (typecheck, lint, vitest, playwright smoke); deploy to Vercel | 6–8 | Neon + Vercel accounts, USDA key not yet needed | Owner logs in on iPhone with password, enrols a passkey, installs PWA, launches standalone; unauthenticated requests to a protected action/page return 401/redirect (Scenario H, I); DST unit tests green |
| **2 Nutrition MVP** | food_item/serving/entry schema; USDA + OFF adapters with cache, rate limits, timeouts; seeded staples; search + quantity sheet + preview; diary with edit/delete/duplicate; favorites; saved meals and shakes; totals/remaining/over; day navigation; export JSON/CSV | 8–10 | Phase 1, USDA key, OFF contact | Scenarios A, B, C pass in Playwright; unit tests for portions, totals, NULL handling, goal versions; a full day logged on the phone |
| **3 Training MVP** | exercise seed (free-exercise-db + wger aliases) + media; templates, program phase, schedule rules, planned_workout materialization + first-week override; Move/short/skip; active workout with prefill, per-set idempotent saves, sync pills, warm-ups, rest timer, wake lock; history; backfill a past session | 8–10 | Phase 1 | Scenarios D, F pass; sets persist with duplicate-submit test; workout completed entirely on phone |
| **4 Coaching & progress** | progression engine + explanations; weight log + trend; strength charts; 7/30-day nutrition; calendar; milestones; deterministic recommendations; daily check-in; exercise load settings | 6–8 | Phases 2–3 | Scenario E + refusal cases (pain, poor form, below range, unknown loads, intro phase) unit-tested; charts lazy-loaded; Today bundle budget ≤ 150 kB JS |
| **5 Resilience & polish** | in-app reminders + preferences; Web Push (VAPID, declarative + SW fallback) with daily cron scheduler; IndexedDB today-snapshot offline view (read-only, per Q1); a11y audit (VoiceOver, contrast, reduced motion); security headers review; backup/restore drill; perf pass | 6–8 | Phases 1–4, iOS device | Push received on installed PWA; Scenario G reinterpreted for online-first: a set completed while offline shows "not saved, retry" and never duplicates on retry; Lighthouse PWA + a11y ≥ 90; restore drill documented; 2+ weeks real use |

Total ≈ 35–45 sessions. Each phase ends with `pnpm check` (typecheck + lint + unit + e2e) actually run, and a short changelog entry; no claims without output.

---

## 12. Verification strategy

- **Unit (Vitest):** `features/*/domain` — portion conversions, scaling with NULLs, totals/remaining/over, goal lookup by date, DST boundaries (Vienna), progression matrix (≥ 20 cases), schedule materialization/move/first-week override, provider normalizers against recorded fixtures (USDA 1008 vs 2047, OFF missing fields).
- **Integration (Vitest + Neon dev branch):** auth guard on every action (reflection test over an exported action registry), owner predicate on every query, CRUD + idempotency for entries/sets, migrations apply cleanly from empty and constraints reject bad rows, provider timeouts/rate limits.
- **E2E (Playwright, iPhone 15 viewport, `next build && next start`):** login/logout, passkey fallback path, three eggs → four, shake ×2, Upper A session, progression view, move workout, progress navigation, export, direct unauthenticated API calls fail, manifest/installability.
- **Manual on device:** install, standalone launch, passkey prompt, rest-timer audio, push permission, status-bar rendering (bug 301994).

---

## 13. Risks, trade-offs and open items

| Risk | Impact | Mitigation |
|---|---|---|
| Passkeys flaky in iOS standalone mode [unverified] | login friction | password + optional TOTP fallback; test in Phase 1 gate |
| Neon cold start ~300 ms after 5 min idle | first tap slightly slow | HTTP driver, small queries, optimistic UI |
| Neon 6 h PITR window on Free | data-loss window | weekly `pg_dump` script + restore drill; Launch tier if ever needed |
| Vercel Hobby cron ≥ daily / Schedules ≥ 15 min | reminder timing imprecise | daily batch computes reminders; communicate "around 09:00" |
| iOS push revocation after 3 silent pushes, no change event | silent reminder loss | always show a notification; track failures; in-app re-subscribe prompt |
| OFF data quality / rate limits | wrong branded values, 429s | provenance badge, editable snapshot, server rate limiter, cache |
| USDA Foundation lacks nutrient 1008 | zero/missing kcal | normalizer fallback 2047 → computed, tested |
| BLS download URL / Swiss API docs unconfirmed | EU import delayed | optional; Phase 2 stretch |
| Gym equipment unknown | wrong exercises | substitutions + "unknown" loads; owner edits after first visit |
| First session is tomorrow | app not ready | backfill support; program start date editable |
| Hobby plan is personal-use only | plan change if ever shared | documented; single owner by design |
| Drizzle 1.0 RC churn | migration friction | pin 0.45.x; upgrade in a dedicated PR later |

Monthly cost estimate: **€0** (Vercel Hobby + Neon Free + USDA/OFF free). Upgrade thresholds: Neon Launch (pay-as-you-go, longer PITR) if storage > 1 GB or history matters; Vercel Pro ($20/mo) only if per-minute cron or commercial use is needed.

---

## 14. Owner decisions (answered 2026-11-16)

- **Q1 Offline writes:** **Online-first** with idempotent retries and honest "not saved" states; read-only offline view of today. Queued offline writes are out of scope unless revisited in Phase 5.
- **Q2 Login:** **Password + passkey**; password remains the fallback.
- **Q3 Food data:** **USDA + Open Food Facts** plus seeded staples. BLS 4.0 import is an optional later task.
- **Q4 Design sign-off:** **Skip the preview route**; build real screens directly from the tokens in §10 and iterate visually. (Phase 1 scope drops the `/design` route.)

Non-blocking assumptions: Vienna timezone fixed in profile but editable; metric only in v1; English UI with i18n-ready message files; age and sex for the formula are asked at onboarding (not assumed); progress photos deferred; sauna logged as wellness only.

## 15. First actions after approval

1. Create `docs/IMPLEMENTATION_PLAN.md` (this document), ADRs 0001–0005, `docs/OPERATIONS.md`, `docs/CREDITS.md`, `.env.example`.
2. Ask the owner to create (not share credentials for) a Neon project and a Vercel project, and obtain a USDA API key; env values are set in Vercel and `.env.local` by the owner.
3. Start Phase 1.
