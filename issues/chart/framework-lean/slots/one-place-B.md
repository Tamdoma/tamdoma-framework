# One place of change for step selection and loading, slot B

2026-12-05, framework `49106eb475`. Paths are under `.claude/`. Counts come from one script that parses every `SKILL.md` header and blueprint (48 skills with `routes:`, 238 routes, 454 route entries, 530 step files, 14 blueprints).

## 1. Places a person edits today

Add one step to an existing route. Example: `prep/forms-provision` in dev-build-astro.
- P1 · the step file, `skills/dev-build-astro/subroutines/prep/forms-provision.md`
- P2 · the route line, `skills/dev-build-astro/SKILL.md:296`
- P3 · the library map entry, `SKILL.md:231`
- P4 · the row in the `## Subroutines` table, `SKILL.md:391`
- P5 · the regenerated report `hooks/tests/context-loading-coverage.md` (`hooks/tests/scan-context-loading.ts:243` fails without it)
- P6 · the `default` route when it restates the steps. 30 of 46 `default` routes list several steps
- P7 · astro only: a row in `skills/dev-build-astro/kit/ownership-record.md:9-46` (step to owning phase)
- P8 · a unit or repair step only: `batch.units` or `batch.repairs` in the batch skill (11 skills, 62 entries), and `skills/_shared/scripts/gate-repairs.ts:57` for a repair kind
Five places every time, up to eight.

Add one route.
- R1 · the `routes:` entry in `SKILL.md`
- R2 · a phase in every blueprint that uses it. `page-assembly-prep` sits in 5 blueprint files (`grep -rl page-assembly-prep .claude/workspaces`). In each, the word appears as `route:`, usually again as `scope:` (100 of 142 phases carry the same value in both), and in a prose table (`workspaces/website/blueprints/ecommerce-website.md:197`, `:200`, `:612`)
- R3 · any consumer's own blueprint, which we cannot edit, and prose that names routes (`skills/dev-build-astro/SKILL.md:474`, `kit/ownership-record.md:3`)
Two places at least, seven for this route today.

## 2. The four designs

Facts that decide it: 99 steps sit on more than one route (35 when `default` is left out). 165 of 238 routes hold exactly one step.

| | Add a step | Add a route | Shared steps | Batch skills | Consumers |
|---|---|---|---|---|---|
| (a) route is a folder | 1 edit | folder plus blueprint | break it: 99 steps need a copy or a pointer file per extra route | every `batch.units` id changes | all 530 step ids change, and a consumer skill with `routes:` needs a second reader |
| (b) blueprint lists the steps | step file plus every blueprint that runs the route | blueprint only | fine | unchanged | worst: a skill change no longer reaches a consumer's blueprint |
| (c) `routes:` holds the libraries too | step file plus route line | route line plus blueprint | a shared step repeats its libraries on each route (454 entries for 333 steps) | unchanged | unchanged |
| (d) A's 3a | step file, route line, table row | route line plus blueprint | fine | unchanged | unchanged |

- (a) also needs number prefixes for order, so inserting a step renames files.
- (b) undoes an earlier decision. "The handoff no longer carries `subroutines`" (`workflow/orchestrator/handoff-schema.md:159`), and the scan blocks text that says otherwise (`hooks/scripts/scan-skill-shape.ts:28`, `:172`).
- (c) puts the libraries away from the text that uses them. That distance produced the drift measured in `slots/q3-scale-B.md` F1.
- A fifth idea, the step header names its routes and a position: one edit, but a route's order is then spread over many files and nobody can read a route in one place.

## 3. Pick: (d), with the copies deleted

A step has two facts, and each gets one home. What it says and needs: the step file and its header. Where it runs and in what order: the `routes:` line. A third fact, which phase uses the route, is the blueprint's `route:` line.
So adding a step is two edits in one skill folder. Adding a route is one line in the skill and one phase in the blueprint. Every design that goes below that breaks shared steps or consumers.

What makes it one place per fact is deleting the copies:
- X1 · The library map and its report (P3, P5). Already taken.
- X2 · The `## Subroutines` table (P4): 47 tables, 527 rows, 108,689 bytes that load with every `SKILL.md`. Its job is local planning when a route has no steps (`skills/_shared/common-boilerplate.md:89`, `:104`). Only 4 of 238 routes are empty: `arch-plan-satellite-network` `init` and `plan`, `test-audit-journey-strategy` `default`, `write-satellite-content` `default`. Give those four their steps, and the table has no reader. The purpose line lives in the step header. The report-only scan checks on the table go with it (`scan-skill-shape.ts:167-169`).
- X3 · The astro ownership table (P7). It restates route membership.
- X4 · The second copy in blueprints (R2): one website blueprint is already taken (signposts 2a), which removes two of the five.
- Left open: `default` routes that restate steps (P6). It is the one remaining double edit and is already listed as a later fork.

The one failure. Every wrong edit stops in the loader before the worker starts, with one line that names the skill and the thing:
- a route the skill does not have: "route X not declared in <skill> routes:" (`skills/_shared/scripts/context-build.ts:223`)
- a route line that names no file: "Subroutine: X file missing" (`:334`)
- a header that names no library: "Library: X file missing" (`:241`)
- a phase with no route: "declares no route; add route: to the phase" (`:164`)
The same build runs at verify for every route (`hooks/tests/context-paging-walk.test.ts:262`), so a shipped skill fails there first and not in a client walk.

## 4. The ten loader lines and the table
- The table: delete it (X2). Do not generate it. A generated file needs a generator and a drift check.
- The ten lines: leave them. They are not a place of change. Adding a step or a route edits none of them. They exist because one line can carry one page of 28,000 characters (`skills/_shared/scripts/context-pages.ts:7-8`). Generating them would add the same generator and drift check.

## 5. Fit with the operator's rules
- Only deletions and the loader change already taken. No new file type, no new check. The four refusals are yes or no facts: the name is declared or not, the file exists or not.
- Consumers (7a): `routes:` and blueprint `route:` keep their names, so their blueprints and skills keep working. A leftover table in a consumer skill is read by nothing and breaks nothing. The old library map gets the one-line message already taken.

## Research
- Contentstack developer docs, "Architecture" (Agent Skills), last updated 2026-08-17 (page header), https://www.contentstack.com/docs/developers/skills-architecture. "Maintaining five copies of 21 skills would cause drift." They keep "one canonical file per skill" and generate the rest with a CI drift check. My pick takes the first half and deletes the copies instead of generating them.
