# Slot B review

2026-11-20 · Base `63828a52f399bd44c004c629c3e7df91b89a3ca4` · Reviewed head `d1475ea17a2864657a0b58df6e58a1d985b95572`

Verdict **fix**.

## Fixes

- **F1. An earlier rerun with findings vetoes a later clean rerun.** `advance-phase.ts:441–455` requires every live non-repair record opened after the batch closed to have its own bound empty receipt. The documented repairs gate can finish a run with `result: DONE` and outstanding findings, then accept on a new run (`.claude/skills/test-verify/SKILL.md:235,281–282`). A shared directory is a live configuration for `network-review-verify` (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:71–75`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md:19,43`). After G1 stages a repair that fails, a G2 that still reports findings remains in the live dispatch records when G3 writes the clean receipt. G2 then lacks a bound receipt in a shared directory, or has a nonempty one in a per-run directory. In either case it fails the `every` check. The close refuses on the original failed repair and still needs operator intervention, contrary to criterion 1 and design decision #792. The scratch case staged the repair with the real `batch-lane.ts repair`, verified the G2 refusal and retained dispatch, and got `refused` for G3. Keep that sequence as the repair regression while preserving criterion 3's refusals. [Reproduction](implementation/check-review-b-rerun-done-1795207811930-469980.log)
- **F2. The criterion 3 wrong-route assertion passes with route matching removed.** `failure-path-close.test.ts:734–744` leaves the wrong-scope candidate in the live window for the wrong-route assertion. The earlier record vetoes the close on its own. With only the route comparison removed in a scratch copy, the committed test passed while a wrong-route-only case advanced. Isolate the two cases so the route test detects a route mismatch independently. [Deliberate break](implementation/check-review-b-c3-break-1795207754319-387243.log)
- **F3. Criterion 5 lacks a second-round preservation test.** `gate-repairs-adapter.test.ts:878–936` stages two calls under the same gate ID and checks whether the first copy still exists. A new gate never stages into that receipt directory, and earlier copy contents are never re-read after later staging. The separate close test checks a different isolated receipt. Extend the existing CLI test to reuse the filtered basename with a new gate ID in the same directory, compare all earlier frozen bytes after subsequent calls, and resolve and compare each handoff's full validated envelope.

## Verification

- The report combined the planned test files with equivalent Bun flags and one additional file. The same per-criterion commands from the plan also passed on the reviewed head. `fpc` passed 24, `car` passed 14, and `gra` passed 99. No runner or test was skipped in those runs. [fpc](implementation/check-fpc-1795207696275-341378.log) · [car](implementation/check-car-1795207695327-341376.log) · [gra](implementation/check-gra-1795207703929-341377.log)
- Removing only the new supersession call in a scratch copy turned the existing C1 test red at the advance assertion. The same-outcome timestamp assertion was red before the change and passed on the reviewed head. The C2 split and overwrite cases, C3 hard-break triage, and C5 mismatch and unbound refusals, unit status and ledger reader passed in the planned runs. [C1 deliberate break](implementation/check-review-b-c1-break-1795207753329-385446.log) · [C4 before](implementation/check-c4-restamp-1795205082286-2607329.log)
- Existing head evidence shows green typecheck, 252 passing regression tests and the configured `cheap` check at exit 0. `git diff --check` passed. The review ran local checks only and used no grants. [Typecheck](implementation/check-lane-typecheck-1795207520848-254797.log) · [Regression](implementation/check-lane-reg-1795207552208-263797.log) · [Cheap](implementation/check-cheap-1795207599456-276273.log)
- Opened the reference index, area pointers, Repair Lane and residue-triage docs. The existing CLI contract and instructions still apply. The design assigns the new supersession text to `repair-gate-exits`. No AREA files changed.

## Test-Change trailers

All five are in `f5e4146c81`. The four additions leave earlier assertions intact. The criteria source for each addition and the changed expectation is listed below.

| Path | Trailer text after path | Judgment |
| --- | --- | --- |
| `.claude/hooks/tests/failure-path-close.test.ts` | adds 8 gate-rerun-supersede cases (reopens no existing expectation) | C1–C3. Existing calls that seed a generation manifest still supply units and evaluate outcomes. The route proof gap is F2. |
| `.claude/hooks/tests/close-attempt-records.test.ts` | adds the completed_at restamp case (reopens no existing expectation) | C4. Before and after evidence matches the timestamp contract. |
| `.claude/hooks/tests/gate-repairs-adapter.test.ts` | adds the frozen-copy staging and close-store cases (reopens no existing expectation) | C5. Covers same-gate names and close-store reads. Second-round evidence is F3. |
| `.claude/hooks/tests/batch-scripts.test.ts` | replaces the literal manifest_path assertion with a frozen-copy parse proof of the same envelope (reopens the one expectation to match the new contract) | Accept the changed expectation. C5 and the design's consumer notes explicitly replace the mutable pathname. The parsed envelope retains the expected issuer and units. |
| `.claude/hooks/tests/satellite-trial-ledger.test.ts` | adds the frozen-copy linksOf case; satellite-trial-ledger.ts exports linksOf for the test (no behavior change) | C5. The test invokes the real parsed-envelope reader and checks the issuer and repair units. |

## 2026-11-20 check.repair

Reviewed head `d1475ea17a`. Repaired head `ebe6b489810f330e6cb3d9e0d112c61d75a2b938`.

**F1 repaired.** The original live scan treated the identity of every later run and its acceptance as one condition. Earlier reruns from the same gate can remain in dispatch state after reporting findings, and a shared receipt directory can now hold only the newest bound receipt. The repaired scan checks each live non-repair record's gate identity, then looks for one clear run with a bound empty receipt. Both the gate close and leftover triage use this shared decision through `recordSuperseded`.

- `93f15c1394` adds the regression using the existing repair CLI and close harness. The intermediate rerun is refused and the clean rerun must advance with no operator acceptance. Before the fix only the new case failed at the second close. [Red, exit 1](implementation/check-repair-b-f1-red-1795208071761-769204.log)
- `ebe6b48981` separates the identity check from acceptance. The planned `fpc` command passed all 25 cases on the committed repair, including the existing C1–C3 checks. The separate phase and triage run passed 139 cases, and typecheck passed. The timestamp and frozen-envelope CLI and ledger proofs retain their earlier runs. [fpc, exit 0](implementation/check-fpc-1795208086899-778624.log) · [Phase and triage, exit 0](implementation/check-repair-b-close-regression-1795208038848-749153.log) · [Typecheck, exit 0](implementation/check-repair-b-typecheck-1795208097007-778626.log)

### Handed to A

- **F2** C3 needs a correction to the existing scope/route test in `failure-path-close.test.ts`. Run the wrong-route case with no wrong-scope record using the Bun `fpc` command. Removing route matching must make that case advance and fail its refusal assertion.
- **F3** C5 needs the missing second-round case in the existing Bun `gra` CLI fixture in `gate-repairs-adapter.test.ts`. Stage a new gate in the same receipt directory using a previously used filtered basename, read back every earlier copy for byte preservation, and verify each emitted handoff parses to the full envelope validated by its call.

## 2026-11-20 check.review after check.fix

Base `5364afd815f16a2c94f88fef754cb02ac8c1af52`. Reviewed head `ff0f22e047bae849205fcc66dce52a379279db90`. Verdict **fix**.

The range-diff from the original reviewed base and head to A's rebased handoff (`5364afd815..34283e62ef`) shows the four original patches equivalent and the two F1 patches added. The range-diff from B's repaired tip to A's final tip shows all six patches equivalent after rebase and two new test-only commits. F1 remains closed and the regression passes on the new head. [C1–C3, 26 passing](implementation/check-cf-fpc-1795208307715-890379.log)

### Remaining fixes

- **F2** C3 still lacks a direct close against a wrong-scope or wrong-route gate. `78fdf2abc7` isolates the mismatch types, and each removal independently fails its case. Both cases now close using the later **correct** gate handoff at `failure-path-close.test.ts:765–767,779–781`. The repair removed the previous direct wrong-scope close. In a scratch copy, bypassing the identity check only for the newest candidate left both committed cases green and made both direct wrong-identity closes advance. Have each case close using its own mismatched handoff while its receipt is the live overwritten `repairs.json`. The existing Bun close harness can assert this before adding the correct gate. [Scope break](implementation/check-f2-scope-break-1795208228140-852909.log) · [Route break](implementation/check-f2-route-break-1795208217025-847723.log) · [Newest-candidate diagnostic](implementation/check-recheck-b-latest-identity-1795208474891-978934.log)
- **F3** C5 still lacks preservation across every call and full-envelope equality. `ff0f22e047` adds a second round in the same receipt directory, but snapshots the first copy after the second same-gate call (`gate-repairs-adapter.test.ts:918,943`). The second call can overwrite the first copy while every committed assertion passes. The third handoff's test compares the gate ID and the `repairs` array, leaving top-level fields unchecked (`:975–978`), while the first two handoffs still have partial comparisons. A scratch copy that overwrote the first frozen file during the second call passed, and a separate scratch copy that changed only the last file's `units_per_batch` also passed. The recorded name break failed at the original first-copy assertion before reaching the new round. Capture each source before its call, check the full parsed envelope at the emitted handoff path, and compare each earlier copy to its original bytes after subsequent calls in the existing Bun CLI case. [Same-round overwrite](implementation/check-recheck-b-same-round-overwrite-1795208490329-988300.log) · [Envelope field drift](implementation/check-recheck-b-top-level-envelope-1795208490908-988588.log) · [First-copy name break](implementation/check-f3-break-1795208287462-879878.log)

### Evidence and trailers

- Latest planned file groups passed on the final head, with 26 close tests and 99 CLI and reader tests. The configured `cheap` check completed green. Both temporary diagnostics and the committed diff were inspected, and `git diff --check` passed. [Close tests](implementation/check-cf-fpc-1795208307715-890379.log) · [CLI and reader tests](implementation/check-cf-gra-1795208317401-890812.log) · [Cheap check](implementation/check-cheap-1795208344881-896159.log)
- `Test-Change: .claude/hooks/tests/failure-path-close.test.ts` in `78fdf2abc7` cites F2 and valid separate mutation logs. The source justifies isolating the mismatches. The lost direct wrong-scope close remains F2.
- `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts` in `ff0f22e047` cites F3 and the shared receipt requirement. The new case runs a second gate, but the trailer's full-envelope claim exceeds what it compares. The remaining proof is F3.
- The repair touched only the two test files. Existing operator docs and index paths still apply. No grants or live actions were used.

## 2026-11-20 check.repair after re-check

Head `ff0f22e047bae849205fcc66dce52a379279db90`. F1 remains closed. The two open findings need test corrections or missing assertions in the existing Bun fixtures. The worktree is clean at the reviewed head and the prior verification still applies.

### Handed to A

- **F2** C3 needs a correction to the existing `fpc` tests in `failure-path-close.test.ts`. After each mismatched gate writes the shared `repairs.json`, close with that gate's own handoff before seeding a correct rerun and assert refusal. The previous repair selected the correct handoff and missed a bypass of the latest gate's identity check. [Diagnostic](implementation/check-recheck-b-latest-identity-1795208474891-978934.log)
- **F3** C5 needs missing assertions in the existing `gra` case in `gate-repairs-adapter.test.ts`. Capture each frozen copy when first staged, check every earlier copy after each later call, and compare each emitted handoff's complete parsed envelope with that call's validated source captured before any overwrite. The previous repair captured the first copy after the second call and compared only selected envelope fields. [Same-round overwrite](implementation/check-recheck-b-same-round-overwrite-1795208490329-988300.log) · [Envelope field drift](implementation/check-recheck-b-top-level-envelope-1795208490908-988588.log)

## 2026-11-20 check.review after check.fix round 2

Base `5364afd815f16a2c94f88fef754cb02ac8c1af52`. Prior reviewed head `ff0f22e047bae849205fcc66dce52a379279db90`. Reviewed head `26c60fa5b2470b68489fa0667e8ebe553cd8d34c`. Verdict **ready**.

- **F1 remains closed.** The product repair is intact and the intermediate-findings regression passed on this head. [Close tests](implementation/check-cf2-fpc-1795208915575-1316676.log)
- **F2 closed.** `011d995c02` now tries to close each mismatched handoff while it is the latest gate and its receipt is live. Bypassing the latest gate's identity check makes both new direct refusals fail. The later clean-rerun coverage is preserved. The commit's `Test-Change` trailer for `.claude/hooks/tests/failure-path-close.test.ts` matches the C3 repair and the retained red evidence. [Identity bypass](implementation/check-f2-latest-break-1795208723275-1085588.log)
- **F3 closed.** `26c60fa5b2` captures the first frozen copy before the second call, verifies earlier copies after later calls, and parses all three handoff paths after their live files are overwritten. Each parsed envelope is compared against the validated input, including its top-level fields. The commit's `Test-Change` trailer for `.claude/hooks/tests/gate-repairs-adapter.test.ts` describes the C5 repair. The earlier drift log reaches a manifest-path assertion, and the exact scratch probes from the prior re-check now fail the new byte-preservation and `units_per_batch` assertions. [Same-round overwrite](implementation/check-recheck-b2-same-round-overwrite-1795209072088-1518696.log) · [Envelope drift](implementation/check-recheck-b2-top-level-envelope-1795209072761-1519119.log)
- The repair diff is limited to those two test files. The latest planned file groups passed at 26 and 99 tests, and the verify ledger holds a green `cheap` receipt for the reviewed tree. The worktree is clean, `git diff --check` passed, and the documented behavior still applies. [Close tests](implementation/check-cf2-fpc-1795208915575-1316676.log) · [CLI and reader tests](implementation/check-cf2-gra-1795208933460-1325287.log) · [Configured check](implementation/check-cheap-1795208998171-1360139.log)

## 2026-11-20 merge

Attempt `5b9a5451-eb59-4951-97e4-09482e8dce66`, solo. Prior reviewed head `26c60fa5b2470b68489fa0667e8ebe553cd8d34c` on `5364afd815f16a2c94f88fef754cb02ac8c1af52`. Rebased onto `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. Resolved head `db057c5fe075378662578fef75c85769c87a1775`.

`git range-diff 5364afd815..26c60fa5b2 ba779b2228..db057c5fe0` matched all ten patches. Nine were equivalent. The change in the initial test patch integrates main's `writeRepairs` blueprint and operator-disposition parameters with this leaf's shared envelope writer. Both sets of test expectations remain intact. No retired lesson lines reappeared. The worktree was clean and `git diff --check ba779b2228..HEAD` passed.

First merge verification `c89a8254-48bf-4b59-befd-5b2c3f268556` ran configured command `bun run framework:verify` on `db057c5fe0` from rebase target `ba779b2228`. Setup and the cheap stage passed. The core stage exited 1 after reporting a satellite replay test timeout, a browser capture settle-bound failure, variant parity failures, and an unexpected network attempt in the remote-image fixture. The leaf's close, frozen-envelope, timestamp and upstream disposition cases passed. The changed files do not plausibly explain those failures. Retrying the same merge command with the same attempt and head. [First merge verification](implementation/check-verify-1795211712657-2188856.log)

The unchanged-head retry `bbf6b7d2-2597-4b92-9317-4deaf2341f7d` of `akrogon verify --attempt 5b9a5451-eb59-4951-97e4-09482e8dce66` completed. Configured command `bun run framework:verify` exited 1 on head `db057c5fe075378662578fef75c85769c87a1775` and base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. The satellite replay test `satellite record keeps the prior fixture when the verifier exits nonzero` timed out at its 120-second bound again. The `test:remote-image` script again recorded `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and one failed assertion. The repository-wide command reached its own failed verdict. Neither fixture, its product code, nor the runner changed in this leaf. The leaf and upstream disposition checks passed. [Retry](implementation/check-verify-1795212667730-2918647.log)

`akrogon verify --attempt 5b9a5451-eb59-4951-97e4-09482e8dce66 --known-red` returned exit 1 and printed `verify known-red db057c5fe075378662578fef75c85769c87a1775: fail`. The base has a whole-green merge receipt (`0becda00-4f99-40f9-abfa-2fcf1a242531`), so the known-red command skipped a new base run. Its earlier red receipt names the satellite timeout, but there is no qualifying base comparison for this head. The configured merge check still blocks. Routing to `check.fix` with the rebased head and both receipts.

## 2026-11-20 check.review after red merge

Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. Rejected and reviewed head `db057c5fe075378662578fef75c85769c87a1775`. Verdict **fix**.

The branch did not change after the rejected merge attempt. The earlier F1–F3 findings remain closed. The configured leaf check has a green receipt for this head. It runs only `cheap`. Both merge receipts for `bun run framework:verify` are red. [Leaf check](implementation/check-cheap-1795214072108-1033535.log) · [Rejected merge retry](implementation/check-verify-1795212667730-2918647.log)

### Remaining fix

- **F4. Record passing narrow reruns for the rejected merge failures.** The recorded `bun run framework:verify:core` rerun still exited 1 and repeated the satellite replay timeout and the unexpected Shopify CDN request. The isolated replay case passed. The remote-image log combines a failed invocation and a passing retry under one exit 0, so it does not independently record the passing command and its exit. The report also attributes the traffic to a fixed proxy port, but `.claude/skills/dev-build-astro/test/remote-image/run.js:54` binds port `0` and passes the assigned port to the child. The source of the request remains unverified. Record each green narrow reproducing command with its exact arguments, separate kept result, and base and head in `implementation/report.md`. The rejected merge output stays the failure evidence. Leave the full merge suite to the next merge turn. [Isolated replay](implementation/check-cf3-capture-review-1795212916921-164385.log) · [Combined remote-image log](implementation/check-cf3-remote-image-1795212838551-116770.log) · [Red core rerun](implementation/check-cf3-core-1795213981456-261345.log)

## 2026-11-20 check.repair after red merge re-check

Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. Head `db057c5fe075378662578fef75c85769c87a1775`. F1–F3 remain closed. F4 is the only open finding and concerns the narrow rerun evidence in the implementation report.

### Handed to A

- **F4** Use the existing Bun runner and separate `akrogon run-check` invocations for `bun run test:remote-image` and the isolated `.claude/hooks/tests/capture-review.test.ts` replay case. Record each exact invocation, base, head, exit and log in `implementation/report.md` alongside the rejected merge command and output. The prior core rerun exited 1 and the remote-image capture combined a failed command with a later success, leaving no independent receipt for the passing invocation. The fixture requests an OS-assigned proxy port, so remove the unsupported fixed-port attribution. These are missing narrow proof records. The full merge check belongs to the next merge attempt. [Rejected merge retry](implementation/check-verify-1795212667730-2918647.log)

## 2026-11-20 check.review after F4

Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. Rejected and reviewed head `db057c5fe075378662578fef75c85769c87a1775`. Verdict **ready**.

**F4 closed.** The implementation report records the rejected command and output, both commit IDs, and the exact arguments and separate green receipts for the narrow commands. The isolated replay case passed in 27 seconds. The rejected merge retry names that case as its failure and shows its 120-second timeout under the full suite. [Isolated replay](implementation/check-cf3-capture-review-1795212916921-164385.log) · [Rejected merge retry](implementation/check-verify-1795212667730-2918647.log)

Correction to B's prior interpretation: the Shopify CONNECT line comes from the remote-image negative control. `proxy-control.js` injects the request and requires the child to exit 1. Both the rejected merge retry and the separately recorded narrow command show the control rejecting the fetch and the normal build passing all assertions. The proxy uses an OS-assigned port. The narrow command's recorded exit is 0. [Remote-image check](implementation/check-cf4e-remote-image-1795214492955-1293773.log)

The branch has no changes after the rejected head, and F1–F3 remain closed. The configured leaf receipt is green for this tree. The full merge check still belongs to the next merge attempt. [Leaf check](implementation/check-cheap-1795214072108-1033535.log)

## 2026-11-21 merge

Attempt `964e42b1-c334-4d2f-ad38-2bf89ddff927` resumed from the land verifier. Rebase target `2321ad03bc3e7b5f1b49f25bcb560cda2ddeee1e`. Applied head `0e9fd1021636642840272d3c988127ab0a648c65`. The range-diff against `ba779b2228..db057c5fe0` matches all ten reviewed patches, and the worktree is clean.

The land run `023cfc0e-e330-40d8-96de-5293012f27d9` completed with `bun run framework:verify` exit 1. Its named failure, `consent-ad-signals > reject-fail: fail`, expected `reject_saved` but received `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: browser_already_running` from Blepsis. None of the leaf's changes touch the consent fixture, browser adapter or runner. The earlier repair and replay cases passed in this run. Retrying the same configured verify on the same head. [Land verification](implementation/check-verify-1795219787264-4082322.log)

Retry `3f4a6fb4-1d45-455d-b68f-5b8a05383e2a` ran `akrogon verify --attempt 964e42b1-c334-4d2f-ad38-2bf89ddff927` on unchanged head `0e9fd1021636642840272d3c988127ab0a648c65` and base `2321ad03bc3e7b5f1b49f25bcb560cda2ddeee1e`. The configured command `bun run framework:verify` exited 0. The previously failing consent case passed. Both verify stages, the satellite replay case, gate-close regressions and frozen-envelope proof passed. The first failure is classified as inconsistent. [Green merge receipt](implementation/check-verify-1795220578680-282356.log)
