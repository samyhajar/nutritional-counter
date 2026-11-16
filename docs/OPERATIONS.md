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

## Owner provisioning (one time)

```
pnpm owner:provision
```

Prompts for email and password on the terminal, creates the single user, prints the user id. Put that id into `OWNER_USER_ID` in Vercel and `.env.local`. Then sign in from the iPhone and enrol a passkey under Settings → Security.

Automation only: `OWNER_EMAIL=… OWNER_NAME=… OWNER_PASSWORD=… pnpm owner:provision` creates the user without prompts; the verification flow uses this with a throwaway account and removes it afterwards with `pnpm tsx scripts/remove-user.ts --email … --yes`.

## Migrations

```
pnpm db:generate   # drizzle-kit generate, creates SQL in drizzle/
pnpm db:migrate    # applies pending migrations over DATABASE_URL_UNPOOLED
```

Review the generated SQL before applying. Migrations never run during a Vercel build. Apply to a `dev` branch first when the change is risky, then to `production` from a developer machine. Migration `0000` was applied to `production` on 2026-11-16.

## Backups and restore

- Neon Free keeps 6 hours of point-in-time history and one manual snapshot.
- Run `pnpm db:backup` weekly (wraps `pg_dump` into `backups/<date>.sql.gz`, which is git-ignored). Keep copies off the laptop.
- Restore drill (do once per quarter): create a Neon branch from `main`, `psql $BRANCH_URL < backups/<date>.sql`, run the app against the branch, confirm counts match. Document the date of the last drill below.

Last restore drill: not yet performed.

## Retention and deletion

- Soft-deleted food entries and saved meals are purged 30 days after deletion by a daily job.
- "Delete all my data" in Settings removes every owner-scoped row and sessions; the auth user remains so the owner can sign in again.
- Export: Settings → Export produces a zip with JSON and CSV for every table.

## Monitoring

- Vercel function logs record action name, duration and error class only.
- Failed external calls (USDA, Open Food Facts, push) are counted per day and shown in Settings → Diagnostics.

## Cost

Current: €0/month. Upgrade triggers: Neon storage above 1 GB or need for longer history → Neon Launch. Per-minute reminders or commercial use → Vercel Pro.
