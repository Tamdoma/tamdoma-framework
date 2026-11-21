# Slot B review

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`. Reviewed head `860062413d76a7589254a3e3370039e54755d53f`. Verdict **fix**.

## Fixes

- **F1. History parsing can delete a consumer-owned file.** The production release builder copies valid Git paths from the main tree into the release tree (`scripts/release-build.ts:62–72`). In `scripts/run-factory-update.ts:685`, the raw log parser strips a leading newline from the *pathname* token. That byte belongs to the name. The reader can attribute the shipped mode and blob to a different path, and the retired-file planner removes that path on a tuple match (lines 426–434). I used the release builder to ship and then retire a newline-prefixed root file while a scratch consumer tracked the same bytes under the name without the newline. The base preview left the consumer file alone. The reviewed preview scheduled it for removal, and the normal update completed and deleted it. This breaks C2 and the documented retired-path behavior. Keep pathname bytes intact when consuming a raw diff pathname and prove the retired-file behavior fails before and passes after. Kept evidence `implementation/check-review-b-retired-path-apply-1795288717733-1210262.log` (exit 1).
- **F2. The factory suite goes red once this change is on main.** `test/history-read-harness.ts:152–157` selects the comparison reader from the run's `AKROGON_BASE` or `merge-base HEAD main`. Both can include the new reader after landing. The normal suite automatically imports the count fixture, whose line 30 requires the comparison reader to use different counts. A scratch checkout with `main` at the reviewed head and no `AKROGON_BASE` reproduced that exact failure using the existing fixture command. The same moving reference also makes parity compare the new reader against itself. This breaks the C1/C2 proofs and the next run of the factory suite on main. Keep the positive process-count proof runnable on main and use a stable pre-change comparison for parity. Kept evidence `implementation/check-review-b-post-merge-count-1795288574590-1176662.log` (exit 1).
- **F3. The parity fixture exercises one two-parent release.** C2 explicitly requires an own test with at least two published two-parent releases. `test/history-read-parity.fixtures.ts:19` calls `buildChain`, whose line 83 is its only merge. I checked the resulting first-parent range and found one merge. Add the missing two-release case with the existing fixture tools and run the same parity command against a stable base reader. Kept evidence `implementation/check-review-b-history-fixture-shape-1795288678838-1201589.log` (exit 0, `firstParentMergeCount=1`).

## Verification

- Read the `admin-factory-update/SKILL.md` command and preview contract from the reference index's skills area. F1 changes the documented retired-path behavior. No `AREA.md`, package script, runner filter, install step, or shallow-fixture expectation changed.
- The configured `cheap` check has a green receipt at the reviewed head (`fda333e3-ebd4-4ab7-b465-99ca1ef59c35`, `implementation/check-cheap-1795288467673-1129060.log`). No grant use or paid launch appears in the report, kept checks, or timing ledger.
- Read the successful final `bun run test:factory-update` log. It executed all four new history fixtures and the old-genesis project-wrangler case with the imported 120,000 ms cap. The suite went from 60 passed and 0 skipped in 575.673 s at load 25/32/30 to 64 passed and 0 skipped in 115.932 s at load 36/39/36. Logs `implementation/check-factory-update-baseline-1795287851279-4069993.log` and `implementation/check-factory-update-after-1795288433339-1055523.log`. The final suite ran on the reviewed tree after the parity and refusal fixture edits. The original-cap reduction has direct red evidence from the per-commit runner (`implementation/check-project-wrangler-120s-1795287608065-254764.log`, `ETIMEDOUT`).
- I reran the four named direct fixture commands on the reviewed head. All four passed with the pre-change base selected and counts 4/4 versus 8/18. The pre-change count also failed the positive assertion in `implementation/check-history-read-count-1795287434074-161945.log`. The latest direct run is `implementation/check-review-b-current-history-fixtures-1795288679269-1201591.log` (exit 0). C4 and C5 exercised the same commands and the unchanged suite cases. The kept red logs show the missing Git stderr and copied runner's out-of-folder import respectively.
- C3's recorded size estimate assumed fixed-length 200-byte paths. Direct measurement of the fixture's actual Git command gave 1,799,082 bytes and records crossing all three 524,288-byte boundaries. The final parity run returned the full comparison set. The current fixture meets the chunk criterion. Use the measured dimensions when updating the report for F3. Evidence is in the fixture-shape and current-fixtures logs above.
- `git diff --check` passed. Review diagnostics used scratch repositories, including the apply proof in F1. The worktree remained clean.

## Test-Change trailers

Paths below are relative to `.claude/skills/admin-factory-update/`. Each matches the installed `src/test-files.ts` rule because it is under `test/`.

| Commit | File | Cited source and judgment |
| --- | --- | --- |
| `eaee97a842` | `test/history-read-harness.ts` | Brief, shared probe/shim/chain builders. Valid for new proof helpers. The moving comparison selection is F2. |
| `eaee97a842` | `test/history-read-count.fixtures.ts` | C1, fixed count across chain lengths. Valid source. F2 breaks it after landing. |
| `eaee97a842` | `test/history-read-parity.fixtures.ts` | C2/C3, parity and multi-chunk output. Valid source. F2 and F3 limit the kept proof. |
| `eaee97a842` | `test/history-read-refusals.fixtures.ts` | C4, failed-read and off-chain messages. Valid source. The off-chain input was corrected at head. |
| `eaee97a842` | `test/history-read-alone.fixtures.ts` | C5, scripts-only execution. Valid source. |
| `eaee97a842` | `test/fixture-harness.ts` | C6, export the existing 120,000 ms value. Valid source. |
| `eaee97a842` | `test/project-wrangler.fixtures.ts` | C6, use the harness cap in place of 600,000 ms. Valid source. The genesis, installs, and assertions are unchanged. |
| `860062413d` | `test/history-read-parity.fixtures.ts` | Counts against the base reader. C3 requires the full set of paths that shipped. The old count assumed every requested path shipped, but the chunk history omits `kept.txt`, `dropped.txt`, `side.txt`, and `f0.txt`. The base set is the right expected result once F2 is repaired. The trailer's off-chain clause describes the separate refusals edit. |
| `860062413d` | `test/history-read-refusals.fixtures.ts` | Moves genesis onto the side branch. C4 requires that first-parent exclusion, and the previous setup used a first-parent ancestor. Valid correction. |

## 2026-11-21 check.repair

The review covered base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50` and head `860062413d76a7589254a3e3370039e54755d53f`. Slot B's repaired head is `3f3dd7ca02f428702e0cdd2ac7e66d17687dba6c`.

- **F1 repaired.** Reproduction commit `310fa994b` uses the existing publisher and updater to retire a file with a leading newline. The consumer tracks both the real shipped file and a separate file with the same bytes under the name without the newline. On the reviewed product, the fixture failed because the update deleted the consumer-owned file (`implementation/check-repair-b-retired-path-red-1795288860440-1308345.log`, exit 1). Fix commit `3f3dd7ca0` preserves the raw pathname token. The same fixture passed on that commit and verified that the updater removed the retired shipped file and kept the consumer-owned one (`implementation/check-repair-b-retired-path-green-1795288881992-1326204.log`, exit 0).
- Reran the direct C1–C5 fixtures at the repaired head. All four commands passed with the original base selected. The process count stayed 4/4 versus the base's 8/18 (`implementation/check-repair-b-history-fixtures-1795288887476-1326206.log`). These runs still use the comparison and release shape discussed in F2 and F3.
- `bun run test:factory-update` ran solo on the repaired head. It passed all 65 fixtures, including the shallow refusal, the old-genesis case with the 120-second cap, and the new regression. It took 191.287 s at starting load 43.33/24.13/27.20, compared with the 575.673 s pre-change baseline at load 25/32/30. Kept evidence `implementation/check-repair-b-factory-suite-1795289084055-1336631.log` (exit 0). No grants or paid launches were used.

### Handed to A

- **F2** requires a correction to existing test expectations. The C1 count fixture expects a moving comparison revision to retain the old process counts, and C2/C3 parity takes its expected tuples from the same source. Use the original pre-change reader as the stable comparison and rerun the existing count and parity fixtures, including the post-landing checkout that reproduced F2.
- **F3** is the missing C2 case on existing tools. Use `history-read-parity.fixtures.ts`, its probe helpers, and the existing fixture release publisher to compare the two readers on a first-parent history containing at least two two-parent releases.

## 2026-11-21 check.review after repair

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`. Reviewed head `3cb43643c2bf8e5999666c8679385e236f96b594`. Verdict **ready**.

Reviewed the repair diff from `860062413d76a7589254a3e3370039e54755d53f`, including slot B's repair and slot A's change from `3f3dd7ca0`. The branch still has the same merge base. No documented behavior changed in the repair beyond restoring the updater's documented treatment of retired paths.

- **F1 closed.** The raw pathname token keeps its leading newline. The red-first fixture from `310fa994b` passes in the final suite on the fixed updater and checks both removal of the shipped file and preservation of the consumer-owned file.
- **F2 closed.** The fixture materializes the pre-change reader at the original leaf base. I reran the count fixture in a scratch checkout with `main` at the repaired head and `AKROGON_BASE` unset. Counts were 4/4 for the current reader and 8/18 for the pinned reader (`implementation/check-recheck-b-post-merge-count-1795289495487-1779524.log`, exit 0). Production and proof commands retain their entry points.
- **F3 closed.** The added case publishes R2 and R3 on top of R1, asserts the two-parent first-parent shape, and compares the tuple sets against the pinned reader. The direct parity run and final suite passed. To check that the added case detects a missing shipped tuple, I changed only a scratch copy of the reader to drop the marker path. The same parity command failed at the new two-release assertion (`implementation/check-recheck-b-two-release-parity-red-1795289506906-1779516.log`, exit 1). The clean proof is `implementation/check-history-read-parity-two-release-1795289181838-1583646.log`.

The repair trailers cite the real release-builder behavior for the regression in `310fa994b`, the post-landing comparator failure for `history-read-harness.ts` in `3cb43643c2`, and C2's missing two-release case for `history-read-parity.fixtures.ts` in `3cb43643c2`. No fixture expectation was removed by the repairs.

The final factory suite passed 65 fixtures with zero skips and failures, including shallow refusal and old-genesis project-wrangler, in 143.105 s (`implementation/check-factory-update-final-1795289397595-1618157.log`). The configured `cheap` check is green at the reviewed head and tree (`7feaa447-33d9-4b1c-b976-26f4cfc6e83c`, `implementation/check-cheap-1795289428689-1722723.log`). `git diff --check` passed. The worktree was clean and no paid or live operation ran.
