# Brief 6 (repair): fix 9 red selftest tests from the implementation diff

## 1. Goal

Make `bun test --isolate ./.claude/hooks/tests` fully green by updating test expectations to the intended new shapes (plan D5/D11) and fixing the `variant-builder.md` frontmatter contract. All 9 failures reproduce only with our diff (382/382 pass on base `15e2c8d1606893a8acaddf89889e115f0f70b4e2`).

## 2. Numbered acceptance criteria

1. `hook-state.test.ts` phase-advancement tests pass with the new final-phase indices.
2. `phase-actor.test.ts` parses local-business-website with the new 3-phase mockups shape.
3. `parallel-execution-mandate.test.ts` catalog + blueprint-shape tests pass with new counts/names.
4. `validate-handoff-schema.test.ts` vocabulary (3) + subroutine-contracts (1) tests pass.
5. Full `bun test --isolate ./.claude/hooks/tests` is green (0 fail).

## 3. Read-first list

- `.claude/hooks/tests/hook-state.test.ts` (lines ~275-310)
- `.claude/hooks/tests/phase-actor.test.ts` (lines ~210-260)
- `.claude/hooks/tests/parallel-execution-mandate.test.ts` (lines ~42-53, ~487-500, ~565-590)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (lines ~2340-2430, ~4380-4390, ~4515-4530)
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` (frontmatter 1-45)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Failing tests with output (all red→green expectation updates unless noted):

F1 `hook-state.test.ts:275` `advancePhase transitions final phase to completed`: blueprint gained 2 phases, `url-indexing` index shifted +2. Change `current_phase_index: 45`→47 in setup, expected `toBe(46)`→48.
F2 `hook-state.test.ts:293` `final effective checkpoint approval enqueues merge exactly once`: `current_phase_index: 47`→49 in setup AND `phaseIndex: 47`→49 in `setCheckpointGate`. Error was `invalid-gate` (index mismatch).
F3 `phase-actor.test.ts:210` `parses local-business-website blueprint`: `mockups.route` no longer `variant-planner` (execution phase has no route). Replace with: `mockups-prep` exists with route `variant-planner` + skill `design-create-mockup` + scope `prep`; `mockups` exists with skill `design-variant-batch` + scope `execution`; `mockups-finalize` exists with route `variant-finalize` + scope `finalize`.
F4 `parallel-execution-mandate.test.ts:487` catalog: deleting `phases/whole-skill-homepage-variants` removed one entry. 91→90 (entry count + lane-shaped admits), 75→74 (non-units count + no-evidence admits), units stays 16, batch stays 0. Update the test title 91→90.
F5 `parallel-execution-mandate.test.ts:565` blueprint shapes: `WEBSITE_UNIT_EXECUTION_PHASE_NAMES` (line 42-53): replace `'mockups'` with `'mockups-prep', 'mockups-finalize'` (execution `mockups` uses skill `design-variant-batch`, not a unit-execution skill, so it drops out). Do NOT touch the `landing-pages/advertising-landing-page` list (sibling-owned blueprint, keeps `mockups`). Then confirm the authored-dispatch loop passes for the new prep/finalize phases (route entries with no evidence must validate allowed).
F6 vocabulary `one_of` dangling: `variant-builder.md` frontmatter `one_of` cites `reference_site_path`/`reference_url` (sibling-owned block, keep verbatim) but the rewrite dropped their declarations. CODE FIX: add both as `optional` inputs with descriptions noting they are planner-side sources resolved into the unit's single `reference_path`, and the `one_of` stays planner-owned. Do not edit the `one_of` block itself.
F7 vocabulary stale defects: remove `design-create-mockup/build/variant-builder:asset_map` and `design-create-mockup/phases/whole-skill-homepage-variants:asset_map` from `KNOWN_OBJECT_INPUT_DEFECTS` (rewrite removed `asset_map`; file deleted).
F8 vocabulary required-vs-optional: `variant-builder:ia_path` is subroutine-required but skill-optional. CODE FIX: move `ia_path` from `required` to `optional` in `variant-builder.md` (runtime enforcement stays via `batch.reads.create` + `check-batch-reads.ts`, not the manifest). Update the subroutine's `## Input` table row for `ia_path` to match (Required No).
F9 subroutine-contracts row 4385: update to the new unit contract: required `['unit_id','path','output_path','spec_path','tokens_path','content_files']`, optional `['ia_path','asset_paths','reference_path','reference_site_path','reference_url']`, keep `oneOf: [['reference_site_path','reference_url']]`. Leave row 4386 (deleted whole-skill entry) alone — it passes via fallback resolution.
F10 stale catalog doc (no test, same repair): `.claude/skills/design-create-mockup/SKILL.md` subroutines-table row for `build/variant-builder` still says "from a DNA assignment" with key inputs `variant_number, assignments_path, master_handoff_path` and output `variant-NN-[style-name].html`. Update to: purpose "Builds one complete homepage variant HTML mockup from its injected unit brief", key inputs `unit_id, spec_path, tokens_path, content_files, ia_path`, output `variant-NN-[slug].html`.

## 5. Do-not, reasons and exceptions

- Do not edit the `one_of` block in `variant-builder.md`: sibling leaf `variant-brief-planner` owns it; exception is a revised brief from B.
- Do not touch `landing-pages` blueprint expectations, row 4386, Universal Rules/Prohibited tables, or `variant-builder.md` body text: out of scope; exception is a revised brief.
- Do not weaken any assertion (e.g. deleting checks instead of updating values): a green run must still prove the new shapes; return a mismatch with evidence if an update looks impossible.
- Do not run the full `hooks:verify`/`framework:verify` suites: B owns them after this repair; run section 7 plus the 4 targeted files only.
- Restated: exclusions protect sibling ownership and assertion strength; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. `variant-builder.md` frontmatter (F6, F8): add the 2 optional keys, move `ia_path` to optional, sync the Input table row. (Criterion 4.)
2. `validate-handoff-schema.test.ts` (F7, F9): drop 2 stale defect entries, update row 4385. Run the 4 targeted tests; expect green. (Criterion 4.)
3. `hook-state.test.ts` (F1, F2) + `phase-actor.test.ts` (F3): update indices + phase assertions. (Criteria 1-2.)
4. `parallel-execution-mandate.test.ts` (F4, F5): update counts/title + website phase list. (Criterion 3.)
5. `SKILL.md` catalog row (F10). Then run the 4 files + section 7. (Criterion 5 partial; B reruns the full suite.)

Advisory size: about 6 files, under 24 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`, plus `bun test --isolate ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/phase-actor.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass (criterion 5 = the 4 targeted files green; B reruns the whole suite).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
