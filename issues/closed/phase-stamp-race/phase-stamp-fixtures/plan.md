# Plan: phase-stamp-fixtures

Base: `bcdf5f099` (`AKROGON_BASE`). Test commit: `5b371d88c`. Logs below are relative to the leaf folder.

## Read first

- `brief.md`, `design.md` (this leaf)
- `.claude/hooks/validation/validate-phase-sequence.ts:304-360` (`currentPhaseDoneLogPath`, the mtime vs `phase_entered_at` compare at :347-349)
- `.claude/hooks/tests/foundation-split-acceptance.test.ts:291-297` (`blueprintState`) and the acceptance test at the end of the file
- `learnings/LESSONS.md:61` (`bun test` needs the `./` prefix) and `:104` (`--isolate` is the authoritative signal)
- Gap: `akrogon.yaml` has no `grounding.index`, so no index or AREA files were read.

## Decisions

- D1. Back-date `blueprintState` in `foundation-split-acceptance.test.ts:295` to `(Date.now() - 1000)`, the form `check-gate-run-receipts.ts:279` and `phase-close-obligations.test.ts:402` already use. This is the only product change.
- D2. `compBlueprintState` (`:89`) is not changed. Forced alone it stays green (`check force-base-fsa89: 0 implementation/check-force-base-fsa89-1795120049554-349306.log`).
- D3. Scope is one file. The forced inventory below found no other exposed file, matching the charting observation at `9a0712d9a`.
- D4. Criterion 1's forced timing lives in the existing acceptance test. Right after `completeDispatch(DATA)` it reads the handoff's write-time mtime and sets it to that value minus 10 ms with `fs.utimesSync`. The forcing stays in the committed test so that #740 fails every base run instead of 1-5% of them. Same flow, same assertions, and the `Test-Change` trailer is in `5b371d88c`.
- D5. Open-for-plan answer: no exposed file other than foundation-split exists. In foundation-split, the stale pre-advance dispatch case uses the stamp the real `advance` CLI writes, not `blueprintState`'s stamp, so back-dating breaks no "must predate entry" assertion. The scratch run with D1 applied passed 4/4 (`check c1-scratch-fix: 0 implementation/check-c1-scratch-fix-1795120068131-355843.log`).
- D6. `validate-phase-sequence.ts`, `hook-state-checkpoint.ts` and the production stamp writers are not touched (design binding).

## Waves

Serial-solo: one wave holding one unit. A implements it with no workers.

- Wave 1, U1: owns `.claude/hooks/tests/foundation-split-acceptance.test.ts`. Applies D1. Uses no shared test resource and depends on nothing.

Docs: no agent or human doc is affected.

## Criterion 1: forced one-tick lag is admitted

- Boundary: the real `pretool-skill` hook subprocess, which runs `validate-phase-sequence`, on the early COMPONENT dispatch in the acceptance flow.
- Before: the stamp is `Date.now()` and the handoff mtime equals write time minus 10 ms, which is below the stamp. The early dispatch is refused with `[tamdoma][BLOCK][phase-sequence] Skipped phases ... expected=development-foundation-data-verify`.
- After: the stamp is `Date.now() - 1000` and the handoff mtime is above it. The dispatch is admitted, data closes, the stale dispatch is refused, and the flow reaches PREP.
- Product failure caught: the #740 spurious red in `hooks:verify`.
- Test: `foundation-split-acceptance.test.ts` › "each split check is accepted only by its own empty-envelope run, in sequence".
- Command: `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts`
- Size: seconds. Rerun trigger: any change to the test file, `validate-phase-sequence.ts` or the advance/posttool stamp compare.
- Red at the test commit, before D1: `check c1-red-base: 1 implementation/check-c1-red-base-1795120059947-352314.log` shows the `(fail)` of that test and the block line `[tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence blueprint=test-foundation-split attempted=development-foundation-component-verify expected=development-foundation-data-verify skipped=1 uncovered=development-foundation-data-verify`.
- Conditions checked:
  - A handoff older than the stamp stays refused. D6 leaves the validator unchanged, so no decision in this leaf can reach this condition. Traced reason, no case.
  - A dispatch opened before entry stays refused. The stale case's stamp comes from the real `advance` CLI, which D1 does not touch. The existing in-flow assertion `stale dispatch must refuse` held in the D1 scratch run.
  - The forced mtime is anchored to the write time, never to the stamp (design rebuttal). D4 reads `statSync(gData.abs).mtimeMs`. The red output above shows the anchor reproduces #740.

## Criterion 2: no other exposed stamp site

Method: `force.sh` (scratch, not committed) rewrites `Date.now()` to `(Date.now() + 10)` on each listed line, runs the file's command through `akrogon run-check --name force-<tag>-<key>`, then restores the file. All sites in one file are shifted together. Foundation-split was also shifted per site. At head, implement reruns the same shift, which for D1's line gives `(Date.now() + 10) - 1000`, and also runs each changed file unforced.

Head commands for changed files:

- forced: `force-head-fsa`
- unforced: `akrogon run-check --name c2-fsa-unforced -- bun test --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts`

Size: about 2 minutes for the whole inventory. Rerun trigger: a new `Date.now()` `phase_entered_at` stamp under `.claude/`.

Inventory at base. Each forced result names its `implementation/check-force-base-<key>-*.log`. The setup-failure log `check-force-base-fsa-1795120023196-344241.log` (missing `js-yaml` before `bun install`) is superseded and not evidence.

| Key | Site(s) | Command | Forced at base |
|---|---|---|---|
| fsa | foundation-split-acceptance.test.ts:89, :295 | bun test --isolate ./… | **red** (#740 block), 3 pass 1 fail |
| fsa89 | …:89 only | same | green, 4 pass |
| fsa295 | …:295 only | same | **red** (#740 block) |
| gra | gate-repairs-adapter.test.ts:88 | bun test --isolate | green |
| par | phase-advance-replays.test.ts:308 | bun test --isolate | green |
| cas | checkpoint-approval-skill.test.ts:151 | bun test --isolate | green, 5 |
| cks | checkpoint-skip.test.ts:230 (`enteredAt ?? Date.now()`) | bun test --isolate | green, 17 |
| lrr | lost-receipt-replay.test.ts:247, :253, :256 (default), :1307, :1328 (`-1000`) | bun test --isolate | green, 27 |
| pad | phase-advance-decisions.test.ts:342, :617, :642, :1434 | bun test --isolate | green, 128 |
| udg | userprompt-deliverable-gate.test.ts:102 | bun test --isolate | green, 8 |
| rsa | repair-skill-admission.test.ts:84, :295 (`-5000`) | bun test --isolate | green, 5 |
| dln | deliverable-notice.test.ts:160, :184 | bun test --isolate | green, 7 |
| par2 | phase-aware-residue.test.ts:86 (`'now'` default) | bun test --isolate | green, 13 |
| pco | phase-close-obligations.test.ts:124, 156, 198, 221, 250, 301, 330, 374, 383, 402 (`-1000`), 455 | bun test --isolate | green, 12 |
| udsc | unit-dispatch-signal-close.test.ts:155, 167, 187, 199 | bun test --isolate | green, 4 |
| fpc | failure-path-close.test.ts:120 (`-100000`) | bun test --isolate | green, 15 |
| slr | session-lease-replay.test.ts:159 (`-60000`) | bun test --isolate | green, 9 |
| rdst | record-design-step-timing.test.ts:154, :377 (`-60_000`) | bun test --isolate | green, 4 |
| upa | unit-path-authority.test.ts:59 (`-60000`) | bun test --isolate | green, 6 |
| dpt | skills/design-satellite-homepage/test/design-prep.test.ts:982 | bun test --isolate | green, 81 |
| wpc | skills/write-satellite-content/test/phase-close.test.ts:198 | bun test --isolate | green, 5 |
| asd | skills/admin-satellite-discard/test/fixture.ts:474 (`?? Date.now()`) | bun test --isolate ./…/body-binding-gate.test.ts ./…/intent-approve.test.ts | green, 16 |
| cgr | workflow/scripts/check-gate-run-receipts.ts:279 (`-1000`) | bun ./.claude/workflow/scripts/check-gate-run-receipts.ts | green, `{"pass":true}` |
| cdc | workspaces/seo/satellite-network/test/chain-design-close.test.ts:87 | bun test --isolate | green, 1 |
| rfn | workspaces/seo/satellite-network/test/run-fixture-network.ts:1574 | bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts | green, exit 0 |

Hooks test paths are under `.claude/hooks/tests/`.

Not run (live runners, design signpost 4a, no fresh live runs): `.claude/workflow/scripts/run-gate-receipts-live.ts:153` and `.claude/workflow/scripts/run-execute-branch-live.ts:217`.

Excluded as not `Date.now()`-based stamps:

- Fixed literal stamps, for example `1`, `1000` or `1750000000000`.
- Stamps read back from state that production writers created: `checkpoint-skip`, `phase-advance-decisions` (`readState().phaseEnteredAt`), `manual-phase-close`, `design-prep.test.ts:2284`, `publish-cadence run-fixture.ts:635`, `v2-close-order`, and the readers in `run-satellite-*-replay.ts`.
- `hook-state-checkpoint.ts` and the other production writers.

## Report duty for implement

`implementation/report.md` must carry:

- this inventory with the head forced result for `fsa` (and the unforced head run)
- the base results above
- the one changed file
- the two live runners as not run, with the reason

The forced shift is a scratch edit and is never committed.

## Open limitation

Design dissent C (2b) stands. Any future fixture that stamps `Date.now()` right before a same-instant handoff must back-date, and nothing enforces that.

## Implementation notes

- 2026-11-20. Record the head forced result for every inventoried stamp site, including unchanged fixtures, as required by brief.md:14. Use the criterion 2 per-file commands and the existing `+10` scratch shift.
