# Design: read-pages-from-plan

## Binding decisions, verbatim

From issues/chart/office-page-choice/forks/office-pages-list.md, `## Taken` (A's picks under full autopilot, not operator words):

- 3a. Reason: which pages a read serves is a fact of the current plan; one home per fact (signposts 1a, 5a). It makes the ghost page in `cityBand` and `suggestionsDue` impossible without touching them. Rejected: 3b, leaks a dropped page and misses a widened one. C's removal of the IA re-derivations is not taken: 3a removes their wrong input, and nothing else in them is a second copy that can drift.

Correction 2026-11-25 (A's, after slots/final-shape-C.md D1), the part for this leaf: on the IA-checkpoint path a dropped service sharing a saved read stays a ghost page until report.yaml and the IA take pages from the plan, so `office-pages-list` is blocked-by `read-pages-from-plan`.

Exclusions: picks 1a, 2a and 4a (the `office_pages` list, the grouping reuse rule, the refusals) belong to `office-pages-list`, not here.

Session signposts carried (issues/chart/report-owner-sweep/forks/signposts.md `## Taken`, A's picks): 3a remove over add, 5a a script-computed fact lives where only the script writes it, 6a deterministic test at the real boundary over fixtures and recorded output, 8a new walks only (no migration of saved read files).

Standing design: /home/ivan/.akrogon/releases/e3ec4b02d76a2273f35ea2f636f81fe30b1d8b54/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; each criterion is proven by the cheapest test at the script boundary (`report-reads.ts`, `plan-pages.ts`) over a hand-written run folder (an edge input, allowed); the recorded read cases stay the regression guard; no new test machinery; a test that only restated the old frozen-pages behavior is a false expectation and is deleted with its reason.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` `buildReport`: each `reads[]` entry's `pages` comes from the `plan.reads` entry with the same id. `savedReads` and `buildRead` unchanged; `buildRead` still writes the plan's pages at read time.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` `readInputs`: each read loaded from `report.reads[].file` carries that entry's `pages`. Consumers relying on it, unchanged: `readHolding` (used by `cityBand` and `suggestionsDue`), `entryProblems` `readsOf` (filters `inputs.okReads` directly), and `readMarks` (keyed by read id and position, not pages). `homeReads` is removed by the open leaf `geo-reads-leave-ia-plan`; whichever of the two lands second keeps the other's change. (A,B)
- Own tests: the plan picks the file; the ia-spine suite (`.claude/hooks/tests/ia-spine.test.ts`) already replays the recorded read cases. (A,B,C)

Open for the plan: whether any other reader takes `pages` from a saved read file directly (search for readers of `reads/*.yaml` beside `ia-plan.ts`, for example `arch-create-wireframe` evidence scripts); a reader that does follows the same rule, or the plan records why it cannot reach a stale case.

Exclusions: `office_pages` and the read-cap change (owner `office-pages-list`); saved read files already written in consumer projects are not migrated (signpost 8a).
