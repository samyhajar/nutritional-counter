# Operations

## Accounts and ownership

| Service | Purpose | Plan | Owner action |
|---|---|---|---|
| Vercel | Hosting, previews, cron | Hobby (personal use) | Create project, link the Git repository, set environment variables |
| Neon | Postgres | Free | Project `nutrition-counter` (`falling-river-95717061`, aws-eu-central-1), default branch `production`. The repo is linked via `.neon` (git-ignored) and `neon.ts`; `neon env pull` writes the branch's connection strings into `.env.local` |
| USDA FoodData Central | Food search | Free API key | Sign up at fdc.nal.usda.gov/api-key-signup |
| Open Food Facts | Barcode lookup | None | Provide a contact string for the User-Agent header |

Never paste secrets into chat, issues or commits. Set them in Vercel (Production / Preview) and in a local `.env.local`.

## Environment variables

See `.env.example`. The Neon CLI manages the database variables:

```
neon login                      # once per machine (browser sign-in)
neon link --project-id falling-river-95717061 -y   # links this folder, pulls env for `production`
neon checkout dev --create      # optional: work on a dev branch; rewrites DATABASE_URL* in .env.local
neon env pull                   # refresh the linked branch's variables
```

`DATABASE_URL` (pooled) is what the app uses; `DATABASE_URL_UNPOOLED` is for migrations and dumps. Add `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `BETTER_AUTH_URL` yourself; the CLI never touches non-Neon keys.

Neon agent tooling: `neon init` installed the `neon-postgres@neon` Claude Code plugin at user level (`~/.claude/plugins`), which bundles the Neon skills and the Neon MCP server (`https://mcp.neon.tech/mcp`). Nothing Neon-specific is committed to the repo apart from `neon.ts`.

## Accounts

**Registration (friends):** set `REGISTRATION_INVITE_CODE` in Vercel (Production) to a long random value, e.g. `openssl rand -base64 24`, and redeploy. `/register` then accepts name, email, password (12+ characters) and that code; the new account gets its own copy of the training program and starts in onboarding. Rotate the code by changing the variable; remove it to close registration again (existing accounts keep working). `/api/health` reports `registration: open-with-invite | closed`.

**From the terminal:**

```
pnpm owner:provision            # interactive; --force when accounts already exist
```

Prompts for email, name and password, creates the user, seeds their program and prints the user id. Automation only: `OWNER_EMAIL=… OWNER_NAME=… OWNER_PASSWORD=… pnpm owner:provision --force` creates the user without prompts; the verification flow uses this with a throwaway account and removes it afterwards with `pnpm tsx scripts/remove-user.ts --email … --yes` (cascades to every row the account owns).

**No email is sent, ever.** Registration needs no verification mail and there is no self-service "forgot password". The login screen tells people to ask you. To reset a password:

```
pnpm user:reset-password --email someone@example.com
```

This sets a random four-word temporary password, prints it once, and signs the account out of every device. Pass it on through a channel you trust (in person, a message they already use) and ask them to change it under Settings › Security › Change password, which also signs out their other devices. `NEW_PASSWORD=… pnpm user:reset-password --email …` uses a password you choose instead (12+ characters, only in the environment of that one command). Run it against production by having `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env.local` point at the production branch (`neon env pull`), as for migrations.

What is shared between accounts: the exercise library (images, cues) and the food catalog (Swiss table, cached Open Food Facts products, the generic whey). Everything else (templates, weekly rules, sessions, diary, saved meals, custom foods, favorites, exercise increments/notes, goals) is per account.

## Languages

The UI ships in English, German and Arabic. All strings live in `src/lib/i18n/messages/*.ts`; adding a key to `en.ts` makes the typecheck fail until `de.ts` and `ar.ts` have it too. Exercise translations live in `src/features/training/seed/exercise-i18n.ts` and are written into `exercise.i18n` by `pnpm seed` (every curated program exercise must have an entry). The rest of the catalog, imported once with `pnpm exercises:import`, has no translations and shows English names in every language. Food names come from the Swiss table in English and German; Arabic users see English names but can search with Arabic words (`search-synonyms.ts`).

## Migrations

```
pnpm db:generate   # drizzle-kit generate, creates SQL in drizzle/
pnpm db:migrate    # applies pending migrations over DATABASE_URL_UNPOOLED
```

Review the generated SQL before applying. Migrations never run during a Vercel build. Apply to a `dev` branch first when the change is risky, then to `production` from a developer machine. Migrations `0000`–`0002` were applied to `production` on 2026-11-16, `0003`–`0005` (multi-account, exercise translations) on 2026-11-17.

## Reminders (Web Push)

Four Vercel variables (Production): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (a `mailto:` address) and `CRON_SECRET` (any long random string). Generate a VAPID pair with `node -e "console.log(require('web-push').generateVAPIDKeys())"`; keep the same values in `.env.local`. Without them Settings › Reminders says the server is not set up and the tick does nothing.

The tick is `POST /api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`; it answers with counts (users checked, sent, failed). Two callers: the Neon Function `reminders` (`neon/reminders/index.ts`, declared in `neon.ts`), invoked every 15 minutes by a Function Trigger on the production branch and given `APP_URL` and `CRON_SECRET` as its environment; and Vercel's daily cron from `vercel.json` as a fallback (the Hobby plan allows one run a day). Deploy or update the function with `neon deploy --env .env.local` (or `neon functions deploy reminders --src neon/reminders/index.ts --env APP_URL=… --env CRON_SECRET=…`); create the trigger once with the Neon CLI (`neon triggers create`) or the Neon MCP (`create_trigger`, type schedule, cron `*/15 * * * *`). Function logs: `neon logs query --branch production --source function --since 1h`.

Migration `0007` (notification tables) was applied to `production` on 2026-11-19.

## Backups and restore

- Neon Free keeps 6 hours of point-in-time history and one manual snapshot.
- Run `pnpm db:backup` weekly (wraps `pg_dump` into `backups/<date>.sql.gz`, which is git-ignored). Keep copies off the laptop.
- Restore drill (do once per quarter): create a Neon branch from `main`, `psql $BRANCH_URL < backups/<date>.sql`, run the app against the branch, confirm counts match. Document the date of the last drill below.

Last restore drill: not yet performed.

## Retention and deletion

- Soft-deleted food entries and saved meals are purged 30 days after deletion by a daily job.
- "Delete all my data" in Settings removes every owner-scoped row and sessions; the auth user remains so the owner can sign in again.
- Export: Settings → Export produces a zip with JSON and CSV for every table.

## Performance

- **Keep the function region next to the database.** `vercel.json` pins functions to `fra1` because Neon runs in `eu-central-1`. If the database ever moves, move this too. A Hobby project may select exactly one region; the dashboard equivalent is Settings → Functions → Function Regions. Check with `curl -sI https://nutritional-counter.vercel.app/api/health | grep -i x-vercel-id`: the second code is the function region.
- **Neon Free scales to zero after 5 minutes idle** (fixed on the Free plan). The first tap after a pause pays a few hundred milliseconds extra; that is expected, not a regression.
- **Every app screen must stay inside a loading boundary** (`src/app/(app)/loading.tsx`). Dynamic routes are not prefetched without one, so tab taps would block again. `tests/e2e/navigation.spec.ts` fails if the prefetch disappears.
- **No sequential awaits in pages.** `requireUserPage()` first (it is cached per request), then one `Promise.all` for everything else. Query helpers should return in at most two round trips.
- **Measure before and after:** `PROBE_EMAIL=… PROBE_PASSWORD=… pnpm tsx scripts/measure-pages.ts https://nutritional-counter.vercel.app [/path …]` prints three timings per screen (server time as seen from this machine). Use a throwaway account; the sign-in rate limit is 10 per minute per IP.
- Reference: `node_modules/next/dist/docs/01-app/02-guides/prefetching.md`, `…/instant-navigation.md`. Full Cache Components + Partial Prefetching adoption is the next step if screens still feel slow; it needs `cacheComponents: true` and `use cache: private` around cookie-dependent data.

## Monitoring

- Vercel function logs record action name, duration and error class only.
- Failed external calls (USDA, Open Food Facts, push) are counted per day and shown in Settings → Diagnostics.

## Cost

Current: €0/month. Upgrade triggers: Neon storage above 1 GB or need for longer history → Neon Launch. Per-minute reminders or commercial use → Vercel Pro.
