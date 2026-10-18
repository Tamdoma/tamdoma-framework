# Review B: phase-reconcile

Date: 2026-10-17
Phase: check.review
Base: `b800b57920d74f10898f0f475bb6433efe9086f9`
Reviewed head: `6819efb8e82abf2ae425edcd912f79d9205abc1d`
Verdict: **fix**

## Fixes

### F1: Fresh entry retains completion marks from the previous cohort entry

Location: `.claude/hooks/infrastructure/hook-state-checkpoint.ts:987-994`.

`reconcileChecked` creates a fresh entry when the entry time is missing, but only remaps the cohort tracker's slot index. Its `completed` list survives. Both `advance-phase.ts:803-830` and `posttool-core.ts:448-468` trust that list when deciding whether the cohort has finished.

Criterion 4 explicitly requires pre-entry completed dispatches not to count toward closing the fresh phase. Reproduction at the existing progression boundary:

1. Use the existing `test-adv-cohort2` blueprint (`c1` and `c2` share a slot). Save `phase: c1`, stale index 2, and no entry time.
2. Save a completed `c2` dispatch (`opened_at: 10`, `completed_at: 20`) and its cohort tracker with `completed: ['c2']`, stale slot index 1.
3. Reconcile. It creates a new entry and remaps the tracker to slot 0, retaining `completed: ['c2']`.
4. Complete only `c1` after the fresh entry, then close `c1` through `decide` inside `withLeaseLock(withProgression(...))`.

Observed: `advanced` to `after`. Expected: `cohort-waiting` for fresh `c2` work. The old dispatch completion is still being counted through its tracker mark. The named criterion supplies the blocking outcome independently of the synthetic fixture. This also traces the real producer/consumer path: ordinary cohort completion writes the marks that reconcile retains and the next ordinary close consumes.

Evidence: `check review-fresh-cohort-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-review-fresh-cohort-proof-1792264227121-80343.log`, read back with `akrogon log`. The proof copied the existing decisions harness into `$TMPDIR`, added this case, ran only that case, and removed the temporary files. It failed with `Expected: "cohort-waiting"`, `Received: "advanced"`; the logged final phase was `after`.

Repair: invalidate completion marks belonging to the fresh entry's cohort when creating that entry, while preserving dispatch history and retaining marks during an index-only repair. Cover both the CLI close and hook consumers through the shared reconciliation behavior. Add a regression that stays waiting until every member completes fresh work.

## Verification

- Read brief, design, plan, implementation report, ponytail guidance, lesson rule, the full diff, affected reference-index/AREA pointers, and startup/invoke/lifecycle documentation. Debate is off and B position/rebuttal artifacts are absent as expected. No AREA files or lesson retirements occur in this diff. Resume documentation now names the checked reconcile command and finite entry-time requirement.
- Reused the existing head's `akrogon verify` receipt: `verify cheap: 0`, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-cheap-1792264115161-29224.log`, read back with `akrogon log`. No code changed during review, so the required checks were not repeated.
- Reran the four planned test files with the plan's `--timeout=30000 --isolate` options to confirm their combined current evidence: `check review-planned-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-review-planned-tests-1792264250469-85279.log`, read back with `akrogon log`. Result: 105 pass, 0 fail, 475 assertions. These tests do not exercise F1.
- The focused red proof is caused by the added reconcile behavior and violates criterion 4. It is not an unrelated failing check and does not qualify for known-red treatment.
- Criteria 1–3 and 5–8 have corresponding current passing cases. Criterion 4's ordinary single-phase case passes, but its fresh cohort outcome fails as recorded above.
- No skipped/disabled planned test or runner configuration change was found. No code changes or commits were made. Temporary proof files were removed.

## Test-Change trailers

Checked all old test-file changes using `/home/ivan/Work/infra/akrogon/src/test-files.ts`'s path rule.

| Commit | Path | Trailer source and judgment |
|---|---|---|
| `bb5e674fb` | `.claude/hooks/tests/phase-advance-decisions.test.ts` | Added C1–C8 cases and changed the missing-entry repair pointer to reconcile per criterion 7. Valid source for that existing expectation change. |
| `bb5e674fb` | `.claude/hooks/tests/phase-advance-replays.test.ts` | Added two reconcile CLI boundary cases, no existing expectation changed. Valid. |
| `bb5e674fb` | `.claude/hooks/tests/posttool-progression.test.ts` | Added stale-tuple emit coverage and updated a header comment. Valid. |
| `bb5e674fb` | `.claude/hooks/tests/validate-phase-sequence.test.ts` | Added stale-tuple blocking coverage, no existing expectation changed. Valid. |
| `1db2d3bb7` | `.claude/hooks/tests/phase-advance-replays.test.ts` | Corrected two expected indexes using actual reconciled output, `a2 = index 1`. The replay fixture is `a1,a2,a3,a4`, unlike the decisions fixture with `ax`. Valid correction supported by fixture and current CLI run. |

No additional test-file changes require trailers. The implementation report's final 105-test run follows the last test/helper change and was independently repeated above.

## Operator actions

None.

## Nits

None.

## 2026-10-17 check.repair

Input head: `6819efb8e82abf2ae425edcd912f79d9205abc1d`.
Repaired head: `9856e3d5335eeb73ba57b0ad75e023a0c733166e`.

### Review A F1: stale tuple accepted by posttool

Repaired in test commit `4dd89843e` and fix commit `ac1ecfaeb`. The regression completes phase-b at saved index 1 while the saved phase is phase-a, reproducing the blueprint-reorder path in A's finding. Before repair it overwrote phase-a with phase-c and changed the entry time. The shared posttool check now refuses the stale tuple before checkpoint arming, cohort tracking, parallel/repair handling or advancement, and emits the existing reconcile pointer.

- Red: `check repair-A-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-A-F1-red-1792264418603-147282.log` (10 pass, 1 fail).
- Green: `check repair-A-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-A-F1-green-1792264425887-149072.log` (11 pass, 0 fail).
- Both runs execute the complete `posttool-progression.test.ts` through `bun test --timeout=30000 --isolate`. Both logs were read back with `akrogon log`.

### Review B F1: old cohort marks close a fresh entry

Repaired in test commit `98c327fea` and fix commit `9856e3d53`. A fresh entry now drops the tracker belonging to the current blueprint and cohort, so both existing tracker consumers recreate it from fresh completions. Other cohorts and index-only repairs keep their marks. Dispatch history and checkpoint outcomes are untouched. The reproduction preserves the old c2 dispatch, completes only c1 after reconcile, asserts the cohort waits, then completes c2 again and asserts advancement to after.

- Red: `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-B-F1-red-1792264433710-150504.log` (69 pass, 1 fail; expected cohort-waiting, received advanced).
- Green: `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-B-F1-green-1792264446226-152316.log` (70 pass, 0 fail).
- Both runs execute the complete `phase-advance-decisions.test.ts` through `bun test --timeout=30000 --isolate`. Both logs were read back with `akrogon log`.

### Current proof and scope

Added one dated implementation note to plan.md tying the repaired steps to the existing design and criterion 4. No locked decisions changed. Each proven bug has exactly one new reproduction test, committed before its fix, with a `Test-Change` trailer citing its finding/source. No existing expectation was corrected, skipped or removed.

Reran all four planned test files on the committed repaired head with `bun test --timeout=30000 --isolate`: `check repair-planned-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-planned-proofs-1792264464443-156787.log`. Read back with `akrogon log`: 107 pass, 0 fail, 486 assertions. This includes A's original planned proofs, not just the new B-authored regressions, for all eight criteria. The existing index-only cohort-remap and consistent-walk cases still pass. All affected criterion proofs were rerun because the shared progression code changed.

`git diff --check 6819efb8e...HEAD` passes and the worktree is clean. The plan's checksum command does not exist in package.json, and neither `.claude/hooks/scripts/generate-checksums.ts` nor another hook checksum script exists, so no checksum output was invented. Evidence: `check repair-final-status: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-repair-final-status-1792264465064-163574.log`, read back with `akrogon log`.

No operator actions, handoff to A, or reusable Nits remain. No external resources or temporary proof files were created in this repair pass.

`akrogon verify` passed on committed head `9856e3d5335eeb73ba57b0ad75e023a0c733166e`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-cheap-1792264486507-156786.log`; `verify leaf 9856e3d5335eeb73ba57b0ad75e023a0c733166e: green`. The kept log was read back with `akrogon log`. No merge checks were run. Both initial Fixes are repaired and verified.

## 2026-10-17 merge attempt 4ff57f93-0cda-43b1-bbba-3f18ea6778d3

Applied stack: holder `phase-reconcile` at original repaired head `9856e3d5335eeb73ba57b0ad75e023a0c733166e`, member `gate-input-sources`, built on `04adae8c48be92a9353623df78e3eaaae3f776a1`. The command supplied and the worktree confirms stack top `8246fb8fdac42c50ce9f3e19a9ced62dfdb4a01b`. Worktree clean. No fetch, rebase, code edit or commit was performed by this merge pass.

Read the holder's brief, design, plan, implementation report and both reviews. Gathered the walk-resume completion owner's ISSUE.md and all five leaf briefs, including gate-input-sources. Started the required `akrogon verify --attempt 4ff57f93-0cda-43b1-bbba-3f18ea6778d3` against the combined stack; cheap is covered by the configured full merge verification.

### Red combined verification

Rebase target/base: `04adae8c48be92a9353623df78e3eaaae3f776a1`.
Rejected tested head: `8246fb8fdac42c50ce9f3e19a9ced62dfdb4a01b`.

`akrogon verify --attempt 4ff57f93-0cda-43b1-bbba-3f18ea6778d3` exited 1. Required command `verify` failed exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-verify-1792265352742-1690553.log`, read with `akrogon log`. The full hook selftest completed: 3808 pass, 4 fail, 3812 tests across 273 files. All four named failures are attributable to the member's changed Astro receiving contracts:

- `handoff-resolver.test.ts`: `complete synthetic handoff is admitted with or without verified_inputs` rejects the old fixture for missing project_path, component_library_path, composition_maps_path, analytics_config_path and schema_recommendations_path.
- `validate-handoff-schema.test.ts`: `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts` reports schema_recommendations_path newly required by finalize/page-assembly-finalize, phases/build-verify and phases/whole-skill-default while the owning skill still marks it optional.
- `validate-handoff-schema.test.ts`: `handoff-schema-subroutine-contracts > dev-build-astro handoff without subroutine remains valid` rejects the old fixture for the same five missing fields.
- `validate-handoff-schema.test.ts`: `handoff-schema-subroutine-contracts > workspace artifact root accepts the exact root and existing or future descendants` rejects the old fixture for the same five missing fields.

The stack diff moves these fields into required input lists in the member's Astro manifests. These are causal contract/fixture failures in the stacked changes, not unrelated or intermittent checks, so no unchanged-head retry or known-red run applies. No edits or commits are permitted on a stack with members, and B may not correct test expectations at merge. Requested the prescribed stack-red ending through `check.fix --attempt` rather than altering the tested stack. Nothing was pushed and no completion broadcast was sent.

Actual phase command result: `stack red; holder turn restarts alone`. The command records the rejected stack and restores the holder's pre-stack head for its next merge turn. This pass ends without claiming a move to check.fix or a successful merge.

## 2026-10-17 merge attempt dd60939d-466d-4970-918d-a4a08def19a9

The new applied top is `916a0e59b5f0fe6819f6a55d217bc443bb12a777`, built on `04adae8c48be92a9353623df78e3eaaae3f776a1`, with no members. Confirmed HEAD and clean worktree against the current batch record. No fetch, rebase, code edit or commit was performed by B. Re-read the required holder artifacts and reused the gathered walk-resume owner and all five leaf briefs. Started `akrogon verify --attempt dd60939d-466d-4970-918d-a4a08def19a9` on this holder-only head.

Full merge verification passed: `verify merge 916a0e59b5f0fe6819f6a55d217bc443bb12a777: green`. Required `verify` command exited 0, kept log `/home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-verify-1792266169483-2067022.log`, read back with `akrogon log`. The complete configured framework verification ran through the integration suites, including the long content/site-capture cases, and finished green. No advisory failures are configured. No mechanical repairs were needed.

`akrogon phase phase-reconcile merged --slot B --check --attempt dd60939d-466d-4970-918d-a4a08def19a9` returned `ok`, confirming the green receipt, tested top and pushed-range trailer checks. Completion-owner briefs are gathered. Proceeding to the command-owned fast-forward push.
