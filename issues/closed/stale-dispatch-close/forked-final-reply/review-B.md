# Review B: forked-final-reply

Date: 2026-11-03. Phase: check.review. Verdict: **ready**.

Base: `77206757568c265027fca044f970fc0e40d700df`.
Reviewed head: `9299173af4b510f7bc9d5d6d0a0d650f79288b86`.

## Findings

No Fixes, Nits or operator actions.

Reviewed both changed files against the brief, design, D1–D7 and the report. Traced `legacyTerminalEvidence` through both fork replay callers, the checked bind/claim, `completeDispatchResult`, offer resolution, transcript terminal selection and fork effort evidence. Final-reply text uses the same text-block concatenation as `assistantText`, so it satisfies `lastEntryClosesRun`. Offer resolution rejects malformed lines before the indexed reply read, preserving the inspector's entry index. Open launches refuse before acceptance. Handback endings remain accepted, and the deferred route retains its previous handback-only behavior.

## Criteria and verification

1. **C1:** The CLI test exercises both `--step review` and the exact selector over receipt-only, no-ledger state. It checks recovered worker/task binding, claim and passed completion, rendered-review unit status, and the real `advance-phase` transition using a schema-valid review artifact.
2. **C2:** Six negative cases check offered, unattributed offer, missing transcript, tool-call ending, harness ending and open launch. Each requires an unresolved result with no claim or completion.
3. **C3:** The planned four-file regression run covers ledger-backed, legacy handback, deferred, suspended, pruned-child and killed replays. The new success case also checks a repeated selector refuses an already-passed attempt.

Read the following kept logs with `akrogon log`:

- `check ffr-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-final-1793713827282-3613807.log` — 108 passed, 0 failed, including all seven new cases. This run follows both commits and therefore the latest test/helper/product edits. It uses the exact four-file command in the plan and also runs all cases selected by the focused criterion command.
- `check ffr-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-red-final-1793713373477-3580822.log` — the success criterion fails before implementation because the no-ledger worker has no handback. This earlier test draft grouped the negative cases, but the success scenario and failing assertion match the kept test.
- `check ffr-viol-lastmsg: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-viol-lastmsg-1793713467014-3595205.log` — omitting the reply from effort evidence produces `EFFORT_UNVERIFIED`, confirming the consumer dependency.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-cheap-1793713848173-3621473.log` — configured checks passed, including hooks typechecking. Completed leaf verify receipt `ce97bd19-4074-45a0-b5ef-df249225f81a` records this exact reviewed head with setup exit 0 and cheap exit 0.

The report's focused and regression commands match the plan. No proof-command correction, skipped planned case, disabled check, runner/config/lockfile change or stale final green proof was found. Existing completed evidence was reused without rerunning unchanged checks. No model or external action is involved.

## Test-Change trailers

Range: `77206757568c265027fca044f970fc0e40d700df..9299173af4b510f7bc9d5d6d0a0d650f79288b86`.

Commit `0403671fc3483c1cb94b50d95890816f09c165a8`:

> Test-Change: .claude/hooks/tests/lost-receipt-replay.test.ts adds 7 forked-final-reply cases plus the test-ffr-rendered blueprint, test-rendered-satellite-batch fixture skill, and review-manifest/site-review/seed helpers; no existing expectation changed

Accepted against brief criteria 1–2 and source #533. The changed path matches `src/test-files.ts`. Existing assertions remain intact. The existing `phaseHandoff` helper gains a blueprint argument whose default preserves existing callers. The product commit changes no test file and needs no trailer.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, the script's replay contract, and workflow `orchestrator/verification.md` and `orchestrator/invoke-contract.md`. The script header documents the new final-reply acceptance. The unchanged operator pages' replay and selector instructions remain accurate. No AREA file or index pointer changed. No shared inspector, offer resolver, binding helper, unit-outcomes code or excluded `stop-excluded-worker.ts` change was introduced. No lesson removal or reusable Nit requires a lesson entry.

## 2026-11-03 check.repair

Read both initial reviews against unchanged head `9299173af4b510f7bc9d5d6d0a0d650f79288b86`, base `77206757568c265027fca044f970fc0e40d700df`. A's F1 is the only Fix. B's initial review has none. No operator action is open.

### F1 assessment

The proposed malformed-line failure cannot reach `terminalReplyText` on the final-reply route. `resolveHandbackOffer` returns `unknown` for any unparseable or non-object nonblank line (`effort-evidence.ts:729–739`). `legacyTerminalEvidence` returns unresolved for that result at lines 486–488, before the indexed reply read at line 500. Thus every accepted final-reply transcript has one parsed entry per nonblank line. The differing indexing methods do not produce the consequence F1 claims under the current contract.

Ran the actual inspector and offer resolver on a temporary worker transcript containing a malformed line followed by an attributed `end_turn` final reply. The inspector returned `final-reply` at index 0, and the offer resolver returned `unknown` with the unparseable-line detail. Replacing the file with the clean final reply returned `not-offered` and index 0. This confirms the existing refusal, rather than a failing completion criterion. The temporary directory was removed in `finally`.

Evidence, read back with `akrogon log`:

`check b-repair-f1-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-repair-f1-proof-1793714154024-3689843.log`

The locked design explicitly says `unknown` stays unresolved, and brief criterion 2 requires that refusal. Counting parsed lines in `terminalReplyText` would leave the same refusal in place. Making the malformed transcript complete, as F1 requests, would require changing the locked unknown-offer rule. The finding also supplies no evidence that the lost hook-state writes in #533 caused malformed transcript lines.

No product or test changes were made, so there is no repair commit or fail-before/pass-after claim. The planned proofs and green receipt on the unchanged head remain applicable. No planned proof input changed. No new verification run is needed for the `check.fix` handoff.

### Handed to A

- **F1:** Resolve the finding's requested malformed-transcript completion against the locked unknown-offer refusal. Exception: changing a locked brief/design decision is reserved for A. B recommends withdrawing F1 because its stated failure path is blocked before the indexed read. No reproducing test can fail for that claimed path without bypassing the locked refusal.

## 2026-11-03 check.review after check.fix round 1

Verdict: **ready**. No Fixes, Nits or operator actions remain.

Prior reviewed base and handed-off base: `77206757568c265027fca044f970fc0e40d700df`.
Prior reviewed head: `9299173af4b510f7bc9d5d6d0a0d650f79288b86`.
Reviewed repair head: `3cc2506a7b26933b2c61359718f99ae54eb3da3d`.

Reviewed only the repair diff from the prior head. It contains one commit, `3cc2506a7b26933b2c61359718f99ae54eb3da3d`, changing only the comment above `terminalReplyText`. The comment now states that parsed-entry and nonblank-line indexes agree because the upstream offer resolver refuses malformed transcripts. Confirmed this against the live caller and resolver. No executable behavior or documented operator behavior changed. No AREA file or index pointer changed. No test, fixture, helper, runner or configuration changed, and the repair commit has no `Test-Change` trailer because it changes no test file. The initial trailer assessment remains valid.

A explicitly withdrew F1 in `implementation/report.md` as disproven by B's prior proof. Accepted: the locked unknown-offer refusal remains intact, and the requested malformed-transcript completion is not a qualifying success scenario. The earlier `Handed to A` entry is resolved. There was no branch refresh, proof-command correction or rejected merge run in this repair pass.

Evidence read back with `akrogon log`:

- `check b-recheck-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-recheck-diff-1793714382911-3796905.log` — exact repair diff, commit, clean worktree, whitespace check and current verify receipt.
- `check ffr-fix-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-fix-final-1793714337691-3752707.log` — the planned four-file command passed all 108 tests, including all seven final-reply cases, on the handed-off head.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-cheap-1793714354968-3768428.log` — completed leaf verify receipt `3d53bc62-8eb7-40fd-9a24-0c00fc5aebed` records the reviewed head with setup exit 0 and cheap exit 0.

Existing current-head evidence is sufficient, so no unchanged test was rerun. No reusable Nit remains to record.

## 2026-11-03 merge attempt b72de5c8-4a18-4962-ae6d-2d170c2b021a

Applied rebase target: `5d509bb677681e372fb0583872ce9639e665fedc`.
Prior reviewed base: `77206757568c265027fca044f970fc0e40d700df`.
Prior reviewed head: `3cc2506a7b26933b2c61359718f99ae54eb3da3d`.
Tested top: `26fb14cef26a462cec9a349d1b0158baaac1545c`.

The worktree is clean at the command-applied top. `git range-diff 77206757568c265027fca044f970fc0e40d700df..3cc2506a7b26933b2c61359718f99ae54eb3da3d 5d509bb677681e372fb0583872ce9639e665fedc..26fb14cef26a462cec9a349d1b0158baaac1545c` shows all three leaf commits unchanged (`=`). No conflict resolution or extra change was introduced. B did not fetch, rebase or commit.

Evidence read back with `akrogon log`:

`check b-merge-red-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-merge-red-receipt-1793715283851-284321.log`

### Initial rejected run

Merge verify run `057ecca6-5370-4968-84c9-681477a7244b` ran the exact command `bun run framework:verify` on the top above, setup exit 0, verify exit 1. Read its kept log with `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-verify-1793715253820-46961.log`

Two tests failed:

- **M1:** `.claude/hooks/tests/capture-failure-mode.test.ts`, `capture-verify.ts --case record keeps failure evidence at caller and default holders`. The fixture consumer's `bun install --frozen-lockfile` failed while downloading ffmpeg: `unexpected end of file`, `Z_BUF_ERROR`, `install script from "ffmpeg-static" exited with 1`. The capture therefore failed before the expected stub-Claude failure, producing no `.claude.json` for its absence check.
- **M2:** `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `design-prep renderer upgrade intent > a malformed renderer-upgrade.json halts prep naming its path`. The test timed out after 5000 ms and observed empty output instead of the upgrade path.

Neither failing test nor its fixture install/designer implementation is changed in the leaf. The traced first failure is an external download error, and the second is a timeout in the unchanged homepage prep path. Neither has a plausible cause in the two-file leaf diff. Under the merge skill's unrelated-red rule, B started one rerun of `akrogon verify --attempt b72de5c8-4a18-4962-ae6d-2d170c2b021a` on the unchanged top, run `1ab2d44c-3ba3-4af5-9c26-47ec516427aa`.

### Retry and known-red result

The retry completed on the same base and head with setup exit 0 and `bun run framework:verify` exit 1. Read its log with `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-verify-1793715600123-287785.log`

M1 passed on retry (76271.94 ms). M2 passed on retry (917.23 ms). Those individual failures are inconsistent, but the retry as a whole remains red:

- **M3:** `test:variant-parity`, exact script command `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`, exited 1 on its `fail-fallback-never-runs` fixture. Output: `[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal`. This is a real named fixture failure in the unchanged parity runner. No parity implementation or fixture is in the leaf diff, and no causal connection to the completion replay change was found.

Ran the required `akrogon verify --attempt b72de5c8-4a18-4962-ae6d-2d170c2b021a --known-red` on unchanged head `26fb14cef26a462cec9a349d1b0158baaac1545c`. It exited 1 with `verify known-red 26fb14cef26a462cec9a349d1b0158baaac1545c: fail`.

The base comparison was skipped because the same configured merge command already has a completed green receipt on merge-base `5d509bb677681e372fb0583872ce9639e665fedc`: run `0fb04de7-eef9-4c25-bf2b-326b27bf7f76`, setup 0, verify 0. Read that receipt's log with `akrogon log` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/heading-floor-scale/implementation/check-verify-1793714952694-4023461.log`. It explicitly reports `[PASS] fixture fail-fallback-never-runs (expected failure on forced-fallback:scenario:tail/reveal)`. The head and base logs contain the same actual fixture name, and the base passed. B agrees with the failing known-red judgment: a green base does not clear a red head. No base-red issue was filed because there is no completed matching red base run.

### Merge handoff

The second `bun run framework:verify` red and failing known-red judgment block merge. No test expectation was changed, no mechanical repair was made, and no push or `merged --check` was attempted.

Handed to A: resolve M3 through the narrow existing command `akrogon run-check --name ffr-merge-parity-repro -- bun run test:variant-parity`, then provide current-head passing proof. B cannot correct a test expectation at merge. Any proof-command correction must follow the plan.synthesis equivalence rule. M1 and M2 passed on retry and do not require a speculative repair.

Rejected and handed-off base: `5d509bb677681e372fb0583872ce9639e665fedc`.
Rejected and B-reviewed rebased head: `26fb14cef26a462cec9a349d1b0158baaac1545c`.
Rejected runs: `057ecca6-5370-4968-84c9-681477a7244b` and `1ab2d44c-3ba3-4af5-9c26-47ec516427aa`. Worktree remains clean at that head.

## 2026-11-03 check.review after check.fix round 2

Verdict: **ready** for another merge attempt. No repair-introduced Fixes, Nits or operator actions.

Prior B-reviewed rebased head, rejected head and current reviewed head are all `26fb14cef26a462cec9a349d1b0158baaac1545c`. Rejected and handed-off base remains `5d509bb677681e372fb0583872ce9639e665fedc`. Confirmed a clean worktree, empty repair diff and no added commit. A made no product, test, fixture, helper, runner, configuration or documentation change, and did not refresh the branch. No new `Test-Change` trailer is needed. The initial trailer assessment still applies. No documented behavior changed.

Confirmed report round 2 records the rejected `bun run framework:verify` runs, their base/head and failure evidence through the kept logs in this review. It records the exact narrow reproduction command `akrogon run-check --name ffr-merge-parity-repro -- bun run test:variant-parity`, its unchanged head/base and green result. There was no product repair or proof-command correction requiring a new red-before/green-after claim.

M3 is **inconsistent**: the fixture failed in the full merge run but passed under the narrow runner on the same tree. Read both logs with `akrogon log`, including the named `fail-fallback-never-runs` fixture and its expected forced-fallback refusal. This resolves the narrow reproduction handoff without asserting a product fix. A's timing explanation remains an inference. M1 and M2 already passed on the merge retry, and F1 remains withdrawn.

Current evidence, read back with `akrogon log`:

- `check ffr-merge-parity-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-merge-parity-repro-1793715845534-546064.log` — `bun run test:variant-parity` ran the existing self-test, including its expected negative fixtures, and passed. Compared with rejected `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-verify-1793715600123-287785.log` recorded above.
- `check ffr-merge-replays: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-ffr-merge-replays-1793715908581-628032.log` — all 108 tests in the planned four-file replay command passed on the rebased head, including all seven final-reply cases.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-cheap-1793715928789-668070.log` — completed leaf verify receipt `88d82874-b85a-461d-a10d-f8dd1ab1b90d` records current head, setup 0 and cheap 0.

`check b-recheck2-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-recheck2-state-1793715967703-700856.log` confirms the empty repair diff and these receipt identities.

The narrow green rerun and leaf receipt do not replace a green full merge receipt. The next merge attempt must run its required verification. No unchanged check was rerun during this re-check, and no reusable Nit is retained.

## 2026-11-03 merge attempt 7cb01a14-abe6-4ca3-8d2b-f60becd03968

Applied rebase target: `69e39b0ba39783862aeb380f2630046f177d0f6e`.
Prior reviewed base/head: `5d509bb677681e372fb0583872ce9639e665fedc` / `26fb14cef26a462cec9a349d1b0158baaac1545c`.
Rejected applied top: `fc485f719e3d23a4b9c8bbb900f57c523ecaa361`.

The command applied the rebase with a clean worktree. B's `git range-diff 5d509bb677681e372fb0583872ce9639e665fedc..26fb14cef26a462cec9a349d1b0158baaac1545c 69e39b0ba39783862aeb380f2630046f177d0f6e..fc485f719e3d23a4b9c8bbb900f57c523ecaa361` showed all three leaf commits unchanged (`=`). Main had extracted `recoverForkedReceipt` from `recheck-completion.ts` into the shared hook-state module and removed the script's then-unused `parseTranscriptLine` import. This leaf's newly added `terminalReplyText` still calls that parser, producing an integration compile error.

### Mechanical integration repair

Rejected merge run `59f296ca-a2ce-4f88-b7bd-78007e8c7097` ran `bun run framework:verify` on the applied top, setup 0, verify 2. Read the kept log with `akrogon log`:

`check verify: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-verify-1793718023465-1938182.log`

Failure: `.claude/hooks/scripts/recheck-completion.ts(442,45): error TS2304: Cannot find name 'parseTranscriptLine'.` The full run stopped in its cheap stage, so later verification stages were not proven.

Restored only `parseTranscriptLine` in the existing hook-state import. The parser remains exported by `hook-state.ts` and defined in `hook-state-tracking.ts`. Commit `b03aa9495069ea479aff31a1c8a087e17156f101` contains one inserted import line. No test, expectation, fixture, locked decision or proof command changed, so no `Test-Change` trailer is required.

Before/after and planned proof evidence, read back with `akrogon log`:

- `check b-merge2-typecheck-before: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-merge2-typecheck-before-1793718085161-1953613.log` — `bun run hooks:typecheck` reproduces the same missing-name error on the rejected top.
- `check b-merge2-typecheck-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-merge2-typecheck-after-1793718095121-1953773.log` — the same command passes after restoring the import.
- `check b-merge2-replays: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-b-merge2-replays-1793718133577-1953837.log` — the exact planned four-file replay command passes all 108 tests after the import change.

The source was unchanged between these passing proofs and commit `b03aa9495069ea479aff31a1c8a087e17156f101`. B started `akrogon verify --attempt 7cb01a14-abe6-4ca3-8d2b-f60becd03968` on that committed repair, run `a275a9ae-d642-4369-a041-8d0b48789e0b`.

### Full verification after repair

`akrogon verify --attempt 7cb01a14-abe6-4ca3-8d2b-f60becd03968` completed green on `b03aa9495069ea479aff31a1c8a087e17156f101`, setup 0 and configured `bun run framework:verify` exit 0. Read the kept log with `akrogon log`:

`check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/forked-final-reply/implementation/check-verify-1793718411715-1959523.log`

Receipt `a275a9ae-d642-4369-a041-8d0b48789e0b` is a completed merge-scope receipt for the repaired head. The full run passed hooks typechecking, the final-reply completion scenario, fixture-capture and variant-parity. No advisory check is configured. Worktree remains clean. Read both completion-owner briefs under `stale-dispatch-close` before final merge gates.
