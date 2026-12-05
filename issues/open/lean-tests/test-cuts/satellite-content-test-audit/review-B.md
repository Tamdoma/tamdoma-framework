# Review B: satellite-content-test-audit

Date: 2026-12-05. Phase: check.review. Verdict: **ready**.

Base: `3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4`. Reviewed head: `48957c50479e6d216f9b6d66d455374e483e42f2`. Target: `origin/main`.

## Findings

No Fixes or Nits. No operator actions.

The diff stays within the 38-file audit: 30 test files edited, seven newly orphaned fixture bodies deleted, no whole test file deleted. The only surviving-case behavior changes are the two R files' per-case timeout allowances. No product source, runner command, protected file, AREA.md or lesson file changes.

## Criterion and evidence review

- A1: the tables cover 995 cases in 38 distinct files, including both verify-network sections. Final yield is 839 KEEP and 156 deletes (54 DUP, 36 CAUGHT, 44 TEXT, 19 GONE, 3 NOFAIL). The two runner KEEP rows are additional records, not test cases. The canonical parser reports all 38 files complete in `implementation/check-final-a1-parser-1796456101602-808843.log`. Reviewed deletion reasons and the objections' answers against the removed assertions and retained boundary coverage. Where an objection supplies additional catchers or corrects the initial description, that answer is part of the decision's evidence.
- A2: inspected the cited plant records and their candidate/catcher/control outcomes. The record inspection read 251 referenced logs, and the suspicious results were checked against their replacements. In particular, UC's original withdrawn-drop catcher selected zero tests. O3 P3 replaces it with a failing existing finalize-first=true variant under the disabled empty-candidate drop arm (`implementation/check-obj-o3-2-plants-1796454271177-208468.log` and `implementation/check-obj-o3-3-plants-1796454317841-224704.log`). The profile-link acceptance case's original red control is superseded by `implementation/check-plant-uc-8-control2-1796438636893-2464445.log` (1 pass, 0 fail). These obsolete runs do not establish the proof. The corrected records do. The additional same-file catchers found by objections remain present in the final tree.
- A3: the objection pass records individual challenges and answers for deletes and batch objections for all-keep files. Several challenges reverse deletes or add a narrower plant. Those are substantive evidence, rather than a mechanical count being used to decide correctness. The two gate-binding TEXT decisions explicitly weigh the lost prep-route binding coverage. I accept those recorded choices under the locked whole-case cut rule. No new test or alternate choice is required by this review.
- A4: both protected files are unchanged on the reviewed diff. The independent review record confirms an empty protected diff.
- A5: UH traces the historical rescues to Bun's 5-second default deadline, and the patch changes only the spawning cases' timeouts to 30 seconds. The 400 ms forced-default red and green runs exercise the override while leaving assertions intact. The normal green and final edited-file run cover the retained cases. Cause-fix commits precede deletion commits in ancestry. The forced run proves the timeout mechanism, while the historical timeout logs and normal-run headroom support the diagnosis.
- A6: both owned runner commands have KEEP reasons and remain byte-unchanged. F1 records surviving helper importers and fixture readers. The seven deleted bodies belonged to the two removed review-page-contracts cases. The reader deletion runs have 119 passes and 483 expects before and after (`implementation/check-f1-fixture-1-before-1796455989657-758140.log`, `implementation/check-f1-fixture-1-after-1796456004701-772953.log`). No retained fixture was trimmed. The current size scan reports SIZE SCAN CLEAN (`implementation/check-final-a6-size-1796456101829-809018.log`), and the recorded oversized-blob probe is red.
- A7: the report contains the T0+T1 yield before its X2 section, with the original executor commit chronology and counts. Rebasing changes commit identities and committer timestamps, but preserves the execution order recorded in the report and commit ancestry.
- A8: script-generated trailers cite the verdict tables or the timeout diagnosis. All 37 test-classified changed paths are covered with no extra paths. See the complete trailer list below and `implementation/check-final2-a8-trailers-1796456113531-810006.log`.

## Verification

The implementation's final `bun test --isolate` run is on reviewed head `48957c5047` and covers all 30 edited files: **757 pass, 0 fail, 6449 expects**, `implementation/check-final2-edited-tests-1796456151736-810161.log`. It follows the final fixture deletions and test edits. None of the planned surviving cases or runner configuration was skipped or disabled beyond the explicitly verdicted deletions.

Required `akrogon verify`: implementation records setup 0 and cheap 0, with a green leaf receipt for this same head. Read back `implementation/check-cheap-1796456195167-819752.log`. No failing required check or known-red disposition is claimed. No merge_checks command was run in review.

Review record inspection: `check b-review-records-current: 0 implementation/check-b-review-records-current-1796456421386-889381.log`. This independently checks inventory totals, referenced-log readability, trailer path equality and protected-file diff. Its log-summary flags were read as prompts for inspection, not as verdicts. The preceding `b-review-records` command produced an empty log because its stdin script was not forwarded by run-check, so it supplies no evidence and was replaced by the file-based invocation.

No product code changed after the recorded green proofs. No further test run was needed. No paid launch or covered live operation occurred, consistent with grants: [].

## Documentation and live contracts

Opened `docs/reference-index.md`, the testing guide, the content skill and its live verification-gates.json. No documented product behavior changed. No AREA.md changed. The previously recorded orphan-helper/docs concern is outside this diff, and the relevant tests were retained. No new documentation defect is introduced.

## Test-Change trailers in origin/main..HEAD

Each trailer was judged against its cited table, objection answer, fixture reader record or R-file diagnosis. Duplicate paths in the two timeout and later deletion commits describe separate changes to the same files.

```text
76fdc38f8f test(lean-tests): satellite-content-test-audit UH A5 — chrome-gate subprocess timeouts raised
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts test source — per-case timeout 30000 on the 17 subprocess-spawning cases; rescue cause fix, deadline expiry under load, no assertion change

5a1eda5849 test(lean-tests): satellite-content-test-audit UH A5 — phase-close subprocess timeouts raised
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts test source — per-case timeout 30000 on the four subprocess-spawning cases without one; rescue cause fix, deadline expiry under load, no assertion change

62fce6b75d test(lean-tests): satellite-content-test-audit X1 — T0 delete verdicts executed (chrome-gate, phase-close)
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts TEXT — satellite-content-test-audit X1: 1 delete-verdict case removed (1 TEXT) per implementation/verdicts/uh.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts DUP — satellite-content-test-audit X1: 1 delete-verdict case removed (1 DUP) per implementation/verdicts/uh.md, objection pass O1-O6 answered

da0063a04b test(lean-tests): satellite-content-test-audit X1 — T1 delete verdicts executed (14 files, 100 cases)
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts DUP+CAUGHT — satellite-content-test-audit X1: 25 delete-verdict cases removed (4 DUP, 21 CAUGHT) per implementation/verdicts/ub.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts DUP+TEXT+GONE+NOFAIL — satellite-content-test-audit X1: 18 delete-verdict cases removed (9 DUP, 4 TEXT, 4 GONE, 1 NOFAIL) per implementation/verdicts/ud.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts TEXT — satellite-content-test-audit X1: 12 delete-verdict cases removed (12 TEXT) per implementation/verdicts/uf.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts TEXT — satellite-content-test-audit X1: 1 delete-verdict case removed (1 TEXT) per implementation/verdicts/uh.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts CAUGHT+TEXT — satellite-content-test-audit X1: 3 delete-verdict cases removed (2 CAUGHT, 1 TEXT) per implementation/verdicts/uc.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/finding-records.test.ts TEXT+GONE+NOFAIL — satellite-content-test-audit X1: 4 delete-verdict cases removed (2 TEXT, 1 GONE, 1 NOFAIL) per implementation/verdicts/ug.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts DUP — satellite-content-test-audit X1: 3 delete-verdict cases removed (3 DUP) per implementation/verdicts/uh.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts DUP+TEXT — satellite-content-test-audit X1: 6 delete-verdict cases removed (5 DUP, 1 TEXT) per implementation/verdicts/ue.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts DUP — satellite-content-test-audit X1: 6 delete-verdict cases removed (6 DUP) per implementation/verdicts/ua.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts CAUGHT — satellite-content-test-audit X1: 6 delete-verdict cases removed (6 CAUGHT) per implementation/verdicts/uc.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts DUP+CAUGHT — satellite-content-test-audit X1: 4 delete-verdict cases removed (3 DUP, 1 CAUGHT) per implementation/verdicts/ue.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts DUP — satellite-content-test-audit X1: 1 delete-verdict case removed (1 DUP) per implementation/verdicts/uf.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts DUP+TEXT — satellite-content-test-audit X1: 5 delete-verdict cases removed (2 DUP, 3 TEXT) per implementation/verdicts/vn1.md and implementation/verdicts/vn2.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts TEXT — satellite-content-test-audit X1: 6 delete-verdict cases removed (6 TEXT) per implementation/verdicts/ug.md, objection pass O1-O6 answered

6bedd08df7 test(lean-tests): satellite-content-test-audit X2 — T2 delete verdicts executed (14 files, 54 cases)
Test-Change: .claude/skills/write-satellite-content/test/category-total-credit.test.ts DUP — satellite-content-test-audit X2: 3 delete-verdict cases removed (3 DUP) per implementation/verdicts/uf.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts TEXT — satellite-content-test-audit X2: 2 delete-verdict cases removed (2 TEXT) per implementation/verdicts/uh.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/content-batch-contract.test.ts DUP+CAUGHT — satellite-content-test-audit X2: 2 delete-verdict cases removed (1 DUP, 1 CAUGHT) per implementation/verdicts/ui.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts DUP — satellite-content-test-audit X2: 2 delete-verdict cases removed (2 DUP) per implementation/verdicts/ui.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts DUP+CAUGHT+NOFAIL — satellite-content-test-audit X2: 3 delete-verdict cases removed (1 DUP, 1 CAUGHT, 1 NOFAIL) per implementation/verdicts/ui.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/direction-gate.test.ts DUP+TEXT — satellite-content-test-audit X2: 2 delete-verdict cases removed (1 DUP, 1 TEXT) per implementation/verdicts/ug.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/no-test-respawn.test.ts TEXT — satellite-content-test-audit X2: 6 delete-verdict cases removed (6 TEXT) per implementation/verdicts/ub.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts TEXT — satellite-content-test-audit X2: 2 delete-verdict cases removed (2 TEXT) per implementation/verdicts/ug.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts DUP+GONE — satellite-content-test-audit X2: 16 delete-verdict cases removed (3 DUP, 13 GONE) per implementation/verdicts/ug.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/review-page-contracts.test.ts DUP+GONE — satellite-content-test-audit X2: 2 delete-verdict cases removed (1 DUP, 1 GONE) per implementation/verdicts/ug.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/update-units.test.ts CAUGHT — satellite-content-test-audit X2: 4 delete-verdict cases removed (4 CAUGHT) per implementation/verdicts/ub.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-content/test/writer-handoff-no-layout-key.test.ts TEXT — satellite-content-test-audit X2: 1 delete-verdict case removed (1 TEXT) per implementation/verdicts/ud.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts DUP+TEXT — satellite-content-test-audit X2: 8 delete-verdict cases removed (7 DUP, 1 TEXT) per implementation/verdicts/ui.md, objection pass O1-O6 answered
Test-Change: .claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts DUP — satellite-content-test-audit X2: 1 delete-verdict case removed (1 DUP) per implementation/verdicts/ui.md, objection pass O1-O6 answered

48957c5047 test(lean-tests): satellite-content-test-audit F1 — orphaned review fixture bodies deleted (7 files)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/comparison-missing-methodology.body.md GONE — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "topn_list and comparison produce no methodology-note finding" (GONE, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/sourced-credential.body.md DUP — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "raw Source: URL lines produce no raw-url finding" (DUP, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/topn-missing-methodology.body.md GONE — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "topn_list and comparison produce no methodology-note finding" (GONE, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/two-geo-comparison.body.md DUP — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "raw Source: URL lines produce no raw-url finding" (DUP, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/two-geo-review.body.md DUP — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "raw Source: URL lines produce no raw-url finding" (DUP, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/two-geo-topn.body.md DUP — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "raw Source: URL lines produce no raw-url finding" (DUP, implementation/verdicts/ug.md), was removed by X2
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/unsourced-number.body.md DUP — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "raw Source: URL lines produce no raw-url finding" (DUP, implementation/verdicts/ug.md), was removed by X2
```

## Phase result

`akrogon phase satellite-content-test-audit merge --slot B --verdict ready` exited 0 and printed `moved merge`. The command owns the merge run.

## 2026-12-05 check.repair — red merge exit

Merge exit: `red`; run `3ccf712b-8a08-4f90-99f0-bcdf1d47a1e6`; top and current HEAD `256726030956d81500d7d6ec6182945a081c1904`. The prompt/state supplies no refusal, base_verdict or separate base field. The run receipt in `issues/verify-runs.jsonl` records base `731cdf04a876a6430e3aa5c07cfd8aaea2fb4932`, attempt `1698f34a-1e93-4f8b-a8d5-8e357d9e2cc8`, command `bun run framework:verify`, exit 1.

Read both initial reviews: neither has a Fix. This pass addresses the merge failure only. The merge rebase preserves all six previously reviewed commits: `git range-diff 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4..48957c50479e6d216f9b6d66d455374e483e42f2 731cdf04a876a6430e3aa5c07cfd8aaea2fb4932..256726030956d81500d7d6ec6182945a081c1904` maps all six with `=` and no additions or removals.

### Rejected run evidence

- Suite output, read with `akrogon log`: `implementation/check-verify-1796499030976-2612058.log`. EmDash `add-offer.test.ts` beforeAll for `resume from a stopped run` fails in `startOfferHub` → `serveProduction` → `startProductionEmDash`: `bunx astro build exited 1`. Its subsequent afterAll fails on uninitialized `hub.stop`. The runner ends normally with 665 pass, 2 fail across 59 files. Both failed entries are `(unnamed)` hooks, not named test cases. The temporary fixture/build log is removed by `serveProduction`'s error cleanup, so this output does not establish the build failure's underlying cause.
- Automatic retry output, read with `akrogon log`: `implementation/check-verify-1796499031145-2612058.log`, exit 1. `framework:rerun` refuses `resume from a stopped run > (unnamed)` because no file names `(unnamed)`. It never reruns the failing group. This is the already recorded #1015 limitation assigned to `verify-root-collapse`, not a second run of the failed unit.
- Causal comparison: all 37 leaf changes are content/cadence tests or their orphaned fixture bodies. There is no diff in EmDash, Astro, their helpers/fixtures, the rerun driver, package.json or bun.lock. The failed setup builds a private EmDash fixture and does not read the changed content/cadence paths. No cause in the leaf diff is identified.

### Narrow retry

The retry uses the unchanged failing describe group, including its beforeAll, both cases and afterAll: `akrogon run-check --name b-repair-emdash-resume -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t "resume from a stopped run"'`. This avoids the broken title-to-file retry lookup while retaining the actual failed setup. It runs on rejected top `256726030956d81500d7d6ec6182945a081c1904`. The test uses only its local fixture/server, with no paid launch or external service operation (`grants: []`).

Result: **2 pass, 0 fail, 11 expects**, 45.35 seconds; both hooks complete successfully. Bun reports 26 other-file-group cases filtered by the deliberately narrow describe selection; neither case in the failed group is omitted. Kept evidence, read back with `akrogon log`: `check b-repair-emdash-resume: 0 implementation/check-b-repair-emdash-resume-1796503129758-1879510.log` (run `b08f0ee1-648f-4094-9d9a-d33296f97b51`). The command waited for the other leaf's land hold before starting, then ended normally. No abandoned capture or cleanup blocker remains.

Kept rebase evidence, also read back: `check b-repair-merge-range: 0 implementation/check-b-repair-merge-range-1796503083993-1898941.log` (run `6288b073-88e5-487c-a18f-b2fbdb3498bc`). All six commits are unchanged.

### Disposition

**Inconsistent merge failure.** The failing setup passes its narrow retry on the exact rejected head. The evidence identifies no leaf cause and no traced main defect explaining the underlying Astro build failure. The known unnamed-hook retry limitation explains the automatic retry refusal, not the original build error; this pass's direct group retry supplies the missing result. There is no base_verdict or second named-test red that would establish leaf causation. No new Fix, Nit, operator action or handoff to A. Earlier done-criterion records remain valid because the leaf patches are identical after rebase and this pass changes no branch file.

HEAD remains `256726030956d81500d7d6ec6182945a081c1904`, with a clean worktree. No code change or commit. Under the red-merge rule, return unchanged to merge without another leaf verify receipt; the command owns the full merge checks.

Phase result: `akrogon phase satellite-content-test-audit merge --slot B` exited 0 and printed `moved merge`.
