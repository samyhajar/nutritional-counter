# Changelog

## The full exercise catalog (2026-11-19)

- The library grew from the 65 curated program exercises to 873: the rest of free-exercise-db (public domain) was imported into the shared `exercise` table by `pnpm exercises:import` (`scripts/import-exercise-catalog.ts`, idempotent; run against `production` on 2026-11-19, 808 rows added). Imported exercises have no cues or translations, so they show the English name and the source instructions; their two frames load from the source on GitHub.
- Library: a search box (name in any language, case and accents ignored) and two chip rows, equipment (machines, cables, free weights, no equipment, bands and other) and muscle group, turn the page into one list of 40 at a time with "Show more". Unfiltered it still shows the curated exercises by muscle group, each group with a way into its full catalog.
- Tapping an exercise picture opens a viewer: the two frames loop like a short clip with the instructions underneath.
- Replacing an exercise in a workout or a template only offers exercises of the same muscle group; a template adds exercises from the library.
- Pure catalog rules (equipment mapping, slugs, load steps, filters, search) in `src/features/training/domain/catalog.ts` with 6 unit tests.

## Reminders by push notification (2026-11-19)

- Settings › Reminders: breakfast, lunch and dinner at a chosen time each (only while that meal is still empty), a workout reminder on training days a chosen number of minutes before the planned time (not once the session is running or done), an evening check when nothing was logged, quiet hours and a daily cap. Tables `notification_preference`, `push_subscription`, `notification_log` (migration `0007`).
- "Turn on reminders on this device" asks for permission, subscribes the device with Web Push (VAPID) and stores the subscription; "Send a test notification" proves the path. On iPhone this needs the app on the Home Screen (iOS 16.4+). Every push shows a notification (`public/sw.js`), which keeps iOS from revoking the subscription; a gone endpoint or five failures in a row drops the device.
- The tick: `POST /api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>` works out each user's local time (profile timezone), sends what is due within the last 20 minutes and logs it, so it is idempotent. A Neon Function (`neon/reminders/index.ts`, slug `reminders`) relays a 15-minute Function Trigger to it; Vercel's daily cron (`vercel.json`) is the fallback, since the Hobby plan allows no more. Reminders are therefore "around" the chosen time.
- Pure scheduling rules in `src/features/notifications/domain/reminders.ts` with 8 unit tests (window, quiet hours across midnight, cap, done-state checks).

## One system for every screen (2026-11-19)

- The whole app restyled on one dealt system (tasteskill 2.5): Urbanist, a tinted ground with white cards, one blue accent (white-link-blue palette; the dark theme has its own blue), round radius, one button pair, 44px tap targets, nothing under 13px, no shadows or blur. Tokens and component classes live in `src/app/globals.css`.
- Macros carry one colour each (protein, energy, carbs, fat) on the ring, the bars and the portion preview; the sets were validated for colour-blind separation and contrast on both card surfaces.
- Settings › Appearance: System, Light or Dark, stored in the `nc.theme` cookie and rendered by the server (no flash). New app icon (arc mark on the action blue).
- Pills never widen their container (labels clip); Today's actions stack; the exercise thumbnails wrap instead of scrolling sideways.

## Passwords without email (2026-11-17)

- The app never sends email: registration needs no verification and there is no self-service reset. The login screen now says so and points people to the person who runs the app.
- `pnpm user:reset-password --email …` sets a random four-word temporary password, prints it once and signs the account out everywhere (`scripts/reset-password.ts`, via Better Auth's own hashing).
- Settings › Security gained "Change password" (current, new, repeat; 12+ characters), which also signs out other devices. Playwright `password.spec.ts` changes the password, signs in with the new one and restores it.

## Daily check-in and suggestions (2026-11-17)

- Today asks for a 30-second check-in: energy, soreness and sleep quality on 1-5 pills plus hours slept (`daily_checkin`, migration `0006`, one row per day, editable). Low recovery (soreness 4-5 or energy 1) makes every suggestion in that day's workout hold the load (`suggest.recovery`), as the plan intended.
- Today shows at most one deterministic suggestion (`src/features/nutrition/domain/recommendations.ts`, priority order): low recovery before a workout; little logged by mid-afternoon ("not logged is not the same as not eaten"); a protein gap with calorie headroom, offering the most protein-dense saved meal with a one-tap log; calories on target but protein short; well over target (neutral wording); tomorrow's workout prep in the evening. No rule ever advises eating less than the target or pushing loads.
- Progress gained a Recovery card: check-ins and average energy, soreness, sleep quality and hours over the last 7 days.
- Tests: 12 unit tests for the rules and recovery maths; Playwright `checkin.spec.ts` saves a low-recovery check-in, sees it on Today and Progress, then replaces it.

## Progress tab (Phase 4) (2026-11-17)

- Body weight: log a weight for any day from the Progress tab; hero value, 7-day trend line over the measurements (4/8/12-week range), weekly rate of change from a least-squares fit over the last 4 weeks, and a value table.
- Strength per exercise: pick any exercise with completed working sets; chart of the estimated one-rep max (Epley) per finished session, plus the last five sessions with best set.
- Nutrition adherence: last 7 and last 30 days: days logged, average kcal and protein on logged days, days with protein target reached and calories within 10 % of target (unlogged days are never counted as zero); 30-day calories-per-day columns with the target line.
- Training consistency: the last 8 weeks as planned-vs-done rows, week streak, total finished workouts and the next milestone (4/16/30/50/100).
- Charts are hand-drawn SVG (no chart library in the bundle), single hue, with a tap/hover tooltip and a table view; the plot area stays left-to-right in Arabic.
- Domain: `src/features/progress/domain/trend.ts` (rolling average, weekly rate, Epley, nutrition summary, training weeks, milestones, axis ticks) with 14 unit tests; Playwright `progress.spec.ts` finishes a workout, logs weights and checks the cards.

## Faster taps (2026-11-17)

- Vercel functions now run in Frankfurt (`vercel.json` → `regions: ["fra1"]`), next to the Neon database (eu-central-1). Before, every query crossed the Atlantic from Washington (iad1): about 100 ms per round trip, 6–20 round trips per screen.
- `src/app/(app)/loading.tsx` (and one for onboarding): a prefetched skeleton. Dynamic routes are never prefetched without a loading boundary, so every tab tap used to block on the full server render. Guarded by `tests/e2e/navigation.spec.ts`.
- Session, profile and locale lookups are deduplicated per request with React `cache()`; the app layout and the page used to each validate the session and read the profile.
- Query waterfalls flattened: Today and Train run all reads concurrently (the planned-week upsert only gates the planned range); the live-workout screen fetches last performances for all exercises in two queries (`DISTINCT ON`) instead of two per exercise, sets and substitutions in parallel; planned range joins its session; saved meals fetch items and servings in parallel.
- The Arabic font is no longer preloaded on every page for every language.
- `scripts/measure-pages.ts` times authenticated screens against a deployment (see OPERATIONS → Performance).

## Three languages and the exercise library (2026-11-17)

- UI in English, German and Arabic (right-to-left layout, Noto Sans Arabic). Switcher on the login and register pages and in Settings; the choice is stored in a cookie and on the profile, synced at sign-in. Dates follow the language (date-fns locales).
- Every screen, form label, validation message, progression suggestion, muscle, equipment and weekday is translated (`src/lib/i18n/messages/{en,de,ar}.ts`, one flat key space; a unit test enforces that German and Arabic cover every key with the same placeholders).
- Exercises carry German and Arabic names, cues and mistakes (`exercise.i18n`, migration `0005`; source text in `src/features/training/seed/exercise-i18n.ts`). The long free-exercise-db instructions stay English and are labelled as such.
- Library grew from 25 to 65 exercises (chest, back, shoulders, arms, legs, core) with images; new "What to train" screen at `/train/library` grouped by muscle group with one-tap "Add to <workout>". Timed holds (plank, side plank) are added as 30–45 s.
- Food names show German in the German UI (Swiss table), English otherwise; Arabic search words (دجاج, أرز, بيض, حليب, …) map to the catalog, with the definite article stripped. Diary snapshots are stored in the language used when logging.
- Progression engine returns message keys with parameters instead of English sentences.
- Tests: i18n catalog completeness, interpolation, Accept-Language negotiation, exercise localization fallback, Arabic search; Playwright `i18n.spec.ts` switches the login page to German and Arabic (RTL) and back.

## Multi-account registration (2026-11-17)

- `/register`: invite-code registration (name, email, password, code). Open only while `REGISTRATION_INVITE_CODE` is set; the public auth handler keeps sign-up disabled and the server action uses a separate sign-up-enabled Better Auth instance. Login page links to it.
- Auth guard `requireOwner()` → `requireUser()`; `OWNER_USER_ID` no longer pins the app to one account (health check no longer requires it).
- Migrations `0003`/`0004`: `workout_template.user_id` (unique per user + code), `exercise_setting` (per-user increment/rest/note), `food_item.owner_id` for custom foods, `food_item_stat` (per-user favorites, use counts, recents); the old global favorite/use columns were backfilled to the first account and dropped.
- New accounts get their own copy of the four-day program at registration (`seedUserProgram`), weekly rules from that day, two intro weeks.
- Settings → Training week: pick a workout (or rest) per weekday and a usual time; applies from today, closes the old rules, re-plans untouched future sessions. Train shows the current week pattern.
- Exercise settings (increment, rest, note) are per account; the shared library is never modified from the app.
- Food: search, recents, favorites and barcode lookups are per account; custom foods are visible only to their creator.
- Tests: `parseScheduleForm` unit tests; Playwright `registration.spec.ts` (wrong code rejected, registration → onboarding → own plan, schedule change, per-account favorites).

## Phase 2 + 3 — Food diary and training (2026-11-16/17)

Training (deployed):
- Schema and migration `0001`: exercise library, templates, weekly rules, planned workouts, sessions, exercises, sets.
- Owner's split: Monday Lower A, Tuesday Upper A, Wednesday rest, Thursday Lower B, Friday Upper B; first week seeded from Tue 17 Nov 2026; two working sets per exercise until 30 Nov.
- 25 exercises from free-exercise-db (public domain) with German names, cues, substitutions and two image frames each.
- Screens: Train overview with week view and adherence, planned workout (move / skip / short version), active session with per-set idempotent saves, suggestions with explanations, rest timer with chime and wake lock, template editor, exercise detail with history and increment settings, session history, log a past session. Today shows the day's workout and a week strip.

Food:
- Schema and migration `0002`: food catalog with provenance, servings, diary entries with nutrient snapshots, saved meals.
- Generic foods: Swiss Food Composition Database V 7.1 imported (1,216 foods, English + German names, raw/cooked variants). Branded: Open Food Facts search (Austria first) and barcode lookup, cached on use.
- Seeded servings for staples, a labelled generic whey estimate, and four meal/shake templates.
- Screens: diary by day with protein ring and macro bars (remaining / over), add food (search, favorites, recent, barcode, label entry), portion screen with live preview, entry edit/duplicate/delete, saved meals (log, save a slot as a meal). Today shows consumed vs. targets and a one-tap shake.
- Tests: nutrient arithmetic (Scenario A), Playwright food flow (three eggs → four → delete, shake twice, raw vs cooked rice).

## Phase 1 — Secure working foundation (2026-11-16, in progress)

Done in code:
- Next.js 16.4 (App Router, Turbopack) scaffolded in place with TypeScript strict, Tailwind 4 design tokens (dark-first, light supported), security headers, typed routes.
- Drizzle schema v1: Better Auth tables (user, session, account, verification, passkey, rate_limit) plus `profile`, `goal_version` (effective-dated), `body_measurement`. Migration `drizzle/0000_*.sql` generated.
- Better Auth: email + password (sign-up disabled), passkeys, database-backed rate limiting, 30-day sessions, `proxy.ts` cookie guard, `requireOwner()` data-access guard with `OWNER_USER_ID` pinning.
- Screens: login (password + passkey), onboarding (profile → estimated targets, editable), Today, Food/Train/Progress placeholders, Settings (profile, goal versions, passkeys, sign out everywhere).
- PWA: manifest, icons (192/512/maskable/apple-touch), hand-written service worker (static assets only, never HTML/API), iOS install hint, storage persistence request.
- Scripts: `owner:provision`, `auth:schema`, `icons`, `db:generate`, `db:migrate`. CI workflow (typecheck, lint, unit tests, build).
- Tests: Vienna date boundaries across both 2026/2027 DST switches, goal estimation, Playwright smoke (auth guard, manifest).

Neon wiring (2026-11-16, later the same day):
- Repo linked to Neon project `nutrition-counter` (`falling-river-95717061`, eu-central-1) via the Neon CLI; `neon.ts` policy committed; migration `0000` applied to `production`; migrations now run over `DATABASE_URL_UNPOOLED`.
- Verified end to end against the real database with a throwaway account (removed afterwards): login → onboarding → estimated targets → Today → new goal version in Settings → sign out. Playwright `owner-flow.spec.ts` encodes this and runs whenever `E2E_OWNER_EMAIL`/`E2E_OWNER_PASSWORD` are supplied.
- Fixed: server-actions module exported a non-async value, which crashed form submissions at runtime.

Owner steps remaining for the Phase 1 gate (see docs/OPERATIONS.md):
1. In Vercel: confirm the Neon integration (sets `DATABASE_URL*`), add `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (the deployment URL) and, after provisioning, `OWNER_USER_ID`.
2. Run `pnpm owner:provision` locally (interactive) against production, then set `OWNER_USER_ID` in Vercel and `.env.local`.
3. Deploy, sign in on the iPhone, add the app to the Home Screen, enrol a passkey, confirm standalone launch.

## Phase 0 — Discovery (2026-11-16)

- Repository inspected (empty). Research against official docs for Next.js, Tailwind, Drizzle, Neon, Better Auth, Serwist, iOS PWA capabilities, USDA / Open Food Facts / EU food tables, exercise media licences.
- `docs/IMPLEMENTATION_PLAN.md` and ADRs 0001–0005 approved by the owner.
