# Review B

Base: `a0d51d5ccb7757d64aa22682273c4d97642f0da4`
Reviewed head: `127c09e214daeb1e823afd366797e5c2af95517e`
Phase: initial `check.review`, 2026-10-25. Verdict: **fix**.

Read the brief, design, plan, implementation report, median table, changed code, reference index, hooks AREA/README, validation docs and testing guide. Debate is disabled, so no positions or rebuttal are expected. No peer review was read. No code was changed or committed.

## Fixes

### F1 — The shard split fails its individual keep-rule

Source: the actual full verification runs recorded in `implementation/report.md`, under “Commands and full-run results” and “Keep-rule verdicts”. The shard-only revision `be0ce71e4` took **295.0 s core / 33.4 s cheap**, against the unsharded base's **284.3 s core / 26.8 s cheap**. It was green but slower. The final **219.1 s core / 27.3 s cheap** run also changes all four rest lists, so it cannot show that retaining the split improves the re-dealt layout. There is no full run of the re-dealt layout without sharding.

Consequence today: the branch retains an independently unproven scheduling change, and the report calls it kept by a comparison that includes a different change. Host load explains uncertainty in the shard-only measurement but does not satisfy “green and shorter”. This violates brief criterion 2, the design's suite-reshape keep-rule, and plan D3's separate keep/drop decisions. The reordered implementation does not preserve that proof.

Evidence read back with `akrogon log`:

- `check verify-before: 0` — `implementation/check-verify-before-1792884310674-903010.log`: staged cheap 26.8 s, core 284.3 s, exit 0.
- `check verify-split: 0` — `implementation/check-verify-split-1792884898230-1272754.log`: staged cheap 33.4 s, core 295.0 s, exit 0.
- `check verify-redeal: 0` — `implementation/check-verify-redeal-1792885214482-1603941.log`: staged cheap 27.3 s, core 219.1 s, exit 0.

Apply the planned drop rule to the split and its dependent structural assertions/docs, then prove the retained re-deal with the planned full command and update the report. A correction to test expectations belongs to A under the repair split. If A proposes a different proof command, record the correction and equivalence evidence under the plan.synthesis rule. The faster combined run alone cannot justify both moves separately.

## Verification and contracts

- Lane accounting: all **126** old members remain exactly once, with no additions or losses. Summing the rounded recorded medians gives new lane totals **236.6 / 236.4 / 236.5 / 236.4 s**. The emdash unit/e2e pair remains adjacent and ordered in rest-a. Cheap/core composition and isolation flags remain intact. `check review-b-lane-accounting: 0` — `implementation/check-review-b-lane-accounting-1792885382461-1827260.log`, read back with `akrogon log`.
- Read all six cited cost-leaf merge logs through `akrogon log` and checked their stage walls and representative factory/emdash member samples against the median artifact. The report supplies their revisions and paths. The small differences between reported lane sums and sums of the rounded table do not change the assignment or outcome.
- Discovery/verdict evidence: the base log has **4540 pass, 0 fail, 300 files**. The split log has **1672 + 2870 = 4542 pass, 0 fail, 114 + 186 = 300 files**. The two extra tests are the net new structural cases in this diff. Both shards are nonempty, use complementary indices over the same directory/ignore/timings inputs, and have 4 workers each. This supports discovery and green verdicts, but not F1's timing claim.
- Current proof evidence is available after the latest changes: `check shard-structure-2: 0` — `implementation/check-shard-structure-2-1792884530397-1224231.log` (44 tests across the three changed test files); `check redeal-structure: 0` — `implementation/check-redeal-structure-1792884958241-1602633.log` (27 verify-aliases tests); both later full runs also exercise these cases. Read all these logs back. The earlier shard-structure red is caused by this diff and has a subsequent green result after the coverage-helper repair.
- Required configured check: existing `akrogon verify` receipt is green on reviewed head `127c09e214daeb1e823afd366797e5c2af95517e`; read `implementation/check-cheap-1792885309088-1810796.log` through `akrogon log`. No code changed during review and no missing check evidence requires another suite run. No merge_checks were run.
- Changed behavior is documented in `.claude/hooks/AREA.md`; its shard description matches the scripts. Read the linked hooks README and `.claude/docs/validation.md`. One command listed the AREA's inline path references from the root: `check review-b-area-path-check: 0` — `implementation/check-review-b-area-path-check-1792885370743-1823643.log`, read back. Full repository file pointers exist. Absent runtime `.spec/` paths, the `<module>` naming template, and shortened contextual filenames are not new dead repository links or consequences of this diff.

## Test-Change trailers

Inspected `a0d51d5ccb7757d64aa22682273c4d97642f0da4..HEAD` and the path rule in akrogon's `src/test-files.ts`. All three changed test files match the rule.

- `f3c75858896efdc1f0603daff6550915782c12a4`: `.claude/hooks/tests/verify-aliases.test.ts` — “brief criterion 2/design B F12 — asserts the two-shard selftest structure and shard-family completeness the leaf must land or drop”. The cited outcome supports the structural assertion changes.
- Same commit: `.claude/hooks/tests/parallel-selftest-exit.test.ts` — “brief criterion 2 — re-expresses parallel wiring per shard member and the <=8 worker sum”. The worker bound and failure propagation remain covered.
- Same commit: `.claude/hooks/tests/run-with-checkout-guard.test.ts` — “brief criterion 2 — per-shard-member checkout-guard prefix pin”. This follows the planned per-shard guard placement.
- `be0ce71e433a992dd000319a9398b09f876d569b`: `.claude/hooks/tests/verify-aliases.test.ts` — “same commit as plan tests — coverage-key repair for complementary shard families”. The wording misidentifies the commit relationship, but the helper change is supported by the locked complementary-shard outcome and the recorded false-conflict red followed by green. It does not delete an independently judged expectation.

Scope/commit evidence: `check review-b-scope: 0` — `implementation/check-review-b-scope-1792885334893-1820155.log`, read back. No lesson removals, operator actions, or retained Nits.

## check.repair — 2026-10-25

Read both initial reviews. A reports no Fixes; B's F1 is the only blocking finding. The worktree is clean and remains at reviewed head `127c09e214daeb1e823afd366797e5c2af95517e`. No repairs or commits were made in this pass.

Evidence: `check repair-b-handoff-scope: 0` — `implementation/check-repair-b-handoff-scope-1792885462996-1901108.log`, read back with `akrogon log`. The live scripts and all three changed test files still require the shard composition. Dropping it requires correcting those expectations together with the script and AREA description. Splitting that change would leave the suite knowingly red.

### Handed to A

- F1: apply the split's planned drop rule, correct the dependent expectations in `verify-aliases.test.ts`, `parallel-selftest-exit.test.ts` and `run-with-checkout-guard.test.ts`, and update the scripts/docs/report. Exception: correction of a test expectation is reserved to A. Brief criteria 2 and 4 also need the missing full capture of the retained re-deal without sharding, using the existing planned `run-with-root-state-guard.ts` / `run-verify-stages.ts` command, with revision, load, stage results and keep/drop decision recorded. No new machinery or operator action is required.

No independent B-repairable Fix remains. No tests were rerun on this unchanged head. The existing green receipt is retained as evidence for that head, while the missing timing outcome remains open for A. Route to `check.fix`.

## Re-check after check.fix — 2026-10-25

Verdict: **ready**. F1 is resolved. No new Fixes, retained Nits or operator actions.

Prior reviewed base/head: `a0d51d5ccb7757d64aa22682273c4d97642f0da4` / `127c09e214daeb1e823afd366797e5c2af95517e`.
Handed-off base/head: `bcdfb8e16e3e9c733e2be8dfad73046d35ebae35` / `ab5a3874fe41ed91690e16fa7fa115c2c0c7a5f3`.

Computed `git range-diff a0d51d5ccb7757d64aa22682273c4d97642f0da4..127c09e214daeb1e823afd366797e5c2af95517e bcdfb8e16e3e9c733e2be8dfad73046d35ebae35..ab5a3874fe41ed91690e16fa7fa115c2c0c7a5f3`. All three previously reviewed commits match unchanged; only `ab5a3874f` is added. Reviewed that repair, excluding main's commits. Evidence: `check recheck-b-range: 0` — `implementation/check-recheck-b-range-1792886903413-2654602.log`, read back with `akrogon log`.

The repair removes both shard aliases, restores the single guarded `bun test --isolate --parallel=8` command, and restores all three affected test files and the AREA description exactly to the handed-off base. The rest lists and regenerated timings remain. The report now drops the split by its failed timing comparison and records the missing unsharded re-deal run.

Verification evidence read with `akrogon log`:

- `check verify-redeal-solo: 0` — `implementation/check-verify-redeal-solo-1792886843508-2453701.log`: cheap **26.7 s**, core **214.9 s**, both exit 0 on repaired head. This is shorter than the recorded unsharded baseline's cheap **26.8 s** / core **284.3 s**. Report records revision, date and load. Lane walls are **175.48 / 198.03 / 211.42 / 214.88 s**; rest-d is the slowest member, close to rest-c. The chart outcome remains the door's assessment.
- That current full run executes the restored structural cases, including once-only coverage, no lost base files, staged cheap failure, emdash ordering, parallel failure propagation and the checkout-guard pin. Unsharded selftest is **4540 pass, 0 fail, 300 files**, matching the original unsharded count. The older `check drop-targeted: 0` log (42 tests) is supplementary; the post-rebase full run supplies current proof.
- Required leaf receipt `df642faa-6da0-460a-af1b-0e20a6a9ed93` records repaired SHA `ab5a3874fe41ed91690e16fa7fa115c2c0c7a5f3`, setup 0, cheap exit 0 and completion. Read its `implementation/check-cheap-1792886883313-2647632.log`. Receipt evidence: `check recheck-b-receipt: 0` — `implementation/check-recheck-b-receipt-1792886917595-2655335.log`, read back. The earlier lookup in `recheck-b-contracts` queried `head`/`tree` rather than the receipt's `sha` field, hence its empty match; this corrected lookup confirms the receipt.

Repair `Test-Change` trailers in `ab5a3874f`:

- `.claude/hooks/tests/verify-aliases.test.ts`: “B F1 keep-rule drop — restore unsharded membership/spine pins”.
- `.claude/hooks/tests/parallel-selftest-exit.test.ts`: “B F1 keep-rule drop — restore single-runner wiring pin”.
- `.claude/hooks/tests/run-with-checkout-guard.test.ts`: “B F1 keep-rule drop — restore single-body guard pin”.

Each cites F1's real measured keep-rule failure and restores the tests for the retained behavior. Removed shard expectations describe a dropped experiment; existing regression protections remain. No proof command was changed.

Reopened `.claude/hooks/AREA.md`; its restored description matches the live command. The single path-listing command and base-equality check are kept in `check recheck-b-contracts: 0` — `implementation/check-recheck-b-contracts-1792886913153-2654935.log`, read back. Absent runtime/template/contextual references have the same disposition as the initial review. No other documented behavior changed in the repair. No code was changed or committed in this re-check, and current proof/receipt evidence makes another test run unnecessary.
