# ADR 0002 — Authentication: Better Auth with password + passkeys, invite-only registration

Date: 2026-11-16 · Status: Accepted · Amended 2026-11-17 (multi-account)

## Context

One owner, no public registration, must work in an installed iOS web app. Auth.js (next-auth v5) is still beta and in security-only maintenance by the Better Auth team, who recommend Better Auth for new projects; its passkey support is marked experimental. Lucia was deprecated in March 2025.

## Decision

- `better-auth` 1.7.x with `emailAndPassword` (scrypt) and `disableSignUp: true`.
- `@better-auth/passkey` for Face ID / Touch ID after the first password login. Password remains the fallback because passkey behaviour in iOS standalone mode is not documented by Apple.
- `@better-auth/drizzle-adapter`; built-in rate limiting with `storage: "database"` (serverless-safe).
- Session cookies: HttpOnly, Secure, SameSite=Lax, 30-day expiry with sliding refresh; "sign out everywhere" in Settings.
- `src/proxy.ts` redirects unauthenticated page loads. Every server action, route handler and page additionally calls `requireOwner()`, which also checks that the session user id equals `OWNER_USER_ID`.
- The owner is provisioned once by `pnpm owner:provision` (interactive prompt; nothing committed). Optional TOTP via the `twoFactor` plugin later.

## Consequences

- No signup route exists; the auth handler disables sign-up paths.
- Passkey `rpID` must equal the production host; verify on the real iPhone at the Phase 1 gate.

## Sources (read 2026-11-16)

better-auth.com/docs/plugins/passkey · better-auth.com/docs/adapters/drizzle · better-auth.com/docs/integrations/next · better-auth.com/docs/concepts/rate-limit · better-auth.com/blog/authjs-joins-better-auth · authjs.dev/getting-started/providers/passkey · lucia-auth.com

## Amendment 2026-11-17 — more than one account

The owner wants friends to use the app with their own plan. Decisions:

- Registration exists at `/register` but only works while `REGISTRATION_INVITE_CODE` is set; the code is compared in constant time. The public `/api/auth` handler still has `disableSignUp: true`; the registration server action uses a second Better Auth instance (`src/lib/auth/sign-up.ts`) with sign-up enabled, so there is no unauthenticated sign-up endpoint to brute-force.
- `requireOwner()` became `requireUser()`: any valid session is accepted, and every query is scoped by the session's user id. `OWNER_USER_ID` is no longer read by the app (the seed scripts still accept it to pick the account to seed).
- Per-account data: workout templates (`workout_template.user_id`), weekly rules, planned sessions, exercise overrides (`exercise_setting`), food favorites and usage counters (`food_item_stat`), custom foods (`food_item.owner_id`). The exercise library and the imported/branded food catalog stay shared.
- A new account gets its own copy of the four-day program at registration (`seedUserProgram`) with the weekly rules starting that day and two intro weeks; it can change the days in Settings → Training week.
- Vercel Hobby remains personal, non-commercial use; a handful of friends is fine, a public service is not.
