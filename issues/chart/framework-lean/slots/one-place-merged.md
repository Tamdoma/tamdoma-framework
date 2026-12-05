# One place of change: merged (A, B, C, D), 2026-12-05

Sources: one-place-{B,C,D}.md.

## Agreed (B, C, D)
- Today adding a step edits 3 to 8 places: step file, `routes:` line, `## Subroutines` catalog row, `context_loading` row, regenerated coverage report; sometimes `default`, astro `kit/ownership-record.md`, `batch.units`/`repairs` (B P1-P8, C, D F2).
- 48 skills, 238 routes, 333 routed steps; 99 steps sit on more than one route (35 outside `default`); 165 routes hold one step; 4 routes are empty (B, C, D).
- Pick (d): three facts, one home each. What a step says and needs: the step file and its header (`libraries:`, purpose). Which steps a route runs and in what order: `SKILL.md` `routes:`. Which phase uses a route: the blueprint `route:`. Batch skills keep `batch.units`/`repairs` (they pick single steps).
- Rejected: route folders (a step on four routes needs four copies; ordering by file name renames IDs); blueprint lists steps (copies step lists into every blueprint, breaks consumer blueprints, undoes handoff-schema.md:159); libraries inside `routes:` (a shared step repeats its libraries per route; batch steps have no route entry).
- Deletes: `context_loading` and its coverage report and scanner branches (taken); the astro ownership table (B X3).
- Ten inject lines stay: not a place of change; one page per line by the host limit (B, C, D).
- One failure point: the loader at verify and at dispatch, one line naming skill, route, step and the missing thing (`context-build.ts:164,223,241,334`); verify builds every route (`context-paging-walk.test.ts:262`) (B, C, D).
- Consumers: names unchanged; an old `context_loading` gets the one-line message (B, C, D).

## Differ
- Catalog table: B, C delete it (no runtime reader; 4 empty routes are its only use; give them steps). D: move purpose hints to the step header, then retire the table; separate migration. A takes B with D's step: purpose line moves to the step header, the four empty routes get their steps, the table and its report-only scan checks go.
- `default` routes that restate steps: the one remaining double edit; later fork (B).

## Research
- AWS Architecture Blog, 2026-09-30: workflow is the single source of truth for order, agents execute steps (C).
- Contentstack docs, 2026-08-17: "Maintaining five copies of 21 skills would cause drift" (B).
- protoAgent #5856, 2026-12-01: one owner, one diagnostic per decision (D).
