# Operations

## Accounts and ownership

| Service | Purpose | Plan | Owner action |
|---|---|---|---|
| Vercel | Hosting, previews, cron | Hobby (personal use) | Create project, link the Git repository, set environment variables |
| Neon | Postgres | Free | Create project; create branches `main` (production) and `dev`; copy the pooled connection string per branch |
| USDA FoodData Central | Food search | Free API key | Sign up at fdc.nal.usda.gov/api-key-signup |
| Open Food Facts | Barcode lookup | None | Provide a contact string for the User-Agent header |

Never paste secrets into chat, issues or commits. Set them in Vercel (Production / Preview) and in a local `.env.local`.

## Environment variables

See `.env.example`. `DATABASE_URL` for local development points at the Neon `dev` branch, never at production.

## Owner provisioning (one time)

```
pnpm owner:provision
```

Prompts for email and password on the terminal, creates the single user, prints the user id. Put that id into `OWNER_USER_ID` in Vercel and `.env.local`. Then sign in from the iPhone and enrol a passkey under Settings → Security.

## Migrations

```
pnpm db:generate   # drizzle-kit generate, creates SQL in drizzle/
pnpm db:migrate    # applies pending migrations to DATABASE_URL
```

Review the generated SQL before applying. Migrations never run during a Vercel build. Apply to the `dev` branch first, then to production from a developer machine.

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
