# Review B: replay-cases

Date: 2026-10-18
Base: `93a42394de40910089e6c379c453caab337e49bc`
Reviewed head: `87cb533c3f669dd92ef1ceb65c45b1be3a180ec2`
Verdict: **fix**

Initial blind review. No debate artifacts exist (`debate: no`). Reviewed the whole branch, including the hook, content assembly and renderer changes added during live runs. No implementation files changed or commits made.

## Fixes

### F1. Batch recovery discards successful sessions from earlier chunks

Location: `.claude/workflow/scripts/run-satellite-live-replay.ts:700-707`.

Realistic source: the plumbing replay produces more than four content batch handoffs (the retained consumer has at least b1 through b8), and a real Claude launch failure already occurred in live-run-12. This is the failure path the new recovery pass is intended to handle. The source trace is retained in `check review-b-live-source-trace: 0 implementation/check-review-b-live-source-trace-1792337136739-785971.log`.

When a later chunk fails, both throw paths attach only that chunk's fulfilled results to the error. They discard `records`, which already contains every earlier successful chunk. `runBatchPhase` recovers only the attached records, while `dispatchOutcome` correctly skips rerunning the earlier passed handoffs. Consequently those sessions and their dispatch events never reach the receipt. The checker then checks tiers and transcripts only for the sessions retained in the receipt, so recovered replay evidence omits real completed work.

Concrete proof through the exported chunk boundary: six jobs, first four successful, job five rejected, job six successful. Expected retained sessions 1,2,3,4,6. Actual retained sessions: 6 only.

Evidence: `check review-b-chunk-record-loss: 1 implementation/check-review-b-chunk-record-loss-1792337155344-807106.log`, read back with `akrogon log`. This red assertion is caused by the changed error-record handling, not an unrelated baseline failure.

Gap: the added recovery machinery must preserve the real-session evidence used by criterion 4 and the live receipt's tier checks. Preserve earlier chunks and the current chunk exactly once on both error paths. Add a regression covering failure after a successful chunk.

### F2. Ignore-guard failure leaves a freeze that rejects its prescribed retry

Location: `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts:152-156`, interacting with the existing frozen-version refusal at lines 74-78.

Realistic source: the checkout currently has `seo/` in its common Git info/exclude, which masks the frozen satellite-tokens schema. This is the exact local rule that caused the branch's missing closure asset. A developer bumping the renderer and running the real freeze command encounters the new guard after render.js, closure.json and runtimes.json have already been written.

The guard tells the developer to force-add the masked asset or fix the rule. After doing so, rerunning immediately refuses `RENDERER_VERSION_FROZEN` because render.js exists. Expectations were never recorded, leaving an incomplete version that the command treats as complete.

Concrete proof: archived this head into a disposable Git repository, reproduced the existing `seo/` exclude, changed only the scratch renderer version to 1.7.99, and ran the real freeze CLI. First run: `FREEZE_IGNORED_FILES`, exit 1. Force-added the named schema and retried. Second run: `RENDERER_VERSION_FROZEN`, exit 1. Scratch tree was removed by an EXIT trap.

Evidence: `check review-b-freeze-recovery: 1 implementation/check-review-b-freeze-recovery-1792337177822-826576.log`, read back with `akrogon log`.

Gap: the new guard's repair instruction does not restore the real freeze workflow. Refuse before publishing a freeze, or ensure the failed freeze can be safely completed after the named correction. Preserve refusal to overwrite a genuinely complete frozen version.

## Verification and criteria

- Criteria 1-3: source wiring matches the plan. Default fixture seeding remains unchanged, missing roots are rejected before consumer/session creation, and both first-build research handoffs select the declared finalize route and derive their objectives from its entries. The planned cases and consumer tests pass.
- Criterion 4: no receipt exists at the reviewed head. The report explicitly records the operator's 2026-10-18 acceptance of recorded partial runs and instruction to run no further Claude-backed sessions. This review preserves that recorded exception and launched no model sessions. Run 19's retained log confirms it stopped at network-review-verify, rather than claiming it reached the human gate.
- Current focused verification: `check review-b-current-targeted: 0 implementation/check-review-b-current-targeted-1792337145317-783590.log`, 314 tests across 11 files, using the repository's `--isolate` convention after the configured locked setup. Covers criteria, consumer, batch, verification gates, phase decisions, pretool, deliverable verification, outcomes, finalize and verify. Log read back.
- Required cheap check: report's `check cheap: 0 implementation/check-cheap-1792336731239-146159.log` was read back. The two later commits change commit messages/trailer evidence only, not files. `akrogon verify --known-red` reused green receipt `a40cc501-6efb-435d-84f4-f4f328dbe08f` for tree `1c8694fe0972009a0be97369f38cd9290a8364b6`.
- The report's unisolated combined runs both have the same 11 failures, so they are not a green retry and do not establish “inconsistent.” They are not used as passing evidence here. The current isolated run above passes all those suites.
- No planned runner or check configuration was skipped, filtered or disabled by the diff. Current targeted proof postdates the last test/helper change. F1 and F2 remain red despite the existing green suites.
- Temporary proof trees were removed. Worktree stayed clean.

## Documentation

Opened the affected runbook, research skill declaration, content finalize procedure, workflow/hook/skill area entry points and validation contract. The runbook documents the fixture-root option and preserves the default plumbing behavior. No AREA.md changed in this diff. No lesson removal is present.

## Test-Change trailers

Applied the installed `src/test-files.ts` rule. The slot-group expectation changes are justified by the real worker-pin admission rule. Fixture fingerprint edits follow the deterministic log hash. The favicon exhaustion target follows the active renderer version, while the two new expectation files come from the freeze recorder. Other existing test changes add reproductions, rather than removing prior assertions. The scratch fixture correction supplies pins required by the actual builders. Full-path citations in the final two commits clarify earlier abbreviated trailers.

All trailers in base..HEAD follow:


- `87cb533c3` Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded by freeze-renderer for the strapline-wrap freeze (source: test/record-expectations.ts --record 1.7.1)
- `87cb533c3` Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json recorded by record-expectations for the header-wrap freeze (source: test/record-expectations.ts --record 1.7.2)
- `6fc936db3` Test-Change: .claude/hooks/tests/deliverable-verification.test.ts reproduction for the false positive a real run hit: a markdown link whose text starts 'Your ' is not an unsubstituted slot (run 16)
- `6fc936db3` Test-Change: .claude/hooks/tests/fixtures/unit-outcome/extraction-review/evidence.json recorded evidence gains log_fingerprint = sha256 of its log.md after the dedupe key change
- `6fc936db3` Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/evidence.json recorded evidence gains log_fingerprint = sha256 of its log.md after the dedupe key change
- `6fc936db3` Test-Change: .claude/hooks/tests/fixtures/unit-outcome/satellite-update/evidence.json recorded evidence gains log_fingerprint = sha256 of its log.md after the dedupe key change
- `6fc936db3` Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts expectations follow the conditional rethrow: a recovered batch phase no longer rethrows the chunk error
- `6fc936db3` Test-Change: .claude/hooks/tests/pretool-skill.test.ts case for a gate-blocked DONE log staying retriable past log-collision (run 16 retry refusal)
- `6fc936db3` Test-Change: .claude/hooks/tests/unit-outcomes.test.ts regression for a retried batch attempt recording units by its own log fingerprint (run 15 close failure)
- `6fc936db3` Test-Change: .claude/hooks/tests/verification-gates.test.ts reclaim path admits an unfinished record whose caller transcript ends in cost-state; live sessions still refused (run 17)
- `6fc936db3` Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts hardcoded to_version follows the 1.7.1 and 1.7.2 renderer bumps so the exhausted-upgrade case still reaches favicon exhaustion
- `6fc936db3` Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts finalize assembles evidence lacking the generation stamp (run 8 FINALIZE_MANIFEST_SCHEMA_INVALID)
- `6fc936db3` Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts verify gains the generation_missing: links disposition paired with the finalize assembly
- `dbbf5c09e` Test-Change: favicon-e2e exhausted-upgrade target follows the renderer
- `630fc7c79` Test-Change: dead-transcript records reclaim, live-transcript records
- `35dacdec1` Test-Change: a DONE log owned by a blocked record admits the redispatch.
- `8f318f87e` Test-Change: a [Your Phone Number] slot still fails while a real link
- `3a932e703` Test-Change: same handoff id evaluated first with a missing log, then
- `6abd156cd` Test-Change: recorded unit-outcome evidence gains the deterministic
- `049fc4892` Test-Change: favicon-e2e exhausted-upgrade target follows the renderer
- `23ae8d18b` Test-Change: satellite-live-replay-batch-phase.test.ts gains dispatchOutcome
- `5b677705f` Test-Change: finalize-network.test.ts gains the draft close-out pair
- `b83ccfa7a` Test-Change: .claude/hooks/tests/verification-gates.test.ts added two cases
- `5028055bc` Test-Change: .claude/hooks/tests/satellite-live-replay-batch-phase.test.ts
- `ec546f465` Test-Change: .claude/hooks/tests/satellite-live-replay-batch-phase.test.ts slotPoolSize cases retargeted to slotGroupMembers against a named worker skill; the slot-1-group reading contradicts the pin-mismatch guard that now blocks dispatches
- `e600e4f5f` Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts scratch fixture gains model/effort pins plus a prep skill file for the pin reads, and the route-change pattern targets the real closing delimiter; no expectation changed

## Operator actions

None. Neither fix requires a new live grant or a change to locked design decisions.

## Nits

None retained.

## 2026-10-18 check.repair B

Starting reviewed head: `87cb533c3f669dd92ef1ceb65c45b1be3a180ec2`.
Repaired head: `3956b17aff6c71595783a309617cbcf4fbbc0226`.

Read both initial reviews. A has no Fixes. Both B Fixes are repaired, each with a separate reproduction-test commit followed by its own fix commit.

### F1 repaired

- Reproduction commit: `7af34b1ba`. One regression covers watch failure and completion failure after a successful first chunk, requiring every fulfilled session exactly once.
- Fix commit: `7d5e18a32`. Collect the settled chunk's successful records before examining either error path. Both errors now carry the accumulated records, and the success path no longer appends them again.
- Red: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792337356253-1030434.log`, 14 pass / 1 fail, earlier four sessions missing.
- Green: `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792337385027-1092846.log`, 15 pass / 0 fail. Both failure branches execute in the regression.
- Searched the drivers for the same error-record handling. Both affected throw paths are in the shared live replay chunk function and are fixed. Its initial-run and recovery callers use the same function. The update driver has no matching recovery-record attachment.

### F2 repaired

- Reproduction commit: `a115fd322`. One real-CLI regression reproduces the checkout's `seo/` ignore rule in a disposable Git repository. It requires refusal without render.js, successful freeze plus recorded expectations after correcting the rule, and refusal to overwrite the completed freeze.
- Fix commit: `3956b17af`. Check the known bundle, module table and asset output paths before Bun.build publishes files. The existing completed-version refusal remains first. The error now directs the developer to correct the ignore rule and rerun.
- Red on the committed test's exact source: `check repair-b-f2-red-current: 1 implementation/check-repair-b-f2-red-current-1792337437017-1163036.log`. The refused freeze incorrectly left render.js.
- Green: `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792337452307-1181875.log`, 1 pass / 0 fail. The final committed source was rerun in the proof below after formatting.
- The regression removes its disposable archive/repository in finally and asserts absence. No frozen renderer, recorded expectation, local exclude rule or outside resource was changed in the real checkout.

### Acceptance evidence on the repaired head

`check repair-b-planned-proofs: 0 implementation/check-repair-b-planned-proofs-1792337484765-1209896.log` runs the configured locked setup followed by:

```text
bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts
bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts
bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts
bun test ./.claude/skills/dev-render-satellite/test/freeze-renderer.test.ts
```

Results: 6 + 9 + 15 + 1 tests pass, zero failures. The first two commands are the planned acceptance proofs authored before B's repair, and both pass on the repaired head. They reprove criteria 1-3 after the driver change. Criterion 4 retains the operator exception recorded by both initial reviews and the implementation report: no further Claude-backed runs. This pass performed no live session launches and required no new grants.

`akrogon verify` on the committed repaired head passed: `verify cheap: 0 implementation/check-cheap-1792337511988-1211368.log`, `verify leaf 3956b17aff6c71595783a309617cbcf4fbbc0226: green`. No merge_checks were run.

All cited test/check logs were read back with `akrogon log`. Both new tests carry Test-Change trailers citing their finding's real source. Existing expectations were not corrected or deleted. Final diff check passed and the worktree is clean: `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792337519514-1256441.log`.

### Handed to A

None. No open operator actions. No reusable Nit retained by B. Ready for merge.

## 2026-10-18 merge B: stack verification red

Attempt: `56c855bd-33b7-4e1a-ae5f-b554b63298cc`.
Fetched/rebase target recorded by the command: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`.
Tested stack head: `2849f26869e4a3fbfcc01bb5c5e9905f73ce862a`.
Members: cadence-capture, purchase-facts, formspark-settings-update, shown-prop-coverage, export-ingest, url-serving, frozen-assignment, media-range-live.

The worktree was clean and matched the assigned top. No fetch, rebase, commit, repair or push was performed by this seat. Read the completion owners' briefs before the attempted landing.

Command: `akrogon verify --attempt 56c855bd-33b7-4e1a-ae5f-b554b63298cc`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify verify: 1 implementation/check-verify-1792338241810-1689063.log`; `verify merge 2849f26869e4a3fbfcc01bb5c5e9905f73ce862a: red`. hooks:selftest completed 4,358 tests: 4,356 pass, 2 fail. The failure stops framework:verify at its fast stage, so the core stage is not passing evidence.

### Stack failures

- M1, purchase-facts: `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` fails on `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The newly added validator reads `spec.inputs.purchase_facts` but the owning skill's input declaration does not cover the read.
- M2, formspark-settings-update: `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` fails on `integrations/tests/formspark-update.test.ts:123,124,130,131`. The newly added test derives fixtureBase from REAL_INTEGRATIONS and creates its fixtures in the checkout's .temp.

The full log was read through `akrogon log`. Relevant output is retained in `check merge-b-red-details: 0 implementation/check-merge-b-red-details-1792338262388-1784571.log`. Both implicated files are additions in the tested stack against its built_on base, with direct causes shown by `check merge-b-specific-causes: 0 implementation/check-merge-b-specific-causes-1792338276717-1788639.log`. These are stack-caused failures, so no unrelated-failure retry or known-red acceptance applies.

A top carrying members cannot be repaired in place. Route this red stack through the command's check.fix ending so it records the rejected member heads, restores the holder and restarts its turn alone. Nothing has landed and no completion broadcast is due.

Observed phase result: `stack red; holder turn restarts alone`. The stack did not land. This pass ends here as required for a rejected stack.

## 2026-10-18 merge B: memberless attempt red

Attempt: `103f2d01-10ef-4460-a3f8-09276f08b94e`.
Rebase target / built_on: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`.
Rejected tested head: `80bae902be07abb77c09fe627c00f629ec21cf6a`.
Members: none. The command applied the holder-only top before this prompt. The worktree was clean and matched it. B made no code changes or commits and performed no fetch, rebase, push or live model run.

Command: `akrogon verify --attempt 103f2d01-10ef-4460-a3f8-09276f08b94e`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify verify: 1 implementation/check-verify-1792339108150-1821717.log`; `verify merge 80bae902be07abb77c09fe627c00f629ec21cf6a: red`. The fast stage passed. The core stage ran to completion and failed. The source-log readback and focused extracts are retained in `check merge-b-solo-failures: 0 implementation/check-merge-b-solo-failures-1792339128118-2405526.log` and `check merge-b-solo-renderer-cause: 0 implementation/check-merge-b-solo-renderer-cause-1792339145374-2411214.log`.

### Failures for A

- M3, renderer expectations: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` fails reproducing this leaf's new 1.7.1 and 1.7.2 fixtures, and the current-source comparison to frozen 1.7.2 fails. For site-1, both fixtures expect tokens hash `3fdfd82a15155e63796595f7fa0a4da5cf1be8d007df67c5ba8986d61f09aa9b`, while the run produces `c6c11455e95bcfeb90718ec35eb4a836f417c06e2de3698291a54419661bcc9b`. Dist hashes also differ. These expectation files and the associated freezes were added by this leaf. The configured runtime is Bun 1.4.3-canary.1 revision 620b50f6a. This observation does not establish runtime version as the root cause. Investigate the actual input/output difference before correcting any expectation.
- M4, rendered navigation: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` has 168 pass / 1 fail. The real `site-nav e2e > plan, render, capture, gate and negatives` runner fails `ASSERT cap.header_1440:site-4: {"rows":1,"overflow_px":5}`, then its parent reports no result.json. This leaf changed the renderer header CSS and active frozen version, so it is not a no-plausible-cause baseline failure.
- M5, remote-image: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` reports `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and one failed assertion. This area was not changed by replay-cases. Its independent cause is not established here and it is not counted as passing or known-red evidence.

The command strings above were read from the tested package configuration: `check merge-b-failing-command-lines: 0 implementation/check-merge-b-failing-command-lines-1792339155278-2413679.log`.

The full merge run has direct causes in this leaf's diff (M3 and a plausible renderer cause for M4), so the unrelated-red whole-run retry rule does not apply. In-place merge repair cannot correct test expectations. Route to A's check.fix with this rejected base/head and full command so A can repair and retain red/green rerun evidence. No expectation or test was changed by B at merge, and nothing was pushed. No completion broadcast is due.

## 2026-10-18 check.review B: repair re-check

Verdict: **ready**.
Prior reviewed/rejected head: `80bae902be07abb77c09fe627c00f629ec21cf6a`.
Prior and handed-off base: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`.
Reviewed repaired head: `a272e79d54568b8741f99048449a17c9715044c2`.

Reviewed only `80bae902b..a272e79d5`, the one repair commit. The report records no branch refresh or rebase, so no range-diff is needed. Source diff, old/new frozen bundle comparison and fixture-reseed provenance are retained in `check recheck-b-delta-details: 0 implementation/check-recheck-b-delta-details-1792340087152-2937593.log`. Earlier F1 and F2 remain closed; the repair does not change those implementations.

### Prior merge findings

- M3 closed. Upstream `619f162315ef506b03f953a24be5a243452a616b` really changed the fixture offset from 0 to 76. The corrected 1.7.1/1.7.2 expectations match the hashes produced on the rejected head, so the replacement expectations have a real changed-input source. Existing frozen renderer directories stay unchanged. The new 1.7.3 bundle differs from 1.7.2 only by the scoped header CSS and corresponding module version. All frozen versions reproduce and the current source matches frozen 1.7.3.
- M4 closed. The repair restores brand-center's column behavior and applies wrapping only to row headers and the topbar. The original site-nav test and assertions remain intact. Its rejected-head log shows site-4 overflow 5px; its repaired-head log passes the same case.
- M5 withdrawn as a mistaken finding. The printed remote-image FAIL comes from the expected negative control. `proxy-control.js` deliberately inserts a request, forwards the failing child's output, and asserts child exit 1. The subsequent normal run passes, and the whole command exits 0. The earlier review's unresolved-failure description and the implementation report's “base-red” interpretation are superseded by this source-backed explanation. No baseline-red exception is needed. Evidence: `check recheck-b-remote-output-contract: 0 implementation/check-recheck-b-remote-output-contract-1792340199207-3069510.log` and `check recheck-b-remote-result: 0 implementation/check-recheck-b-remote-result-1792340209788-3075907.log`.

### Rerun evidence

The check.fix report records the rejected merge command, exact reproducing commands and arguments, rejected base/head, unchanged rerun base, repaired head and green results for the two real failures. Read these original red/green logs back:

- `check checkfix site-nav-e2e repro2: 1 implementation/check-checkfix%20site-nav-e2e%20repro2-1792339313475-2529097.log`.
- `check checkfix site-nav-e2e fixed: 0 implementation/check-checkfix%20site-nav-e2e%20fixed-1792339845489-2855323.log`.
- `check checkfix expectations repro: 1 implementation/check-checkfix%20expectations%20repro-1792339664131-2793373.log`.
- `check checkfix expectations re-verify: 0 implementation/check-checkfix%20expectations%20re-verify-1792339831425-2851098.log`.

B supplied current evidence for the changed favicon test and the configured-runtime concern, without rerunning merge_checks:

- `check recheck-b-repair-proofs: 0 implementation/check-recheck-b-repair-proofs-1792340133022-2949060.log`: locked setup, `bun run test:renderer-expectations`, then `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`; expectations pass and 12 favicon cases pass.
- `check recheck-b-navigation-and-freeze: 0 implementation/check-recheck-b-navigation-and-freeze-1792340170861-2992591.log`: site-nav passes under the project Bun test runner, followed by the real freeze regression passing on the current source.
- `check recheck-b-pinned-expectations: 0 implementation/check-recheck-b-pinned-expectations-1792340190588-3043649.log`: expectations also pass with node_modules/.bin explicitly first in PATH.

All cited logs were read back. The existing criteria run has 30 pass / 0 fail (`check checkfix criteria: 0 implementation/check-checkfix%20criteria-1792339895311-2903248.log`). The repair does not change those criterion tests or their replay behavior. Required `checks.cheap` is green on this head (`check cheap: 0 implementation/check-cheap-1792339929025-2906067.log`, log read); B's `akrogon verify` reused receipt `b13edaa1-48eb-41ff-a809-34037b599845` for tree `9d758f30dcafb22a574178043ccb2e8bc5ab5a88`. No current proof predates its changed source/test. Full merge verification remains the next merge turn's job.

### Repair Test-Change trailers

The repair commit has these four trailers, all checked against the real sources above:

- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`: upgrade target follows renderer 1.7.3; the exhaustion assertion remains unchanged.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json`: upstream fixture reseed requires re-recording.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json`: same upstream fixture reseed.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json`: newly frozen scoped-wrap renderer's recorded outputs.

Opened the renderer skill's header behavior contract. No documented contract changed, no AREA.md changed, no lesson was removed, and no check was skipped or filtered by the repair. No new Fix or Nit found. No operator action or live model session was needed. Criterion 4 retains its previously recorded operator exception.

Recorded the judgment lesson from the corrected M5 interpretation under the registered checkout's `learnings/history/2026-10-18-expected-negative-control-output.md`, with one active line in `learnings/LESSONS.md`; left uncommitted for the operator. This is not a product-defect seed. No reusable Nit is retained.

## 2026-10-18 merge B: attempt 0a2638eb red

Attempt: `0a2638eb-79e8-4ef4-92bc-ce5f81defa4a`.
Built_on / rebase target: `9174320acd61cc7cf38e0be401af66dd5f4b27ad`.
Tested head: `f730200063cdd5c439b5169e365f1ecfcd4d46ca`.
Members: purchase-facts, formspark-settings-update, shown-prop-coverage, export-ingest, url-serving, frozen-assignment, media-range-live.

The worktree was clean and matched the assigned top. No fetch, rebase, code change, commit, live proof or push was performed by B.

Ran `akrogon verify --attempt 0a2638eb-79e8-4ef4-92bc-ce5f81defa4a`. The failing configured command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify verify: 1 implementation/check-verify-1792340984242-3302520.log`; `verify merge f730200063cdd5c439b5169e365f1ecfcd4d46ca: red`. hooks:selftest finished 4,358 tests: 4,356 pass, 2 fail. Core checks did not run after the fast-stage failure.

The same real stack-caused failures recur:

- M1: `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` names `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`.
- M2: `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` names checkout writes at `integrations/tests/formspark-update.test.ts:123,124,130,131`.

Both implicated files remain additions against this attempt's built_on base. The member heads are unchanged from the earlier rejected stack: purchase-facts `3bc0f0153e0c1429aedc39810ba275c1444be1b1`, formspark-settings-update `9a6ef70ea5adccef08ee5413cdd38e540ac0862e`. The base moved, so the command re-included them. Their defects were not repaired in this turn.

Read the full kept log through `akrogon log`; relevant failures and diff evidence are retained in `check merge-b-third-red-details: 0 implementation/check-merge-b-third-red-details-1792341027068-3359360.log`. These failures have direct causes in member diffs, so no unrelated-failure retry or known-red acceptance applies. A stack with members permits no in-place repair. Record the rejected stack through check.fix and end this pass. No completed owner or broadcast is due.

Observed result: `stack red; holder turn restarts alone`. Nothing was pushed.

## 2026-10-18 merge B: attempt 2b3d9940 green

Attempt: `2b3d9940-92f9-4252-bd81-3d1240ba2911`.
Built_on: `9174320acd61cc7cf38e0be401af66dd5f4b27ad`.
Tested head: `5a37b06bd75f39fe9a1c352997adeb352a6b1d6f`.
Members: none.

The worktree was clean and matched the command-applied top. No fetch, rebase, commit or code change was made by B. Completion owner context and the epic's leaf briefs were gathered in `check merge-b-fourth-owner: 0 implementation/check-merge-b-fourth-owner-1792341230759-3491249.log`.

`akrogon verify --attempt 2b3d9940-92f9-4252-bd81-3d1240ba2911` passed the full configured merge check: `verify verify: 0 implementation/check-verify-1792341844310-3370117.log`; `verify merge 5a37b06bd75f39fe9a1c352997adeb352a6b1d6f: green`. Both fast and core stages completed. The kept log was read with `akrogon log`; the read-back confirmed the green run, and the worktree remained clean at the tested head. No advisory commands are configured. The previous renderer repairs are included; the remote-image negative-control output is not a failed check.

Criterion 4's recorded operator exception remains unchanged; this pass launched no Claude-backed replay or new live proof. Proceed to the trailer gate and command-managed landing of the tested head.

Landing result: `merged --check` returned `ok`; the final `merged` call exited 0 and printed `moved merged`. It also reported `checkout pending: error: Entry learnings/LESSONS.md not uptodate. Cannot merge.; 42 behind origin/main; commit or finish the overlapping edit`. The registered checkout refresh is pending on that uncommitted edit, which the skill requires leaving for the operator. No issue-complete or epic-complete line was printed, so no completion broadcast was due.

Post-landing read-back: local HEAD and origin/main both resolve to `5a37b06bd75f39fe9a1c352997adeb352a6b1d6f`. A separate ls-remote inside run-check lacked GitHub authentication (`could not read Username for https://github.com`) and exited 128; this was a diagnostic read after the successful command-managed landing, not a failed push. Evidence: `check merge-b-landed-head: 128 implementation/check-merge-b-landed-head-1792341904292-3702313.log`.
