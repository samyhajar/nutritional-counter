# ADR 0005 — PWA, offline behaviour and notifications on iOS

Date: 2026-11-16 · Status: Accepted

## Decision

- `app/manifest.ts` plus a hand-written `public/sw.js`, following the official Next.js PWA guide. The service worker precaches the static shell and exercise media and is network-only for HTML and API responses, so authenticated content is never cached.
- Offline writes are out of scope (owner decision Q1). Writes are online-first and idempotent (client-generated ids) and show honest pending / saved / failed states. A small IndexedDB snapshot provides a read-only view of today's plan when offline.
- Web Push (Phase 5): only for the installed Home Screen app on iOS 16.4+, requested from a user tap, delivered via VAPID with `web-push`; declarative Web Push payload (iOS 18.4+) with a service-worker fallback; every push shows a notification because three silent pushes revoke the subscription. Scheduling uses a daily Vercel cron (Hobby: at most daily, ±59 min), so exact-minute delivery is not promised.
- Serwist is deferred; re-evaluate `@serwist/turbopack` only if precaching needs outgrow the hand-written worker.

## iOS facts relied upon (read 2026-11-16)

Web Push 16.4+ Home Screen only (webkit.org/blog/13878) · declarative push 18.4 (webkit.org/blog/16574) · Home Screen apps exempt from the 7-day storage purge (webkit.org/blog/10218) · no Background Sync (caniuse) · no Vibration API (caniuse) · Wake Lock 16.4, 18.4 in Home Screen apps · BarcodeDetector unavailable (bugs.webkit.org/281848) · status-bar bug 301994 open on iOS 26/27 · Next.js PWA guide (nextjs.org/docs/app/guides/progressive-web-apps)
