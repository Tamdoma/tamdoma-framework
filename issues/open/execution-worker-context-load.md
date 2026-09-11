# Seeded Issue

## Observed Behavior

Every content-writing-execution batch-writer loaded roughly 100k tokens of inputs before writing its first page, then replayed that context on every later turn. Measured across the five round-1 workers (transcripts in `learnings/analytics/agent-runs.tsv`):

| worker | turns | pages | cache_read tokens | max context |
|---|---|---|---|---|
| r1-b1 | 59 | 8 | 8.2M | 201k |
| r1-b2 | 47 | 9 | 6.1M | 198k |
| r1-b3 | 56 | 9 | 7.9M | 200k |
| r1-b4 | 73 | 6 | 10.6M | 196k |
| r1-b5 | 40 | 8 | 5.0M | 193k |

Output tokens were 33k to 45k per worker. The cost is context size times turns, about 1M tokens processed per page. All five were killed by the operator at 190k to 200k context with 6 to 9 of 15 units done.

What each worker read before the first Write, in order, with sizes in words:

1. The handoff JSON, twice (two `cat` calls in every transcript).
2. The injected libraries sidecar `<handoff>.libraries.md`, 5,617 words, 87k to 141k bytes. See `libraries-injection-sidecar-size.md`.
3. `kit/quickref.md` 1,102, `kit/contracts.md` 3,699, `kit/templates.md` 2,327.
4. Two to four unit subroutines at 651 to 2,006 words each. Workers with mixed batches read `core-homepage`, `resource-page`, `industry-page`, `location-page`, `service-page` up front instead of per unit.
5. `libraries/seo-conversion-blueprint.md` 4,110, `humanizer-contract/INDEX.md` 509, `humanizer-seo-reconciliation.md` 612 (declared as batch-writer libraries in SKILL.md).
6. `/.spec/shared/business/` walk: `ls -R`, `voice.md`, `info.md`, `testimonials.md`, `services/*.md`, plus `find ... -iname '*testimonial*'`. `batch-writer.md` lists "Read shared files" as forbidden and states the unit spec is self-contained. The handoff also names `business_data_path` and `brand_voice_path` as verified inputs, which invites the walk.
7. `/.spec/user/directives/service-page-geo-sections.md`.
8. The full 188-entry `manifest.yaml`, 4,867 words, and `_batch-assignments.yaml`.
9. All 15 unit specs for the batch at once (one worker: 95k bytes in one `cat`), instead of one spec per unit.

Unit specs are 1.2k to 1.6k words each and already carry SEO, links, business facts and constraints. `internal-links.yaml` (15,300 words) was catted by at least one prep-phase worker although each page needs about nine lines of it.

## Expected Behavior

A batch-writer's context should be one unit spec plus one unit subroutine per page, with the skill contract loaded once. Context per turn should be in the 15k to 30k range, not 130k average.

## Where It Happened

Consumer project D & R Maintenance, workspace `website`, phase `content-writing-execution`, handoffs `2026-09-08T18-10-00Z__content-writing-execution-r1-b1..b5`, subroutine `batch/batch-writer`.

## Reproduction Context

Dispatch `write-content` with `subroutines: [batch/batch-writer]`, 15 units per batch, handoff inputs including `ia_path`, `business_data_path`, `brand_voice_path`. Watch the first 15 tool calls of the worker transcript.

## Urgency

High. This single phase would have spent more than the rest of the day combined. Operator stopped the run.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Allowed and Forbidden Operations tables; "From Kit (pre-loaded)"
- `.claude/skills/write-content/SKILL.md` — `libraries.targets.subroutines.batch/batch-writer`, Step 0.5 Business Data Discovery, Step 2 Load Kit Context
- `.claude/skills/write-content/kit/contracts.md` — `units_per_agent_per_round: 15`
- `issues/open/2026-09-08/learnings/analytics/summary.md` — per-run table and largest tool results
