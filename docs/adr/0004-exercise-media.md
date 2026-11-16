# ADR 0004 — Exercise library content and media

Date: 2026-11-16 · Status: Accepted

## Decision

- Names, muscles, instructions and two JPG frames per exercise come from free-exercise-db (github.com/yuhonas/free-exercise-db), released under The Unlicense (public domain). Assets are copied into `public/exercise-media/<slug>/` at seed time; nothing is hotlinked.
- German aliases come from wger (wger.de API v2, public read). Records are CC-BY-SA 3.0 or 4.0 per item; each alias stores `license` and `license_author`, and the Settings → Credits screen attributes wger.
- Optional: Everkinetic SVG line art (CC-BY-SA 4.0) if the JPG frames are replaced later.
- Rejected: MuscleWiki (self-hosting prohibited), ExerciseDB (paid dataset, no redistribution), any copyrighted imagery.
- The gym equipment inventory is unknown and never assumed. Each exercise lists substitutions and the owner configures available loads per exercise.

## Sources (read 2026-11-16)

github.com/yuhonas/free-exercise-db (LICENSE.md) · wger.readthedocs.io/en/latest/api/api.html · wger.de/api/v2/license/ · github.com/everkinetic/data · api.musclewiki.com/api-terms · exercisedb.io/terms
