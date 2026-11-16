# Nutritional Counter

Private, mobile-first, installable web app (PWA) for one owner: nutrition diary, four-day upper/lower strength program, recovery and long-term progress. Built with Next.js 16, Tailwind CSS 4, Drizzle ORM on Neon Postgres and Better Auth, deployed on Vercel.

- Product brief, architecture and phased plan: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
- Decisions: [docs/adr](docs/adr)
- Running it: [docs/OPERATIONS.md](docs/OPERATIONS.md)
- Attributions: [docs/CREDITS.md](docs/CREDITS.md)

## Development

```
pnpm install
cp .env.example .env.local   # fill in Neon dev branch URL and auth secret
pnpm db:migrate              # apply migrations
pnpm owner:provision         # one-time owner account (prompts on the terminal)
pnpm dev
```

Checks: `pnpm check` runs typecheck, lint and unit tests. `pnpm test:e2e` runs Playwright against a production build.

This app is a tracking and educational tool, not a medical device.
