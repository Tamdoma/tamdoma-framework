# Review B: audit-ledger-seed

## Re-check after verification-only handoff, 2026-10-24

Verdict: ready. No new code, Fixes, Nits or operator actions. The prior merge ended on unrelated infrastructure timeouts, with no product defect established. A kept code and assertions unchanged and supplied current green reproducing-command evidence.

Rejected and reviewed head: `ccf8aceeb121502f9280e479b510ec8de058298f`. Rejected and handed-off base: `22bd7438b278ce4b0fee4be295bf68995b9e7f57`. Worktree clean. B computed the report's range-diff from `2e5311f99c4a36354f5e5970a5c35340f8dd79c9..19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2` to `22bd7438b278ce4b0fee4be295bf68995b9e7f57..ccf8aceeb121502f9280e479b510ec8de058298f`: all four leaf commits are unchanged. There are no added commits, conflict resolutions or repair changes to review. Main's config commits are not leaf repairs.

The report records the rejected configured verify command, base/head, clone-timeout output, reproducing commands with arguments and green results on the same head. Its first red-log citation (`check-verify-1792862296083-2644914.log`) actually holds the earlier scratch/phase-capture failures. The next cited log, `check-verify-1792862809524-4005137.log`, is the shallow-clone failure, as the preceding merge entry already establishes. This citation error leaves no evidence gap. The fresh base comparison remains failed and is not reclassified as accepted known-red.

Read back through akrogon log:

- `check check-fix-shallow-red: 0 implementation/check-check-fix-shallow-red-1792863446824-2030228.log`: selected shallow-checkout case passes on unchanged head. The command's 60000ms runner option does not replace the test's explicit 30000ms limit, confirmed in source.
- `check check-fix-shallow-file: 0 implementation/check-check-fix-shallow-file-1792863466780-2145227.log`: original 30000ms runner limit, complete file, 9 pass and 0 fail. The previously failing clone/replay case completes in 11.6 seconds. This supplies green evidence without a timeout or expectation change.
- `verify cheap: 0 implementation/check-cheap-1792863588084-2303576.log`: current committed-head configured checks pass, with no known-red exemption.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792863492170-2191460.log`: all five binding cases pass.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792863491081-2191459.log`: both invalid-field cases pass.
- `check check-fix-favicon-rerun: 0 implementation/check-check-fix-favicon-rerun-1792863533156-2196252.log`: 15 pass, 0 fail.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792863537074-2294498.log`: 3 pass, 0 fail.
- `check recheck-B-third-diff: 0 implementation/check-recheck-B-third-diff-1792863657977-2513211.log`: B's computed range-diff, trailers, original explicit test timeout, quickref and clean worktree.
- `check recheck-B-third-proofs: 0 implementation/check-recheck-B-third-proofs-1792863665660-2522403.log`: current criterion PASS lines and complete configured-check stages.

Test-Change trailers in target..HEAD were listed again. The cfd587cdf trailer for run-fixtures.ts, both 54006b298 spine/builder trailers and ccf8aceeb's render-fixture-run.ts trailer are unchanged from the accepted reviews and still cite their actual recorded-seed sources. No new trailer is required because this pass changed no code or tests. No planned proof command, fixture, filter, runner configuration or acceptance outcome changed. The audit quickref was reopened. No documented behavior changed, and there is no AREA.md or lesson diff.

The green narrow reproduction does not replace full merge verification. It satisfies this verification-only check.fix handoff, and the current cheap receipt satisfies review's configured checks. The next merge attempt must run its own full merge checks. No further review test run is warranted on this unchanged head.

## Merge attempt 16613589-f511-4698-9f52-adf5849ef126

Recorded top and tested head: `19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2`. Rebase target: `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`. Worktree clean, matching the reviewed repair head. No B rebase, repair or commit. The tracked remote subsequently advanced to `5da0bfe6a39817a5f60940937b5c5d16b3685603`; the command owns any push-time refresh.

Command land run `e400cafd-045e-4395-9dcf-49be9b1d2bb2` is red, `implementation/check-verify-1792858502513-2231533.log`, read through akrogon log. Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Two failed tests: `runParity is importable, injects one browser, and never launches its own` gets child status 11 instead of 0 with empty stderr; `a failing second prepareRun still removes the first scratch root` times out at 120000ms and receives `Command failed: git status --porcelain --ignored` instead of the injected second-setup failure. Cheap checks complete green and the full core finishes red. The complete renderer suite is green (1131 pass, 0 fail), including the repaired favicon case. Audit binding/config_hash and both spine checks also pass.

Neither failed surface nor its dependencies have a plausible cause in this leaf's five-file diff. The parity test imports the Astro variant-parity checker and injects a browser, without consuming the satellite audit. The scratch setup timeout repeats the unrelated failure from prior base runs. Started one unchanged-head `akrogon verify --attempt 16613589-f511-4698-9f52-adf5849ef126`; final result pending. No known-red exemption claimed.

Unchanged-head rerun finished green: `verify verify: 0 implementation/check-verify-1792859803083-2861540.log`, `verify merge 19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2: green`. Read back through akrogon log. The first run is inconsistent, compared with that green rerun on identical code. Both failed tests now pass, as do the leaf proofs and repaired integration cases. No known-red exemption or B repair. No advisory failures. Proceeding to the merge gate with this receipt.

`merged --check --attempt 16613589-f511-4698-9f52-adf5849ef126` returned `ok`. Completion-owner briefs gathered. The subsequent merged call returned `rerun tested=19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2 pushed=001d2a2cf79a5dbaf6574333396b5d48e8b93fe9`: remote advanced, so the command rebased the holder onto `5da0bfe6a39817a5f60940937b5c5d16b3685603`. No push success claimed. B's range-diff confirms all four leaf commits unchanged. The only integrated tree difference is issues/config.yaml from main. Started verification of `001d2a2cf79a5dbaf6574333396b5d48e8b93fe9` under the same attempt.

Updated-head verification is red: `implementation/check-verify-1792861308209-3923681.log`, read through akrogon log. Tested head `001d2a2cf79a5dbaf6574333396b5d48e8b93fe9`, base `5da0bfe6a39817a5f60940937b5c5d16b3685603`, same configured verify command quoted above. Cheap checks pass; core finishes red. Handoff-schema tests again receive missing outputs.deliverable_dir or fail to receive output-parity-mismatch, as on the earlier inconsistent run. Scratch preparation, phase-capture, live-replay and export tests time out. The renderer's ignored-freeze retry test times out at 120000ms. None of those paths has a plausible cause in the leaf diff, which still changes only the audit and binding fixtures. This new head has no green receipt yet. Started one unchanged-head retry under the same attempt, with no repair or known-red exemption.

Updated-head retry passed: `verify verify: 0 implementation/check-verify-1792861803574-1938564.log`, `verify merge 001d2a2cf79a5dbaf6574333396b5d48e8b93fe9: green`. Read back through akrogon log. Classify the preceding updated-head red as inconsistent against this unchanged-head green run. No known-red exemption, advisory failure or code change. Completion-owner briefs gathered again before the final gate and merge call.

The updated-head gate returned `ok`, but merged again returned `rerun tested=001d2a2cf79a5dbaf6574333396b5d48e8b93fe9 pushed=ccf8aceeb121502f9280e479b510ec8de058298f`. The command rebased onto remote `22bd7438b278ce4b0fee4be295bf68995b9e7f57`. B's range-diff confirms all four leaf commits unchanged again. Integrated difference: one line removed from issues/config.yaml on main. Started verification of `ccf8aceeb121502f9280e479b510ec8de058298f` under the same attempt. No push success claimed.

That verification finished red, `verify verify: 1 implementation/check-verify-1792862296083-2644914.log`, read through akrogon log. Tested head `ccf8aceeb121502f9280e479b510ec8de058298f`, base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`, same configured verify command above. Only failures: `a failing second prepareRun still removes the first scratch root` receives `Command failed: git status --porcelain --ignored` and times out at 120000ms; phase-capture's beforeEach/afterEach times out at roughly 30000ms. Both are unrelated to the leaf diff and appeared on earlier base runs. Started the one unchanged-head retry for this new head. No repair or known-red exemption.

Unchanged-head retry remained red, `verify verify: 1 implementation/check-verify-1792862809524-4005137.log`, read through akrogon log. The previous two timeout cases pass. The only failure is `recorded skill source replays in a fresh shallow checkout without the source commit`: git clone is still updating files when the test reaches 30000ms, leaving exitCode null. This path is unchanged by the leaf, with no plausible causal connection to its audit or fixtures. Started `akrogon verify --attempt 16613589-f511-4698-9f52-adf5849ef126 --known-red` on the same head for the required fresh base comparison. Final judgment pending.

Final result: `verify known-red ccf8aceeb121502f9280e479b510ec8de058298f: fail` (exit 1). Fresh base log `implementation/check-verify-1792863342876-988627.log`, read through akrogon log alongside the head log above. Both runners complete cheap checks green and full core red, with real named tests and complete suite summaries. The base shallow-clone test passes; its only failure is `a failing second prepareRun still removes the first scratch root`, with the same git-status error and 120000ms timeout seen before. Consequently the head's clone timeout is not reproduced by this base run. Known-red is not accepted. The renderer suite passes all 1131 tests on the base as well.

No product defect or causal connection to the leaf was established. The unresolved item is verification stability: git clone of the real checkout cannot finish within the existing shallow-replay test timeout on this head run, while a different unchanged scratch-setup operation times out on the base. Do not weaken the ledger-seed contract or alter unrelated test expectations to hide these failures. Return through check.fix under merge-issue Shared endings for the failed comparison, with the exact configured command quoted at the start of this attempt and all head/base evidence above. No code changes, commits or successful pushes were made by B. The holder remains at the command's twice-refreshed head `ccf8aceeb121502f9280e479b510ec8de058298f`, base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`. No operator action or advisory Nit.

## Re-check after favicon fixture repair, 2026-10-24

Verdict: ready. F1 from the second merge pass is resolved. No new Fixes, Nits or operator actions.

Rejected merge base: `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`. Rejected merge head: `dd5023d6ff5d04f335a694815728ad6166fa2f9a`. Reviewed repair head: `19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2`, same handed-off base. Worktree clean. B computed the report's refresh range-diff (`89cec7291cc8107c3fcca6f66991a64593c8451c..a6cd01fc72a87387c64dbeac068c84533d079cc6` versus `2e5311f99c4a36354f5e5970a5c35340f8dd79c9..19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2`): the three previously reviewed commits are unchanged, only 19386059e is added. Review scope is that single-file repair against the rebased rejected head.

`reconcileIdentityBindings` now reads the fixture ledger's recorded config_hash instead of hashing the post-mutation live config. The existing helper serves the initial held/exhausted setup, second-render mutations and spread-upgrade path, so the shared correction covers its callers. Live identity inputs and binding algorithm remain unchanged. No assertions, production code, planned tests, filters or runner settings changed. The missing/non-string seed throws explicitly. The audit quickref was reopened. No documented behavior changed, and no AREA.md or lesson file is in the repair.

The report includes the rejected configured command, output, base/head, rejected-head narrow red reproduction, child halt and repaired-head full-file green command with arguments. Its recorded-run paragraph mistakenly calls `check-verify-1792855950403-1736480.log` the head log: that is the base log. The actual head log is `check-verify-1792855417874-250722.log`, as the preceding merge entry records. This citation error leaves no verification gap: B already read both, and the new retained red reproduction fails at the same favicon assertion.

Evidence read back through akrogon log:

- `check check-fix-favicon-red: 1 implementation/check-check-fix-favicon-red-1792856159039-3407935.log`: pinned Bun, rejected-head criterion 6 fails at favicon-e2e.test.ts:484, 0 pass, 1 fail.
- `check check-fix-favicon-rerun: 0 implementation/check-check-fix-favicon-rerun-1792856654118-350507.log`: repaired-head full favicon file, 15 pass, 0 fail, including held marks, reassignments, exhaustion, persona changes and pinned renderers. Prepending node_modules/.bin to PATH matches bun run's runtime for child processes and widens coverage over the narrow red reproducer. No planned proof command was changed.
- `verify cheap: 0 implementation/check-cheap-1792857236789-1843468.log`: current committed-head configured checks are green. No known-red exemption used for this receipt.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792856873623-946552.log`: five identity-binding cases pass.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792856871473-946558.log`: both invalid-field cases pass.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792856968161-1279060.log`: all three spine tests pass.
- `check recheck-B-favicon-diff: 0 implementation/check-recheck-B-favicon-diff-1792857362713-2090238.log`: B's computed range-diff, complete repair diff, trailers, helper callers and quickref.
- `check recheck-B-proof-details: 0 implementation/check-recheck-B-proof-details-1792857382165-2109587.log`: selected proof PASS lines, completed configured checks and clean worktree.

Test-Change trailers in target..HEAD were listed. The earlier ebd730fcc trailer for run-fixtures.ts and both dd5023d6f spine/builder trailers remain accepted under the prior reviews. The added 19386059e trailer names `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`, cites the real renderer audit's schema mismatch and explains the recorded-seed correction. Accepted: the helper's old seed contradicts the locked ledger-seed outcome and actual planner-recorded seed, while all existing assertions stay intact.

All current proof runs follow the latest helper change. The repair does not touch the audit criterion inputs, and A nevertheless reran them. No additional test run is warranted for this re-check. Full merge checks remain for the next merge attempt.

## Merge attempt d318720c-b2cc-47cb-893f-ac31639c39aa

Recorded top and tested head: `dd5023d6ff5d04f335a694815728ad6166fa2f9a`. Rebase target: `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`. Applied rebase inspected, worktree clean, no B repair or rebase performed. The four-file diff preserves the reviewed product change and fixture repair. Test-Change trailers name all three changed test paths and cite their seed sources.

The command's red run `ed1810dc-28e8-4d6f-ac58-26257491688c` is recorded in `implementation/check-verify-1792854760847-2424759.log`, read through `akrogon log`. Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Observed failures include handoff-schema route and output-parity tests (`Missing outputs.deliverable_dir (required unless the skill output-type is log)` or missing `output-parity-mismatch`), hook fixture/export/cleanup timeouts, satellite-update-discard timeouts, and a render-satellite favicon timeout. The audit's new binding and config_hash cases pass. None of those failed surfaces is changed by this leaf. The handoff fixture and validator are unchanged from the target. This is an initial causal judgment, pending the unchanged-head rerun and, if still red, the required base comparison. No known-red exemption is claimed yet.

Started unchanged-head `akrogon verify --attempt d318720c-b2cc-47cb-893f-ac31639c39aa`, run `60a9a7eb-ec82-4390-bfd7-776d47fcc907`.

The unchanged-head rerun completed red (exit 1), `implementation/check-verify-1792855417874-250722.log`, read through `akrogon log`. Audit fixtures, all 72 audit unit tests, and both repaired distinct-15 spine checks pass. The prior handoff-schema failures did not recur. Remaining failures: `capture-failure-mode.test.ts` second-prepareRun and new-entries cleanup tests time out at 120000ms (the first receives `Command failed: git status --porcelain --ignored` instead of reaching the injected second-setup failure), shallow-checkout replay times out at 30000ms, and favicon-e2e criterion 6 fails `expect(result.first.ok).toBe(true)` with false. These surfaces are unchanged by this leaf. The favicon assertion hides its child's halt, so the base comparison is necessary before accepting that failure as unrelated.

Started `akrogon verify --attempt d318720c-b2cc-47cb-893f-ac31639c39aa --known-red`, run `7277765b-0799-4b23-9576-ce9f933cbdf4`, on the same head. Its fresh base is the target above. Final judgment and receipt pending.

Final result: known-red comparison failed (exit 1). The fresh base command log is `implementation/check-verify-1792855950403-1736480.log`, read through `akrogon log` alongside the head log. Both complete the configured runner with the pinned Bun, cheap checks exit 0, and all four rest groups finish. Base hook failures reproduce the git-status/cleanup and shallow-clone timeouts, with additional phase-capture and live-replay setup timeouts. Those are unrelated runner failures, but they do not account for the head-only render-satellite failure:

```text
head: (fail) favicon e2e > a live held site blocks its mark; an archived site's mark is released (criterion 6) [834.59ms]
head: favicon-e2e.test.ts:484 expect(result.first.ok).toBe(true), received false
head: test:render-satellite: 1130 pass, 1 fail
base: (pass) favicon e2e > a live held site blocks its mark; an archived site's mark is released (criterion 6) [1888.39ms]
base: test:render-satellite: 1131 pass, 0 fail
```

F1: A must reproduce favicon criterion 6 with the pinned runtime, inspect the child `render-result.json` halt that the assertion hides, and establish its real seed source. A likely fixture mismatch remains: `render-fixture-run.ts:557` `reconcileIdentityBindings` still hashes the live config and rewrites schema bindings, while the product now correctly reads the recorded ledger seed. This is a source-supported hypothesis, not a captured child halt. Do not weaken the ledger-seed contract or adjust an assertion merely to pass. Any fixture correction needs a real source and Test-Change trailer.

The known-red receipt is not accepted. No merge gate, push, code edit or commit was performed. Verdict: return through `check.fix` under merge-issue Shared endings. No operator action or advisory Nit.

## Re-check after merge repair, 2026-10-24

Verdict: ready. Previous merge finding resolved. No Fixes, Nits or operator actions remain.

Prior reviewed base and handed-off base: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Prior reviewed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`. Reviewed repair head: `a6cd01fc72a87387c64dbeac068c84533d079cc6`. Worktree clean. B computed range-diff between both recorded ranges: original commits unchanged, only a6cd01fc7 added. Review scope is that two-file fixture repair.

The repair replaces the synthetic 'spine' seed in the spine test and case builder. The test reads the committed case config, preserving independence from the mutable seeded config. hashCanonicalContent(.json) and sha256(stableJsonForHash(config)) use the same stableJson implementation. The case builder now supplies ledgerFor the same config that authorSite uses for schema bindings. No assertions, recorded artifact bytes, production code, runner configuration or planned proof commands changed. The calibration quickref was opened again. No documented behavior changed, and no AREA.md or lesson file is in the repair.

The report carries the rejected command, failing output and base/head, the pinned-Bun reproducer's rejected-head red result, and its repaired-head green rerun with command arguments. Using the narrow failing test file with the same pinned runtime follows implement-issue's merge-repair reproducer rule. Full merge checks remain for merge, with no claim that the narrow run replaces them.

Evidence read back through akrogon log:

- `check check-fix-spine-red: 1 implementation/check-check-fix-spine-red-1792848755253-4188899.log`: both distinct-15 stage-4 cases fail with the rejected run's identical schema binding hashes on the rejected head.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792849126760-329756.log`: same test file and pinned runtime, 3 pass, 0 fail, 56 assertions, after the repair commit.
- `verify cheap: 0 implementation/check-cheap-1792849090780-259950.log`: configured checks from akrogon verify on the repaired committed head. The successful check.fix-to-check.review transition recorded that same head. No known-red exemption used.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792849020680-252581.log`: five identity-binding cases pass.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792849023992-257583.log`: both invalid-field cases pass. These tests and their inputs were unchanged by the repair.
- `check recheck-B-repair: 0 implementation/check-recheck-B-repair-1792849166813-376624.log`: B's clean status, full repair diff, computed range-diff, commit trailers, quickref and canonical-hash implementation.
- `check recheck-B-seed-source: 0 implementation/check-recheck-B-seed-source-1792849188457-391551.log`: builder's actual authorSite binding source, same-config ledger call, current lifecycle head and selected proof PASS lines.

Test-Change trailers in target..HEAD were listed and judged. The original 8f396ac trailer for run-fixtures.ts remains accepted under design D5 as previously reviewed. The two a6cd01fc7 trailers name satellite-review-spine.test.ts and fixtures/unit-outcome/rendered-review/build-review-cases.ts, both matched by src/test-files.ts. Their source is the real case authorSite binding expression and the rejected renderSites output. Both corrections make the fixture ledger describe the artifacts' actual plan-time seed without weakening any assertion. No further test run is needed for this review because the retained runs follow the latest repair and no evidence gap remains.

## Merge pass: repair required

Attempt: `eb38d569-7f60-41e3-a3ad-c84f140efb40`. Rebase target: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Tested head and recorded top: `13fb789d7e5adf34385ad1541f0763323b13fc95`. No code changed or pushed.

The command's red merge run `31eb2212-a958-448b-a0ce-34e09a8d1ba0` has a causal failure in the leaf's changed binding behavior. `.claude/hooks/tests/satellite-review-spine.test.ts:139` writes a synthetic ledger `config_hash: 'spine'` while consuming schema bindings from the recorded fixture. Both stage-4 distinct-15 cases halt in the real renderSites audit because the newly correct ledger-derived seed disagrees with the fixture's binding. The fixture ledger must record the actual plan-time seed hash for those artifacts. A must establish that source and correct the fixture with the required Test-Change trailer. B cannot correct test expectations during merge.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read with `akrogon log`: `implementation/check-verify-1792848441789-3193958.log` (exit 1). Relevant output:

```text
RenderNetworkHalt: site site-1 audit: .../site-1/02-schema/schema.json: 039e16429669269d77785c62c20083a5f2a9df844907b3750a58b6afccf82f95 != 4ccc4561ee50776d39e4f25e68ca96dbb9c63429ece036ae96ecc4549ec6fbdc
(fail) satellite-review spine: distinct-15 > stage 4: verify passes the distinct case with an empty envelope
(fail) satellite-review spine: distinct-15 > stage 4: verify emits the profile repair, real apply redraws, bound and defect halt
```

Other failures in the same log: hooks capture-failure-mode's second-prepareRun cleanup test timed out after git status failed, two satellite-network-plan cases timed out at 5000ms (including a subsequent dilutor-swap assertion), and meta-content-coverage had a hook timeout. These do not explain away the deterministic binding mismatch.

An unchanged-head rerun, `akrogon verify --attempt eb38d569-7f60-41e3-a3ad-c84f140efb40`, was started as run `4d82641f-4e1c-4fe4-a6e9-e95502320bc6` when only the unrelated browser timeout had been inspected. After reading the complete failure list and identifying the causal fixture mismatch, B interrupted this unnecessary rerun with SIGINT (exit 130). It is not green evidence, and no known-red claim is made.

Inspection evidence, retained and read back: `check merge-B-inspection: 0 implementation/check-merge-B-inspection-1792848494994-3963459.log`, `check merge-B-red-cause: 0 implementation/check-merge-B-red-cause-1792848508861-3969050.log`, and `check merge-B-spine-cause: 0 implementation/check-merge-B-spine-cause-1792848517559-3974058.log`. These cover the live diff, documented audit contract, complete red failure list, failing render call, and synthetic fixture ledger seed.

Verdict: return to A through check.fix. Do not weaken the ledger-seed behavior or restore a live-config fallback.

Date: 2026-10-24. Phase: check.review. Verdict: ready.

Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`.
Reviewed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`.

## Scope and judgment

Reviewed the complete two-file diff against brief.md, design.md, plan.md and implementation/report.md. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No Fixes, Nits or operator actions remain.

The planner records the hash used by siteSeed in the ledger. The audit now reads that value through the existing required ledger handoff, rejects missing/non-string config_hash without fallback, and keeps entity intake, persona id and effective geography live. Both renderer audit handoffs supply ledger_path. All entry paths to the binding check pass auditContract first. No migration, planner change, threshold change or additional writer was introduced.

The audit quickref and SKILL.md were opened. The documented calibration-and-rerun workflow now works with the recorded seed. Neither document promises a live-config seed, so no documentation correction is needed. No AREA.md or lesson file is changed.

## Criterion evidence

- C1: two sites with schema and embedded JSON-LD bindings pass per-site and network comparison after calibration/sample-size/drip-cadence edits. The fixture records its binding before editing the live config and uses the independent ledger seed.
- C2: target city, region override, entity intake and persona id edits each halt IDENTITY_BINDING_MISMATCH naming site-1. The existing effective-geography and tampered-binding checks also remain covered.
- C3: missing and numeric config_hash halt naming the field. The numeric case first binds the site under the live hash, proving the old fallback behavior would accept it.
- C4: the check boundary leaves ledger/config/schema bytes identical. The full unedited deterministic audit and renderer-contract cases pass. As plan D7 states, the existing full audit phase-log append is preserved. This leaf adds only a ledger read.

Read back with akrogon log:

- `check audit-ledger-seed: 1 implementation/check-audit-ledger-seed-1792846517165-2222336.log`: pre-fix C1 and C4 fail at the live-seed mismatch.
- `check audit-ledger-seed-config-hash: 1 implementation/check-audit-ledger-seed-config-hash-1792846548948-2263023.log`: missing field produces the wrong diagnostic, and the live-hash-match numeric case does not halt.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792846647832-2370746.log`: all five selected identity-binding cases pass on the reviewed head.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792846649946-2373236.log`: both selected field cases pass on the reviewed head.
- `verify cheap: 0 implementation/check-cheap-1792846687832-2374213.log`: retained configured-check evidence from akrogon verify on the reviewed head. Runner/config files are unchanged.
- `check review-B-audit-suite: 0 implementation/check-review-B-audit-suite-1792846837554-2427483.log`: B ran the full planned `bun run test:audit-satellite-network`, after locked frozen dependency setup, because A's report only recorded filtered fixture runs. Full fixtures pass, including byte-identical and all new cases, followed by 72 passing tests and zero failures. This supplies the missing full-suite evidence without changing code.

The test file's latest change is commit 8f396ac, before the recorded green proofs and B's full run. No planned test or runner was disabled. The recorded red results establish fail-before/pass-after for the changed outcomes.

## Test-Change trailers

One trailer exists in base..HEAD, on 8f396ac:

> Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts adds the four audit-ledger-seed cases plus ldBinding and expectHalt's messageIncludes; writeRendererArtifacts and the geography case expectation re-derive the seed from the ledger's config_hash per design D5 because the audit must seed from the recorded plan-time hash — the only changed existing expectation is the geography case's expected-binding expression. No other existing expectation changed.

Accepted against the brief's ledger-seed outcome and design's explicit instruction to replace the false live-hash fixture expectation. The path matches src/test-files.ts through its test directory. Existing regression assertions remain. The fixture and audit share the unchanged binding algorithm, while expected seed selection and effective geography are independently written in the fixture.

## Inspection trace

Kept and read back: `check review-B-context: 0 implementation/check-review-B-context-1792846731628-2416771.log` (clean worktree, head, commits and complete diff), `check review-B-contracts: 0 implementation/check-review-B-contracts-1792846741050-2419195.log` (audit contract, binding implementation and docs), `check review-B-flow: 0 implementation/check-review-B-flow-1792846752864-2423161.log` (handoffs and audit writes), `check review-B-source: 0 implementation/check-review-B-source-1792846772677-2435801.log` (planner and existing assertions), `check review-B-fixture-order: 0 implementation/check-review-B-fixture-order-1792846791246-2437942.log` (JSON-LD injection order), and `check review-B-test-revision: 0 implementation/check-review-B-test-revision-1792846818271-2466166.log` (latest test revision and unchanged scope).
