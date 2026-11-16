# Changelog

## Phase 1 — Secure working foundation (2026-11-16, in progress)

Done in code:
- Next.js 16.4 (App Router, Turbopack) scaffolded in place with TypeScript strict, Tailwind 4 design tokens (dark-first, light supported), security headers, typed routes.
- Drizzle schema v1: Better Auth tables (user, session, account, verification, passkey, rate_limit) plus `profile`, `goal_version` (effective-dated), `body_measurement`. Migration `drizzle/0000_*.sql` generated.
- Better Auth: email + password (sign-up disabled), passkeys, database-backed rate limiting, 30-day sessions, `proxy.ts` cookie guard, `requireOwner()` data-access guard with `OWNER_USER_ID` pinning.
- Screens: login (password + passkey), onboarding (profile → estimated targets, editable), Today, Food/Train/Progress placeholders, Settings (profile, goal versions, passkeys, sign out everywhere).
- PWA: manifest, icons (192/512/maskable/apple-touch), hand-written service worker (static assets only, never HTML/API), iOS install hint, storage persistence request.
- Scripts: `owner:provision`, `auth:schema`, `icons`, `db:generate`, `db:migrate`. CI workflow (typecheck, lint, unit tests, build).
- Tests: Vienna date boundaries across both 2026/2027 DST switches, goal estimation, Playwright smoke (auth guard, manifest).

Owner steps remaining for the Phase 1 gate (see docs/OPERATIONS.md):
1. Create the Neon project (dev + main branches) and the Vercel project linked to this repository.
2. Set env vars (see `.env.example`), run `pnpm db:migrate` against dev then production, run `pnpm owner:provision`, set `OWNER_USER_ID`.
3. Deploy, sign in on the iPhone, add the app to the Home Screen, enrol a passkey, confirm standalone launch.

## Phase 0 — Discovery (2026-11-16)

- Repository inspected (empty). Research against official docs for Next.js, Tailwind, Drizzle, Neon, Better Auth, Serwist, iOS PWA capabilities, USDA / Open Food Facts / EU food tables, exercise media licences.
- `docs/IMPLEMENTATION_PLAN.md` and ADRs 0001–0005 approved by the owner.
