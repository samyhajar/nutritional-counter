# ADR 0001 — Hosting and database: Vercel Hobby + Neon Postgres

Date: 2026-11-16 · Status: Accepted

## Context

Single-owner private PWA. Vercel is the chosen host, but Vercel provides no persistent storage: the function filesystem is ephemeral and Vercel Postgres was retired (existing stores moved to Neon in Dec 2024; new projects use Marketplace providers). Private nutrition and workout history must never live only in localStorage or in SQLite on the host.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Vercel + Neon + Drizzle + Better Auth | Postgres with branches, SQL migrations, scale-to-zero, permanent free tier, no auth vendor | ~300 ms cold start after 5 min idle; 6 h point-in-time history on Free |
| Vercel + Supabase Postgres + Supabase Auth | Integrated auth + DB | Free projects pause after 7 days of inactivity; auth coupled to the vendor |
| Vercel + managed Postgres + managed auth vendor (Clerk, Auth0) | Strong auth primitives | Extra vendor and recurring cost for one user |

## Decision

Vercel Hobby (personal, non-commercial use is permitted by the terms) + Neon Postgres Free + Drizzle ORM 0.45.x using the neon-http driver with `db.batch()` for atomic multi-statement writes. The neon-serverless Pool is used only by bulk import scripts.

## Consequences

- Weekly logical backups (`scripts/backup.*`) because Neon Free keeps only 6 h of history; see docs/OPERATIONS.md.
- Migrations run explicitly from a developer machine or CI, never on every deploy.
- Upgrade path: Neon Launch (pay-as-you-go) for longer history; Vercel Pro only if per-minute cron or commercial use becomes necessary.

## Sources (read 2026-11-16)

vercel.com/legal/terms §4 · vercel.com/docs/plans/hobby · vercel.com/docs/postgres · neon.com/pricing · neon.com/docs/introduction/scale-to-zero · neon.com/docs/postgres/backup-restore/history-window · orm.drizzle.team/docs/connect-neon · supabase.com/docs/guides/platform/free-project-pausing
