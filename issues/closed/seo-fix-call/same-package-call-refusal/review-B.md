# Review B

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Reviewed head: `210caaa02e37edf43d58a3b0362fbabcc4e46f94`.
Initial blind review. Debate was off, so no positions or rebuttal artifacts were expected. No peer review was read. No code changed or commits made.

## Fix

**F1 — Remove the new runbook prose-regex assertions from mechanical tests.**

Location: `.claude/hooks/tests/manual-phase-close.test.ts:587–590`, the new C6 same-package runbook case. Its assertions require particular English fragments and the stem `refus`, rather than checking executable behavior. Source: the real `hooks:selftest` command includes this file, and `framework:verify:core` runs that command. The implementation log records this case executing. Consequence today: this build gate delegates criterion 4's meaning to regexes that neither establish “not a call” nor “after the caller completes”. It also rejects equivalent language without its chosen fragments. This violates the check-issue rule to “reject akrogon tests of prose/output wording except commands, numbers or fixed references that run literally as written”, and the operator's Function over form instruction that quality judgment belongs to a thinking agent.

Remove this newly added wording test and record criterion 4's semantic review as agent evidence. Preserve the executable call-reference and state-transition tests. The literal `website/technical-seo-fix` and `dev-index-urls` references in C8 are fixed references and are not this finding. The existing, unchanged C6 Drive Rule prose test is outside this finding's scope. The design and proof map explicitly prescribe the new runbook text case, so this needs A's handling under the locked-design/test-expectation exception, rather than an unrecorded B repair that silently changes the planned proof.

Trace: `check review-b-inspect: 0 implementation/check-review-b-inspect-1792588456560-2016651.log` contains the exact added assertions. `check review-b-contracts: 0 implementation/check-review-b-contracts-1792588464455-2029900.log` contains the configured build path. `check manual-close: 0 implementation/check-manual-close-1792588306128-1830546.log` records the case running. Logs were read back with `akrogon log` using their absolute leaf paths.

## Product and contract review

- **D1:** Criterion 1 holds. All three frontmatter lists place `url-indexing` directly after `seo-audit-call`, remove the same-package fix call, retain the decline handoff, delete the fix return gate, and re-point the audit handoff while preserving unique failure codes. Phase tables and ecommerce numbering agree.
- **D2:** Criterion 2 holds. The check compares resolved caller and target package identities, and `parseAllSelectablePhases` composes offered extensions before checking each offering blueprint. The shipped cross-package Journey Strategy extension remains accepted. No hook-state code, standalone fix blueprint, deployment behavior or `.spec/` file changed.
- **D3:** Criterion 3 holds in the existing state-boundary cases: audit-return approval, abort skip and offer decline all land at `url-indexing` with a null checkpoint gate. The changed expectations follow the brief's removal of `seo-fix-call`.
- **D4:** Criterion 4's actual prose is correct on this head. The Scope paragraph explicitly says same-package targets are not calls, run separately after caller completion, and are refused by the reference check. Each builder's URL Indexing checkpoint makes the fix walk conditional on the audit having run and names resubmission through `dev-index-urls` Direct Mode after fixes are live. The overview diagram now shows the separate fix walk. F1 concerns the proof method, not these instructions.

Opened the changed-behavior runbook, blueprint checkpoint/contract sections, framework overview, reference index, hooks/workflow area pointers, phase composition implementation and configured runner. No AREA.md changed, and no lesson was removed. No additional Nits or operator actions.

## Verification evidence

The report's planned commands match the plan. Tests and their helpers have no later changes after the recorded green runs. Reused the existing evidence rather than repeating the checks without a specific execution concern. All cited implementation logs were read with `akrogon log`.

- `check call-refs: 1 implementation/check-call-refs-1792588169398-1706547.log`: deliberate break rejects precisely the three shipped same-package fix calls before product removal.
- `check manual-close: 1 implementation/check-manual-close-1792588183324-1724078.log`: pre-product transition cases land on the removed phase and fail their new expectations.
- `check cadence: 1 implementation/check-cadence-1792588190357-1738376.log`: pre-product checkpoint set still contains the removed phase.
- `check call-refs: 0 implementation/check-call-refs-1792588303728-1829514.log`: 13 pass, including synthetic blueprint and extension refusals, cross-package acceptance and shipped-tree acceptance.
- `check manual-close: 0 implementation/check-manual-close-1792588306128-1830546.log`: 16 pass, including the three transition cases. F1 remains despite this green result.
- `check cadence: 0 implementation/check-cadence-1792588309535-1830966.log`: 8 pass.
- `check contracts-verify: 0 implementation/check-contracts-verify-1792588310026-1831037.log`: contracts pass, unrelated malformed-output warnings only.
- `verify cheap: 0 implementation/check-cheap-1792588407246-1845046.log`: configured checks green on the reviewed head, as recorded by the implementation receipt.
- `check review-b-composition: 0 implementation/check-review-b-composition-1792588472734-2044551.log`: composition and documentation inspection, plus `git diff --check` clean.

No planned test was filtered, skipped or disabled. No proof-command correction was recorded. No live service, paid operation or fixture grant was needed.

## Test-Change trailers

The target-to-head range contains these three trailers in `85cce1450dafc61119218ff7c94f93c26aa0cdc2`. All three files match `src/test-files.ts`'s path rule.

```text
Test-Change: .claude/hooks/tests/blueprint-call-refs.test.ts check reads parseAllSelectablePhases, adds same_package reason and two synthetic cases citing done-criterion 2; changed existing expectations only for the parse path, no behavior expectation removed
Test-Change: .claude/hooks/tests/manual-phase-close.test.ts C5/C6 expect url-indexing and no gate citing done-criterion 3 and seo-fix-call removal; adds same-package runbook case and C8 checkpoint-presentation cases citing done-criterion 4; no existing expectation kept for the removed phase
Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts drops seo-fix-call from the three builders' expected checkpoint lists citing done-criterion 1
```

The package-check additions are supported by criterion 2. C5/C6 expectation changes are supported by criterion 3, and cadence deletions by criterion 1. These preserve the relevant regression checks for the shorter walk. The new criterion-4 wording assertions have the F1 exception above. The product commit changes no test file.

## 2026-10-21 check.repair

Read both initial reviews for `210caaa02e37edf43d58a3b0362fbabcc4e46f94`. A reports no Fixes. B's F1 is the only Fix and requires correction of a test expectation explicitly prescribed by the design and criterion-4 proof map. The check.repair exception reserves that correction for A.

No B-repairable Fixes, operator actions or missing proof machinery. No code, tests, plan or design changed, and no commits were made. The head is unchanged and the worktree is clean: `check repair-b-head: 0 implementation/check-repair-b-head-1792588576970-2156792.log`, read back with `akrogon log`. Existing green evidence remains applicable. No proof rerun or new verify run was needed for this unchanged-head handoff to check.fix.

## Handed to A

- **F1:** Remove the new C6 same-package runbook wording assertions and record criterion 4's semantic review while retaining executable behavior tests and fixed-reference checks. Exception: correction of a test expectation and reconciliation with the design's prescribed text proof. Preserve the brief's observable requirements, record the proof adjustment, and rerun the affected suite and configured checks after the test edit.

## 2026-10-21 check.review after check.fix

Verdict: **ready**. F1 resolved. No remaining Fixes, B Nits or operator actions.

Prior reviewed head: `210caaa02e37edf43d58a3b0362fbabcc4e46f94`.
Repair head: `5912bc7ed614875de68167bcc6b5b2d32aa90f04`.
Prior and handed-off base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.

Computed `git range-diff` between those base/head pairs. Both previously reviewed commits are unchanged. The only added commit is `5912bc7ed`, deleting the six-line C6 same-package wording test exactly as F1 requested. No product or documented behavior changed in this repair, no AREA.md changed, and the worktree and diff whitespace checks are clean.

The deletion cites F1 and the check-issue prose-test rule. It removes no executable behavior assertion or fixed-reference check. The original Drive Rule test, three transition scenarios and three C8 checks remain. The repair's final trailer is valid for the changed test path:

```text
Test-Change: .claude/hooks/tests/manual-phase-close.test.ts review F1: removes added wording-regex assertions citing the check-issue rule rejecting prose/output-wording tests; no executable expectation changed
```

A recorded the semantic review in `implementation/report.md` and updated the plan's criterion-4 observation. Re-read the unchanged runbook Scope paragraph and confirmed the same-package prohibition, separate walk after caller completion, and check refusal. The runner command remains `bun test ./.claude/hooks/tests/manual-phase-close.test.ts`. This is the specifically requested test-expectation correction, not substitution of a narrower runner command: all 15 retained cases run unchanged. The prior deliberate-break evidence for executable behavior and fixed-reference cases remains applicable because neither those cases nor their product inputs changed. The removed prose assertion is replaced by explicit agent judgment as required by F1 and the operator's Function over form instruction.

Evidence read back with `akrogon log`:

- `check recheck-b-repair: 0 implementation/check-recheck-b-repair-1792588733650-2286596.log`: head, clean status, range-diff, repair diff, trailer, unchanged runbook and whitespace check.
- `check manual-close: 0 implementation/check-manual-close-1792588647130-2181888.log`: current test file after deletion, 15 pass and 0 fail, including C5, both C6 transitions and C8 for all builders. No later edit to that test or its helpers appears in the repair.
- `verify cheap: 0 implementation/check-cheap-1792588692890-2184071.log`: configured checks green on repair head, with receipt recorded in the report for `5912bc7ed614875de68167bcc6b5b2d32aa90f04`.

No additional rerun was warranted after inspecting the matching current evidence. No reusable B Nit remains to record as a lesson. Requesting merge.

## 2026-10-21 merge attempt 6cc39f3d-7e08-43dc-a445-01884aae4455

Command-applied top and tested head: `5912bc7ed614875de68167bcc6b5b2d32aa90f04`. Rebase target: `70541b90a287e78ab4197943eab49f2ab910e5d6`. No fetch, rebase or code repair performed by B. Worktree clean.

Initial automated merge verification run `6aeaf271-6691-43d4-95c3-c1a00d83e4e9` failed. Exact configured command: `bun run framework:verify`, launched through `akrogon verify --attempt 6cc39f3d-7e08-43dc-a445-01884aae4455`. Receipt records exit 1 and `implementation/check-verify-1792589081946-2328902.log`, read through `akrogon log`.

Actual failing units:

- `hooks:selftest`: `recorded skill source replays in a fresh shallow checkout without the source commit` timed out after 30000ms in `.claude/hooks/tests/check-shape-inline-trace.test.ts:238`. The local shallow clone was still updating checkout files, and `clone.exitCode` was null.
- `test:meta-content-coverage`: an unnamed beforeEach/afterEach hook timed out after 7224.42ms. Its suite finished 69 pass, 1 fail.

The leaf changes no source-replay, clone, browser setup, meta-content, runner, dependency or timeout implementation. Its three changed test files are unrelated to the named failure and hook. Judged no plausible cause in the leaf diff. Other `[FAIL]` lines belong to passing negative-fixture cases and do not establish failed commands.

Trace: `check merge-b-red-trace: 0 implementation/check-merge-b-red-trace-1792589121218-2721154.log` retains the original receipt and changed-file list. `check merge-b-timeout-trace: 0 implementation/check-merge-b-timeout-trace-1792589145819-2730132.log` retains the relevant failing output. Started the allowed unchanged-head retry with the same `akrogon verify --attempt` command, run `9a1e63d4-8e62-4be5-b1b8-83aaa0562403`.

The unchanged-head retry is also red: `verify verify: 1 implementation/check-verify-1792589467575-2727693.log`. Exact command remains `bun run framework:verify`. The first run's named shallow-checkout test and meta-content suite no longer fail. Instead, `hooks:selftest` fails two setup hooks: `phase-capture captureStage > (unnamed)` in `phase-capture.test.ts` after 36937.23ms, and `(unnamed)` in `satellite-live-replay-cases.test.ts` after 34449.82ms. The hook suite reports 4493 pass, 2 fail. The leaf touches neither test nor their implementation. The retry log was read through `akrogon log`, with focused output retained by `check merge-b-retry-failures: 0 implementation/check-merge-b-retry-failures-1792589475190-3098936.log`.

Started `akrogon verify --attempt 6cc39f3d-7e08-43dc-a445-01884aae4455 --known-red`, run `a3cf8966-81b8-472f-91dc-701b6cbf9178`, to compare the latest red head against a fresh base run before deciding the merge ending.

### Merge ending: return to check.fix

The known-red command exited 1 and printed `verify known-red 5912bc7ed614875de68167bcc6b5b2d32aa90f04: fail`.

Receipt identities differ from the command-wrapper run IDs above: the completed unchanged-head retry receipt is `d722cfc1-eb22-4a15-8c06-d3396eeb0ca5`. The fresh base receipt is `43dbee30-7ee4-4fa4-8fae-e5f0af294249`, comparing that head receipt at base `70541b90a287e78ab4197943eab49f2ab910e5d6`.

Base exact command: `bun run framework:verify`, exit 1, `implementation/check-verify-1792589815561-3099075.log`, read using `akrogon log`. Its hook suite fails the named shallow-checkout test at the same clone assertion as the original automated run, with timeout after 30016.23ms and null clone exit code. Its meta-content suite has an unnamed setup-hook timeout after 20215.96ms. The phase-capture and satellite replay cases that failed on the latest head run pass on base.

Judgment: these runs show changing timeout failures outside this leaf's product changes, but do not establish matching named failures between the latest red head and base. Unnamed setup-hook failures also cannot establish matching named-test evidence. Neither the nonzero known-red result nor the causal-fit requirement permits proceeding to merge. The original shallow-checkout failure is confirmed on base, but that alone does not clear the latest head failures.

Evidence: `check merge-b-known-red-judgment: 0 implementation/check-merge-b-known-red-judgment-1792589832605-3494811.log` retains both receipt identities and base failing/passing output. Head remains `5912bc7ed614875de68167bcc6b5b2d32aa90f04`, clean, with no repair commits. No push or merge gate was attempted.

Handing the red configured verification to A under merge-issue Shared endings. Reproducing command and arguments: `akrogon verify --attempt 6cc39f3d-7e08-43dc-a445-01884aae4455`, configured command `bun run framework:verify`. Rejected target/base and head, both red head logs, base log, observed timeout outputs and the known-red result are recorded above. A should resolve the verification failure or record an authorized proof-command correction under the equivalence guard, then supply current green evidence before re-review. This is not a newly demonstrated same-package product defect.

## 2026-10-21 re-check after merge-timeout check.fix

Verdict: **ready**. F1 remains resolved. No new Fixes, B Nits or operator actions.

Rejected and handed-off head: `5912bc7ed614875de68167bcc6b5b2d32aa90f04`. Rejected and handed-off base: `70541b90a287e78ab4197943eab49f2ab910e5d6`. A made no code, test, runner or dependency changes. Computed range-diff between the old and handed-off ranges: all three commits identical. Worktree clean, repair diff empty, no new Test-Change trailers. No documented behavior changed.

The report now records the rejected configured command (`bun run framework:verify`), its failing timeout output, rejected base/head, and the same reproducing command rerun on the unchanged head with a green result. This is an unchanged-command retry, not a product repair or proof-command correction. A's green full-command evidence resolves the red-merge handoff for review. Host-load correlation is a plausible explanation, not proof of a root cause.

Evidence read through `akrogon log`:

- `check repro-verify: 1 implementation/check-repro-verify-1792590339147-3733812.log`: same full command remains red on an unnamed meta-content setup hook after 8955.55ms.
- `check repro-verify-3: 0 implementation/check-repro-verify-3-1792591131536-306934.log`: same full command green on `5912bc7ed`. All four rest stages finish, hooks:selftest reports 4493 pass and 0 fail, and meta-content reports 69 pass and 0 fail. No later source edit invalidates that evidence.
- `check recheck-b-after-timeouts: 0 implementation/check-recheck-b-after-timeouts-1792591172544-649958.log`: unchanged head, clean worktree and identical range-diff.
- `check recheck-b-repro-evidence: 0 implementation/check-recheck-b-repro-evidence-1792591185691-650334.log`: focused read-back of the red and green full-command logs.
- `check recheck-b-receipt: 0 implementation/check-recheck-b-receipt-1792591185874-650498.log`: confirms reused configured leaf receipt `73b7fe6f-917c-42e7-a74f-3203fb1603cf` is green for this exact SHA/tree and cheap command, whose log was read in the earlier review.

Disposition: **inconsistent** full verification on the unchanged head, with both red and green evidence retained. Isolated unit runs do not substitute for this full-command green run. The earlier known-red comparison remains failed and is not used as passing evidence. No test case was removed, filtered or disabled during this pass. The new merge attempt still requires its own current configured merge receipt and gates. No further review rerun is warranted for this unchanged head.
