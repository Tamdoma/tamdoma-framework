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

## 2026-11-21 merge attempt 3cdf513d-5913-47c7-af4b-611775114adf

Rebase target `6d1f33ab6693b0b58f39ff4b72960da70db135f7`. Tested top `1cb1df4b83157761e984de4775d14717f72e0aed`. The range-diff from `4884e34c..3cb43643` to `6d1f33ab..1cb1df4b` matches all five commits without patch changes.

The automatic `akrogon verify --attempt 3cdf513d-5913-47c7-af4b-611775114adf` run `c5c0d159-ec31-4b22-bffc-37f46da70f34` reported `bun run framework:verify` exit 1. The only failing script was `test:factory-update` (64 passed, 1 failed), at `wrangler-removed.fixtures.ts:97`: `--check package.json line does not list dep.wrangler under removed=: ""`. All five new history fixtures and the old-genesis fixture passed. Read `implementation/check-verify-1795293021955-4003897.log` with `akrogon log`.

The fixture's install marker makes the root manifest comparison use the pinned installed tree, consumer HEAD, and incoming tree directly. The pin has Wrangler 4.54.0 and the incoming tree omits it at both the reviewed and rebased heads. The changed history read does not provide package provenance for this marker-backed path. No rebase change touched the fixture or root-file planner. The previous full run on the rebase target passed this fixture (`1806f98f-9ee5-4474-8aa4-77e9bfe6a28a`). I found no cause in the leaf diff and retried the same verify command once on the unchanged top.

The retry `akrogon verify --attempt 3cdf513d-5913-47c7-af4b-611775114adf` ran `bun run framework:verify` on the same rebase target and tested top. Run `75969884-8039-4970-aab4-f140f55ca3e2` exited 1 after 807.808 seconds. `test:factory-update` passed all 65 fixtures, including `wrangler-removed.fixtures.ts`. The retry failed only in `hooks:selftest`, at `.claude/hooks/tests/capture-review.test.ts:76`: `satellite record keeps the prior fixture when the verifier exits nonzero` timed out at its 120,000 ms bound, with subprocess status `null` where the test expected `1`. Read `implementation/check-verify-1795293922229-501548.log` with `akrogon log`.

This is the load-sensitive capture-review failure named in the design. The test exercises a recorded replay in a scratch checkout. The leaf touches neither that test nor its runner, replay inputs, or package scripts. On the base's green full-verify receipt `1806f98f-9ee5-4474-8aa4-77e9bfe6a28a`, the same test passed in 113,976 ms. `akrogon verify --attempt 3cdf513d-5913-47c7-af4b-611775114adf --known-red` reused that green base evidence and returned exit 1 (`verify known-red 1cb1df4b83157761e984de4775d14717f72e0aed: fail`). The retry is red and the base does not cover it.

The check.fix handoff is the red hooks self-test on the rebased head. Its narrow runner command is `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts`. The factory-suite assertion that failed in the automatic run passed on retry. No code changed during this merge attempt.

## 2026-11-21 check.review after red merge

Base `6d1f33ab6693b0b58f39ff4b72960da70db135f7`. Reviewed head `1cb1df4b83157761e984de4775d14717f72e0aed`. Verdict **ready**.

- The implementation report records the rejected `bun run framework:verify` command, the original Wrangler assertion and the retry's capture-review timeout, and the unchanged base and head for the rerun. The merge receipts and kept logs confirm both failures. The range-diff from the rejected base/head to the current base/head matches all five patches. The repair diff is empty and the worktree is clean.
- The exact narrow command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` passed on the rejected head in 14.93 seconds. Read `implementation/check-capture-review-repro-1795294011215-2195821.log` (exit 0). The timeout did not reproduce in isolation. No product repair or proof-command correction was applied.
- The refreshed solo `bun run test:factory-update` passed all 65 fixtures, including Wrangler removal and the old-genesis case, in 436.427 s versus the 575.673 s baseline (`implementation/check-factory-update-rebased-1795294452135-2281147.log`). The configured `cheap` check passed at this exact head and tree (receipt `8ae860ca-8f91-485c-a5dd-ca28bd771661`, `implementation/check-cheap-1795294511854-3090369.log`). These runs support returning to merge, where the full verification still gates landing.

## 2026-11-21 merge attempt 94ac9648-c8ca-4694-bdb5-1885efb0db32

Rebase target `6d1f33ab6693b0b58f39ff4b72960da70db135f7`. Tested top `1cb1df4b83157761e984de4775d14717f72e0aed`, tree `c2a69dec6ad98a706b5ed275aaf1f316b71f11e6`. Base, head, and worktree contents match the previous attempt.

Automatic `akrogon verify --attempt 94ac9648-c8ca-4694-bdb5-1885efb0db32`, run `224ac53f-876d-4be2-8521-9238df77ce73`, ran `bun run framework:verify` and exited 1. The only failure was `hooks:selftest`, `.claude/hooks/tests/capture-review.test.ts:76`, test `satellite record keeps the prior fixture when the verifier exits nonzero`: `Expected: 1`, `Received: null`, `this test timed out after 120000ms`. Read `implementation/check-verify-1795299004376-991862.log` with `akrogon log`. The factory suite passed all 65 fixtures.

This is the same failure as full run `75969884-8039-4970-aab4-f140f55ca3e2` on the same head and base. The previous check.fix used `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts`, which passed in 14.93 s. Full verification now reproduced the timeout after that isolated pass. The leaf diff touches only the factory updater and its fixtures. The capture-review test and its replay inputs and runner are outside the leaf diff. The design records this load-sensitive failure.

The same full command already received a retry on the unchanged top in the previous attempt, and the same test has now failed twice. Ran `akrogon verify --attempt 94ac9648-c8ca-4694-bdb5-1885efb0db32 --known-red` for the current attempt. It returned exit 1 (`verify known-red 1cb1df4b83157761e984de4775d14717f72e0aed: fail`). The base's full receipt `1806f98f-9ee5-4474-8aa4-77e9bfe6a28a` was green, with the same test passing in 113,976 ms. The repeated full-verify timeout gates landing. Handoff to A is the capture-review timeout under full verification, with the isolated command above as the narrow reproduction entry point. No code changed during this attempt.

## 2026-11-21 check.review after merge attempt 94ac9648

Base `6d1f33ab6693b0b58f39ff4b72960da70db135f7`. Reviewed head `1cb1df4b83157761e984de4775d14717f72e0aed`. Verdict **ready**.

- The implementation report records the rejected `bun run framework:verify` and the `capture-review.test.ts:76` timeout at 120,000 ms. Merge run `224ac53f-876d-4be2-8521-9238df77ce73` identifies this exact head and base. The worktree is clean. The range-diff matches all five patches, and the repair diff is empty.
- The recorded rerun `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` passed in 18.42 seconds at the same head and base (`implementation/check-capture-review-repro-2-1795299144335-1905565.log`, exit 0). No product change or proof-command correction was applied. The isolated run does not reproduce the full-verify load that triggered the timeout.
- All 65 factory fixtures passed in the rejected full run. The solo proof at this head and the matching green `cheap` receipt `8ae860ca-8f91-485c-a5dd-ca28bd771661` remain current. No new defect was introduced by check.fix. Full verification remains the landing gate.

## 2026-11-22 merge attempt 9bc3c0e0-a21b-4be0-bb42-ca9408ba38f6

Rebase target `dfc0e1251368cc91816ab46d9a947900e90fee1d`. Tested top `9ae652282e13dfbc955515b8983f75d388a3bef6`, tree `73fafb77542bd781dcd8e704ec5ad2bc1ecb2169`. The range-diff from `6d1f33ab..1cb1df4b` to `dfc0e125..9ae65228` matches all five patches.

Automatic `akrogon verify --attempt 9bc3c0e0-a21b-4be0-bb42-ca9408ba38f6`, run `bfebd574-0ec5-4b42-bf42-72cd1ac3a640`, ran `bun run framework:verify` and exited 1. All 65 factory fixtures passed. The kept log `implementation/check-verify-1795303721306-2347232.log` shows two failures.

- `hooks:selftest`, `.claude/hooks/tests/capture-review.test.ts:76`: `satellite record keeps the prior fixture when the verifier exits nonzero`, `Expected: 1`, `Received: null`, and `this test timed out after 120000ms`. This is the timeout already recorded in the design and earlier merge attempts.
- `test:satellite-network`, `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts:138`: `chain recorded audit > a missing recording set refuses with the capture command`. The worker's `CHAIN_TEST_FAILED` reports exit `null` after 8,015 ms. Its existing subprocess bound is 8,000 ms (`chain-test.ts:14`).

Neither test, its runner, nor its inputs are touched by the leaf diff. The base has a completed green full receipt (`370ec7a6-a9ca-4617-bd3b-d151fe7a756b`) with both tests passing. Because the base changed and the satellite-network failure is new, launched one retry of the same full command, run `59cb0463-258c-43bd-8d53-9be23d2573b0`, on the unchanged rebased top.

The retry `akrogon verify --attempt 9bc3c0e0-a21b-4be0-bb42-ca9408ba38f6` ran `bun run framework:verify` on the same head and base. Run `59cb0463-258c-43bd-8d53-9be23d2573b0` exited 1 after 17.302 s. The kept log `implementation/check-verify-1795303797051-3981331.log` shows two failures in `framework:verify:cheap`.

- `test:backlink-disavow-build` at `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:783`: `the four backlink checks pass on an isolated copy whose spam-signal kits are CRLF`. The nested `test:backlink-audit-spine` process returned exit 1 with 23 passed and 27 failed, where the outer check expected exit 0. The sibling invocation of `test:backlink-audit-spine` passed all 50 in the same run. The narrow command is `bun run test:backlink-disavow-build`.
- `test:satellite-fixture-network` exited 1 after `STEP_FAIL chain-network-variety-review: ENOENT: no such file or directory, chdir .../fixture-network-runs-qt9WUz/run-1/`. Later steps also reported missing files under that scratch directory. The narrow command is `bun run test:satellite-fixture-network`.

The retry skipped `framework:verify:core` because the cheap stage failed. The two earlier timeouts were therefore not exercised on retry. The leaf diff touches neither cheap check. The retry log establishes the missing fixture directory for the satellite failure. It does not establish where the directory went or why the nested backlink invocation failed.

`akrogon verify --attempt 9bc3c0e0-a21b-4be0-bb42-ca9408ba38f6 --known-red` returned exit 1 (`verify known-red 9ae652282e13dfbc955515b8983f75d388a3bef6: fail`). The base still has a green full receipt. Handoff to A is the two failed cheap checks on this rebased top, with the earlier full-run timeouts preserved above. No code changed during this attempt.

## 2026-11-22 check.review after merge attempt 9bc3c0e0

Base `dfc0e1251368cc91816ab46d9a947900e90fee1d`. Reviewed head `9ae652282e13dfbc955515b8983f75d388a3bef6`. Verdict **ready**.

- The implementation report identifies the rejected `bun run framework:verify` command, the two initial timeouts, the two retry failures in `cheap`, and the base and head for the reruns. I matched those outcomes against both merge receipts and logs. The branch still has the rejected head and tree. The range-diff matches all five patches and the repair diff is empty.
- On that head, both narrow cheap reproducers exited 0. `bun run test:backlink-disavow-build` passed all 23 tests (`implementation/check-repro-backlink-disavow-1795303912786-96971.log`). `bun run test:satellite-fixture-network` completed in 37.249 s (`implementation/check-repro-satellite-fixture-1795303951467-111369.log`). The earlier retry proves a missing scratch directory. Its removal mechanism remains undetermined.
- The narrow Bun runs for `capture-review.test.ts` and `chain-recorded-audit.test.ts` both exited 0 (`implementation/check-capture-review-repro-3-1795303967578-164581.log`, `implementation/check-repro-chain-audit-1795304043127-181747.log`). The initial full merge run also passed all 65 factory fixtures. These narrow passes leave the full-verify load failures open for the merge gate.
- Configured `cheap` passed on the same tree, including both scripts that failed on the full retry (receipt `4ae68332-135e-4ca6-a5bb-4b666059fe72`, `implementation/check-cheap-1795304102283-275817.log`). No code or proof command changed in check.fix. The worktree and patch passed `git diff --check`.
