# ADR 0002 — Authentication: Better Auth with password + passkeys, no signup

Date: 2026-11-16 · Status: Accepted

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
