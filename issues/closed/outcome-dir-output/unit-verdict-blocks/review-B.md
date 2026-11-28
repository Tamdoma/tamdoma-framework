# Slot B initial review

- Base `7addeb478897f7af827d9ad419cae3697520c6c1`
- Reviewed head `7e022facbab5e3c5330c1654cf1fc478afe2b172`
- Verdict `fix`

## Fixes

1. **F1. An unchanged-log recheck can pass and commit a voided sibling.** Deliver the missing file after a blocked batch and edit or regenerate an already delivered sibling before running the existing recheck CLI. This combines the brief’s criterion 6 recovery with the external artifact edit that the existing evaluator tests and the design’s store rule treat as drift. The store correctly keeps the sibling’s original same-key proof, but `evaluateAttempt` returns the fresh candidate (`unit-outcomes.ts:688`, `:727`) and completion only checks its disposition (`skill-completion.ts:375`). The diagnostic confirmed that recheck prints `completed`, stamps the sibling as verified, and commits its edited bytes while `readOutcomes` reports the sibling non-current. `advance-phase` then refuses coverage for that sibling, and another recheck refuses with `completion already passed`. This violates design decision 1a and the brief’s requirement that completion agree with unit outcomes. Keep the completed same-key proof pinned and make the verdict honor its current status. Evidence: `check review-b-recovery-probes: 1 implementation/check-review-b-recovery-probes-1795578892719-2374774.log`, F1 diagnostic observed the failure sequence.
2. **F2. A corrected design log leaves package files out of the step commit.** The #875 design repair produces font files as well as `manifest.json`. The live handoff producer declares the package as `outputs.deliverable_dir` but points its work item only at `manifest.json` (`.claude/skills/design-satellite-homepage/scripts/design-prep.ts:367`). `resolveStepOutputs` prefers that single work-item path over the deliverable directory, and the two default subroutines declare no `outputs_written` roots (`.claude/hooks/infrastructure/step-baseline.ts:64`). Correcting the log to list the font file then lets recheck pass without including that file in the step commit. A fixture using the same file-level ownership reproduced the untracked font after the real recheck. Criterion 2 requires every unit output in that step commit. T-I1 currently starts with an empty output list and only commits the one declared path per unit, so it misses this failure. Evidence: `check review-b-recovery-probes: 1 implementation/check-review-b-recovery-probes-1795578892719-2374774.log`, F2 diagnostic failed on the untracked `font.woff2`. Source: [#875 intake](../../../chart/outcome-dir-output/INTAKE.md).
3. **F3. A primary failure drops unit evidence from the dispatch record.** A batch log can report a mix of done and failed units with residue, as described in `.claude/skills/_shared/log-facts-contract.md:9` and represented by `.claude/hooks/tests/fixtures/unit-outcome/ordinary-batch/files/spine/logs/round-1.md`. When a done unit in that log lists a directory or missing path, `skill-completion.ts:452` chooses the primary failure through `??` before reaching the unit evidence. The diagnostic confirmed that the evaluator records the unit unresolved while the dispatch’s `failure_evidence` contains only the residue line. The operator loses the unit and path that the brief and design decision 1a require in that record. Keep the primary verdict order and retain the unit evidence. Evidence: `check review-b-partial-evidence: 1 implementation/check-review-b-partial-evidence-1795578993086-2396276.log`.
4. **F4. Criterion 5 has no assertion on what gets stored.** T-F1 covers the evaluator throw and the two returned dispositions (`.claude/hooks/tests/unit-outcomes.test.ts:1019`). It would pass if the evaluator returned those dispositions but omitted the directory-bearing failed unit or its sibling from the persisted store. The brief requires both units to be recorded for this scenario. Assert the saved dispositions through the existing store reader in T-F1.

## Verification

- Ran both planned proof commands as written after the configured setup. `check review-b-criterion-hook: 0 implementation/check-review-b-criterion-hook-1795579016603-2403673.log` (7 pass) and `check review-b-criterion-evaluator: 0 implementation/check-review-b-criterion-evaluator-1795579016320-2403676.log` (36 pass).
- Read the implementation’s red-first logs for both files. The reported full hook run shows 5,963 passed, 8 skipped, and 0 failed. The configured leaf receipt for the reviewed head is green (`check-cheap-1795578688671-2273685.log`). No runner filters or settings changed in the diff. The proof commands stayed the same. The fixture path corrections match the directory policy and the evaluator’s path resolution, with the criterion 2 proof gap under F2.
- Read the checked-in documentation from the reference index through the Hooks and Skills areas, Post-Skill Verification, and the log-facts contract. No checked-in documented behavior needs correction. No AREA files or lesson lines changed.
- `git diff --check origin/main...HEAD` passed. Both diagnostics used temporary fixtures and local commands. The reviewed branch has no review edits.

## Test-Change trailers

| Commit | Path | Source judgment |
|---|---|---|
| `214884873c` | `.claude/hooks/tests/unit-outcomes.test.ts` | Criteria 1, 3, 5, and 6 support the added evaluator cases. Existing assertions are untouched. F4 identifies the missing persistence check. |
| `214884873c` | `.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` | Criterion 1 invalidates the deleted directory-raises expectation and its fixture switch. T-F2 covers the replacement directory disposition and path. |
| `7e022facba` | `.claude/hooks/tests/unit-verdict-blocks.test.ts` | The step baseline excludes `.spec/`, so the selected outputs need committable roots for criterion 2. F2 identifies the omitted package-file scenario. |
| `7e022facba` | `.claude/hooks/tests/unit-outcomes.test.ts` | The fixture supplies an absolute output root, so the absolute page path in T-F3 is consistent with the actual path returned by `unitPathOf`. |

## 2026-11-25 check.repair

Slot A reported no Fixes. Its N1 overlaps F3’s evidence-ordering concern. F4 is a proof-only correction for the existing evaluator test and remains with B.

### Repaired by B

- **F4** In commit `3a7296e661cecd102ffa6da9a18625f4a9087b7a`, T-F1 keeps its returned-disposition checks and reads the persisted store to check the directory-bearing unit is `failed` and its sibling is `complete`, as criterion 5 requires. The existing evaluator runner and full set of 36 cases were used throughout. A temporary change omitted the directory-bearing failed unit from the store while preserving the returned dispositions. The old proof passed on that change, and the corrected proof failed at the new store assertion. With the temporary change removed, the full evaluator file passed on the committed head.
  - Old proof with omission: `check repair-b-f4-old-proof-mutation: 0 implementation/check-repair-b-f4-old-proof-mutation-1795579154080-2429339.log` (36 pass).
  - Corrected proof with omission: `check repair-b-f4-red-mutation: 1 implementation/check-repair-b-f4-red-mutation-1795579154517-2429522.log` (T-F1 failed, 35 pass).
  - Corrected proof on committed head: `check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1795579175574-2436502.log` (36 pass).

### Handed to A

- **F1** Repair the verdict’s use of the fresh outcome when the stored proof is voided. This needs a product change and a new replay case covering a changed sibling under the unchanged log.
- **F2** Repair the design package’s step-commit coverage. This needs a product change and a corrected directory-to-files replay proof that checks the package file as well as the manifest and sibling outputs.
- **F3** Keep unit evidence alongside the primary failure in the dispatch record. This needs a product change and a mixed-residue completion case that checks the persisted evidence.

## 2026-11-25 check.review after repair round 1

- Reviewed base `5145ea0a4c700512603ff551ac3aa0d51c02b31f`
- Reviewed head `5fc4185e557fc6f25dbbe565af0b894950075efc`
- Verdict `fix`

### Earlier findings

- **F1** T-J1 blocks the unchanged-log replay over a voided sibling. T-E still passes for redelivery with a current sibling, and T-G3 keeps the original same-key proof pinned.
- **F2** T-I1 now starts with a directory in the DONE log, corrects it to the file list, commits a newly written package file and both unit work-item files, and closes the phase. F5 covers the ownership regression introduced by this repair.
- **F3** T-J2 keeps the primary residue and the unit and directory details in the stored failure evidence.
- **F4** The rebased commit `dc655e4db5` has the same patch as `3a7296e661`. T-F1 asserts both saved dispositions and passes on the reviewed head.

### Fixes

- **F5. The expanded step commit absorbs pre-existing package edits.** The live design repair works on an existing package and lists every package file in its DONE log, including files it preserves. Its handoff names only `manifest.json` as the work-item path, so the font files are outside the current admission scan. If an operator edits a tracked font before dispatch and the worker preserves it, the corrected log still lists it. The new `freezeStepOutputs` scan adds it at completion time (`.claude/hooks/infrastructure/step-commit.ts:280`), then `classifyFrozen` treats its missing baseline entry as evidence it was clean or absent at admission (`.claude/hooks/infrastructure/step-baseline.ts:373`). It silently commits the operator’s edit under the worker’s step. The temporary replay fixture confirmed that the newly written font was committed and that `HEAD` also held the untouched pre-dispatch edit. This violates the step-commit ownership contract (`.claude/docs/validation.md:72`). Keep criterion 2’s package-output coverage within roots whose ownership and baseline were established at admission. Proof: `check recheck-b-f5-baseline: 1 implementation/check-recheck-b-f5-baseline-1795583248606-1670507.log`. Live sources: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:367` and `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md:30`, `:48`.

### Verification

- Computed the range-diff from the original base and reviewed head to the rebased base and head. Both original patches match. The seven added commits include B’s F4 patch and A’s repairs. `check recheck-b-range: 0 implementation/check-recheck-b-range-1795583193849-1454258.log`.
- Read `check red-checkfix-corrected: 1 implementation/check-red-checkfix-corrected-1795582625267-476074.log`. The corrected cases failed at T-J1’s recheck verdict, T-I1’s missing package-file commit, and T-J2’s missing unit evidence before the product repairs.
- Ran both unchanged planned commands and the adjacent gate-input suite. `check recheck-b-hook-proof: 0 implementation/check-recheck-b-hook-proof-1795583249049-1670459.log` (9 pass), `check recheck-b-evaluator-proof: 0 implementation/check-recheck-b-evaluator-proof-1795583248684-1670461.log` (36 pass), and `check recheck-b-gate-proof: 0 implementation/check-recheck-b-gate-proof-1795583249134-1670460.log` (8 pass).
- Read the full hook suite summary on the reviewed head (5,965 passed, 8 skipped, 0 failed) and the reported green leaf receipt (`implementation/check-cheap-1795583133443-1366962.log`). The separate ownership diagnostic is red for F5. `git diff --check` passed.
- The reference index still leads to the applicable Hooks and validation docs. No AREA files changed. The validation doc describes the admission-baseline invariant that F5 breaks.

### Test-Change trailers in the repair diff

| Commit | Path | Source judgment |
|---|---|---|
| `dc655e4db5` | `.claude/hooks/tests/unit-outcomes.test.ts` | Criterion 5 supports checking both saved dispositions. Same patch as B’s proven correction. |
| `8605d7eb66` | `.claude/hooks/tests/unit-verdict-blocks.test.ts` | Criterion 2 and #875 require the package file in the step commit. F1 and F3 support their added replay and record cases. |
| `2770b2024d` | `.claude/hooks/tests/unit-verdict-blocks.test.ts` | #875 requires a directory in the initial log. The recheck CLI contract uses exit 1 for a blocked replay. Both corrected cases failed against the pre-repair product. |
| `5fc4185e55` | `.claude/hooks/tests/gate-input-scope.test.ts` | The fixture shares one unit store between cases. Clearing it for the staleness case isolates the existing gate assertion from a separate unit-outcome block. All eight gate tests pass with their existing assertions. |

## 2026-11-25 check.repair after round 1

F5 is the sole open Fix on `5fc4185e557fc6f25dbbe565af0b894950075efc`. T-I1 covers the newly written font. The step-baseline C1 case covers pre-existing edits within an admission root. Neither covers an unchanged pre-dispatch edit in a package file first added to the scan at completion. The retained F5 diagnostic showed the working-tree bytes in `HEAD` after recheck (`check recheck-b-f5-baseline: 1 implementation/check-recheck-b-f5-baseline-1795583248606-1670507.log`).

### Handed to A

- **F5** Fix the package-output admission and commit ownership together with a regression test. Run a directory-to-files replay with one new package file and one pre-dispatch dirty tracked package file listed in the same corrected log. Verify the new file reaches the step commit, the dirty file’s prior bytes stay in `HEAD`, and its working-tree edit remains local. This needs a product change and a proof that covers both results on the same replay.

## 2026-11-25 check.review after repair round 2

- Base `5145ea0a4c700512603ff551ac3aa0d51c02b31f`
- Prior reviewed head `5fc4185e557fc6f25dbbe565af0b894950075efc`
- Reviewed head `99667e0a33077ff896ab3ff2dfc4409b88e9fb30`
- Verdict `fix`

### Earlier findings

- **F5** The corrected T-I1 is red against the prior product and green on the reviewed head. The step commit contains the font created during dispatch and both work-item files. The dirty tracked font retains its original bytes in `HEAD` and its edit in the working tree at the end of the recheck. The same test then closes the phase. F1–F4 still pass in the two planned suites.

### Fixes

- **F6. Separate batches for one site's pages now block each other's step commits.** The production `content-writing` phase is parallelizable (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:30`). Its producer puts every page for one site under `<site>/04-content/pages/`, sets the manifest output root to the network, and emits separate batches when a site's pages exceed the eight-unit cap or fit splits the batch (`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:325`, `:1136`, `:1157`). Those batches have disjoint files in a shared nested directory. The repaired `resolveStepOutputs` widens both to that directory because it differs from the network root (`.claude/hooks/infrastructure/step-baseline.ts:133`). Admission stamps the common directory as an overlap, and the verified completion holds both pages as `overlapping dispatch`. The diagnostic admitted two batches over one manifest, wrote both assigned pages, and completed the first. Its verdict passed, both paths were frozen as holds, and `HEAD` still pointed to the fixture's initial commit. This breaks the existing batch step-commit isolation contract while both batches are open. Preserve file-level ownership for nested page batches and keep the proven package coverage from F5. Evidence: `check round2-b-nested-batch: 1 implementation/check-round2-b-nested-batch-1795584138942-1979573.log`. The existing green batch-isolation test only places files directly under `output_dir`.

### Verification

- Reviewed the four commits since the prior head. Both planned commands passed on the current head: `check round2-b-hook-proof: 0 implementation/check-round2-b-hook-proof-1795584139513-1979521.log` (9 pass) and `check round2-b-evaluator-proof: 0 implementation/check-round2-b-evaluator-proof-1795584139135-1979522.log` (36 pass).
- Read `check red-f5-corrected: 1 implementation/check-red-f5-corrected-1795583715203-1738557.log` (the corrected ownership assertion fails on the pre-repair product) and `check green-f5-selftest-v2: 0 implementation/check-green-f5-selftest-v2-1795583985282-1848441.log` (6,010 pass, 8 skip, 0 fail). The reviewed head has a green leaf receipt (`implementation/check-cheap-1795584017863-1949022.log`). `git diff --check` passed.
- No AREA files changed. Read the applicable step-commit contract in `.claude/docs/validation.md` and the production page-batch sources above.

### Test-Change trailers in the repair diff

| Commit | Path | Source judgment |
|---|---|---|
| `37e788bfd2` | `.claude/hooks/tests/unit-verdict-blocks.test.ts` | F5 and the admission-baseline contract require the fixture to cover the pre-dispatch dirty font alongside the new file. |
| `44d8aae76b` | `.claude/hooks/tests/unit-verdict-blocks.test.ts` | Moving the edit before admission and expecting it in working-tree status corrects both premises to match F5. The corrected test fails before the product change and passes afterward. |

## 2026-11-25 check.repair after round 2

F6 is the sole open Fix on `99667e0a33077ff896ab3ff2dfc4409b88e9fb30`. The existing batch-isolation proof puts files directly under `output_dir`. The overlap proof covers genuinely shared roots. Both miss distinct files from separate batches under a shared nested parent. The retained diagnostic shows both files held as overlapping and no first step commit (`check round2-b-nested-batch: 1 implementation/check-round2-b-nested-batch-1795584138942-1979573.log`).

### Handed to A

- **F6** Fix admission ownership and add the missing regression together. Admit two concurrent batches with disjoint page files inside the same nested directory. Verify each passing completion commits only its assigned files. Retain admission-time ownership of the design package and the F5 replay proof that commits the new font while leaving the pre-dispatch edit local. The code needs to distinguish a declared package directory from a shared parent inferred from a file path.

## 2026-11-25 check.review after repair round 3

- Base `5145ea0a4c700512603ff551ac3aa0d51c02b31f`
- Prior reviewed head `99667e0a33077ff896ab3ff2dfc4409b88e9fb30`
- Reviewed head `b38129ce3edbee38da398a84131573ff691bedc3`
- Verdict `ready`

**F6 resolved.** The satellite page producer emits batches against a common manifest with one path per page. The admission code now uses the other units in that manifest to retain file-level roots when pages in the same parent are split across handoffs. T-K2 opens both dispatches, writes both pages, and proves that each completion commits its own page. It failed on the prior product at the overlapping-dispatch hold (`check red-f6-repro: 1 implementation/check-red-f6-repro-1795584327862-1992800.log`). The design-package producer's per-site paths still get package coverage at admission. T-I1 confirms the new package file is committed and the prior dirty edit stays local through recheck. F1–F4 also pass in the planned suites.

- Hook proof `check round3-b-hook-proof: 0 implementation/check-round3-b-hook-proof-1795585300602-2891744.log` (10 pass, including T-K2 and T-I1).
- Evaluator proof `check round3-b-evaluator-proof: 0 implementation/check-round3-b-evaluator-proof-1795585300105-2891742.log` (36 pass).
- Step-commit ownership, baseline and retry suites `check round3-b-step-ownership: 0 implementation/check-round3-b-step-ownership-1795585302195-2891741.log` (43 pass).
- Read the recorded full hook summary (6,011 passed, 8 skipped, 0 failed) and the green leaf receipt for the reviewed head (`implementation/check-cheap-1795585246408-2243596.log`). `git diff --check` passed.

The `Test-Change:` trailer on `ae106aa529` cites F6 and the existing batch step-commit isolation contract. T-K2 adds the missing nested-parent case without changing an existing assertion. Read the step-commit ownership contract in `.claude/docs/validation.md` and traced the live design and page handoff producers. No documented behavior changed. No remaining findings in the repair diff.

