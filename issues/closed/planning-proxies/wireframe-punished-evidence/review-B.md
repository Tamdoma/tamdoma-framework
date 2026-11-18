# Review B

Base: `84fd038548b945a3491554f1ed97479836eb27d2`
Reviewed head: `0cabb176b4f1be4c31fdef49917e6fb2915138b5`
Phase: initial `check.review`
Verdict: **fix**

## Fixes

### F1 — Preserve non-blank reasons for existing omission waivers

Location: `.claude/skills/_shared/libraries/wireframe/wireframe.ts:205`.

Changing `omission_waivers[].reason` from `text` to `str` removes the existing non-blank validation for every waiver tier. The replacement gate check covers only a waiver backing a `punished` lock drop. The `client_fact` not-offered path at `verify-section-traceability.ts:230-231` checks only tier, key and ref. The card-topic omission path at lines 173-175 also never checks the reason.

Real source: the finalize session writes these sidecar records in `finalize/pool-stems.md` Step 2, and the recorded Buffalo finalize output already contains the `client_fact` waiver for `Termite control service`. That exact record flows through `readSidecar` into assembly and the gate, then `finalize/wireframe-merge.md` promotes it into the notes as a validated omission. A blank model-written reason now passes that whole validation path, leaving an unexplained omission in the delivered record.

Contract: `kit/contracts.md:153-157` requires a specific rationale for every omission waiver. Design W1 and the standing-design interpretation preserve blank-value checks. Plan D4 also keeps not-offered handling unchanged. Relaxing the shared schema without retaining that protection breaks these contracts outside the requested punished-drop change.

Proof: copied the committed Buffalo evidence, wireframes and matching business inputs into scratch. The unmodified gate passed. Changed only the recorded `client_fact` waiver's reason to one space. The base reader rejected it with `omission_waivers[0].reason: must be a non-blank string`; the reviewed head's real assembly CLI exited 0 and its real gate CLI returned `PASS` with no findings. The probe used no paid call and deleted its fixture copy.

`check review-B-blank-waiver-before-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-review-B-blank-waiver-before-after-1794955908040-1547614.log`

Read back with `akrogon log`. The probe's exit 0 means it completed and observed the regression, not that the malformed record was correctly refused.

Repair: retain the existing non-blank waiver-reason validation. Restoring `reason: text` is sufficient for this regression; the new lock-drop blank-reason test asserts refusal, not a particular gate code. Add a boundary regression for the existing waiver path and show it fail before the repair and pass after. No locked decision or expectation correction is needed.

## Verification and criteria

- Read the brief, design, plan, implementation report, full diff, affected source, contracts, finalize instructions, reference index and spine fixture documentation. No `AREA.md` or lesson retirement is in the diff. Documented behavior changes are covered by the edited wireframe contracts and finalize pages; F1 is the exception above.
- Read back the intended-red planning log: all three new tests failed on the old implementation. Read back `check-wf-p-all-1794955603962-1433876.log`: all three passed. Command arguments match the planned `bun test --isolate --test-name-pattern "wf-p" ./.claude/hooks/tests/ia-spine.test.ts`; the run-check label differs only.
- Read back `check-ia-spine-replay-1794955627556-1436135.log`: the planned unfiltered `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` completed with 130 pass, 0 fail. No planned test, case or runner configuration was removed, skipped or disabled. Both green runs follow the latest changes to their tests, helpers and product inputs.
- Read back the implementation's cheap-check log and verify receipt `54a5491b-ad6d-47ff-b404-d900b763fd68`: configured cheap checks ran for the reviewed head and the receipt status is 0. No whole-suite rerun was needed for this read-only review.
- Criterion 1: the assembly no longer reads `punished` to decide an own-read lock drop or ban. The new boundary tests cover retained locks/topics, explicit records, unhosted locks and invalid picks.
- Criterion 2: the tests cover share-independent acceptance and missing references. The lock key is a real route-facts lock and the waiver read must equal the page read. An additional probe removing a counts row still named a real route lock, so that probe is not a finding against the locked criterion.
- Criterion 3: the emitted mechanical records carry reason and counts. No recorded finalize run exercises an actual new punished choice. The report explicitly leaves that model choice unproven, as the brief permits. The recorded replays passed with no changed assembly results and no re-record grant was needed. Changed model-facing finalize instructions are identified by the report's U4 file list.
- Readiness has `grants: []`. This review launched only local scratch proofs, with no covered operation, paid activity, external fixtures or operator actions. Temporary scripts and fixture copies were removed. Product worktree stayed clean at the reviewed head.

## Test-Change trailers

Only `f2e917ee9ef406ebad5fbec3dc3fe39909eb4951` changes a file matched by `src/test-files.ts`:

> Test-Change: .claude/hooks/tests/ia-spine.test.ts — brief criteria 1-3: [wf-p1] punish-shaped counts drop no lock and ban no topic, unhosted unwaivered lock still halts; [wf-p2] punished_bans and lock waivers write the entries with counts; [wf-p3] gate accepts entries naming a real read, topic and reason whatever the share, refuses a missing one. All red at planning.

The cited criteria support the added tests. Existing assertions, fixture recordings and recorded expectations are unchanged. The report's description of runtime sidecar edits does not represent a fixture-file rewrite. No later product commit changes tests, and the reported green runs include all added cases.

## Nits and operator actions

None.

## check.repair — 2026-11-17

Prior reviewed head: `0cabb176b4f1be4c31fdef49917e6fb2915138b5`.
Repaired head: `9c2722257dbb6115af4a82e964ddb632bcc35b94`.
Base remains `84fd038548b945a3491554f1ed97479836eb27d2`; no branch refresh or conflict resolution occurred.

F1 and review-A Fix 1 describe the same defect. Both are repaired by restoring the existing `text` validator on the shared waiver `reason` field. All waiver tiers and every `readSidecar` consumer regain the same boundary invariant. Caller search covered `readWireframes`, assembly, traceability and prep through `readSidecars`; no separate per-caller check is needed. Punished-ban and page-brief rationale handling stays as implemented.

Commits:

- `383c11f57761a9442c762b76423c9c49ab96c07f`: one reproduction test, `[wf-p4]`, at the real assembly and gate boundaries. It starts with a valid hand set, blanks the existing not-offered lock waiver's reason, requires both CLIs to refuse it, and checks assembly wrote nothing. Its `Test-Change` trailer cites the finalize-session waiver source and both reviews.
- `9c2722257dbb6115af4a82e964ddb632bcc35b94`: restores `reason: text`. Product diff is one line. No existing test expectation or recording changed.

Fail-before/pass-after evidence, each read back with `akrogon log`:

```text
check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-repair-B-F1-red-1794956037948-1781999.log
check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-repair-B-F1-green-1794956049464-1816868.log
```

Both commands: `bun test --isolate --test-name-pattern 'wf-p4' ./.claude/hooks/tests/ia-spine.test.ts`. Before the fix, assembly exited 0 where refusal was required. After the fix, the unchanged test passed, including the gate refusal and unchanged-output assertion. The red was the intended reproduction of this leaf's defect, not a base red.

Affected planned proofs rerun on the committed repaired head:

```text
check repair-B-wf-p: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-repair-B-wf-p-1794956059255-1841498.log
check repair-B-ia-spine-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-repair-B-ia-spine-replay-1794956091905-1841487.log
```

Read both logs back. The planned `bun test --isolate --test-name-pattern 'wf-p' ./.claude/hooks/tests/ia-spine.test.ts` passed all four tests, including A's existing `[wf-p1]`–`[wf-p3]`. The planned unfiltered `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` passed 131 tests with zero failures, including every recorded replay. These pre-existing proofs accept the repair independently of B's added reproduction. No proof-command correction, new paid call or new recording was needed. The model-choice limitation from the initial review remains unchanged.

The existing project setup command completed before the proofs. Scratch fixtures were removed by the test harness. No temporary helper files were added. The product worktree is clean and `git diff --check` passes.

Handed to A: none. Operator actions: none. A's N1 has no divergent writer today and N2 requests an optional output assertion; neither needs repair or establishes a reusable Nit B still holds. No lesson was added.

Disposition: all Fixes resolved; proceed to `merge`. The first move was refused with `No green leaf verify receipt for 9c2722257dbb6115af4a82e964ddb632bcc35b94 under the current config; run akrogon verify on this commit`. Contrary to the installed skill's automatic-verify wording, the installed phase command requires an existing receipt. B therefore runs `akrogon verify` explicitly on the committed repaired head before retrying the move. B ran no `merge_checks` in this pass.

Configured verification completed: `akrogon verify` run `dd7f43f7-6547-4120-a8de-2fd738e57471` reported `verify leaf 9c2722257dbb6115af4a82e964ddb632bcc35b94: green`. Kept output, read back with `akrogon log`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-cheap-1794956181472-2139962.log`.

## merge — 2026-11-18

Attempt: `3f8396cd-4f0a-4f04-9ba5-be7fabbe6f8d`.
Rebase target: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Reviewed repair head: `9c2722257dbb6115af4a82e964ddb632bcc35b94`.
Applied/tested top: `ecebee3d873be59c1542ba46a43f401183b338dc`.

The worktree is clean at the command-applied top. Computed `git range-diff 84fd038548b945a3491554f1ed97479836eb27d2..9c2722257dbb6115af4a82e964ddb632bcc35b94 f6d78babaae90643224328b13a5a95ee9bab769d..ecebee3d873be59c1542ba46a43f401183b338dc`: all seven leaf commits are equivalent, including both F1 repair commits. No manual rebase, conflict resolution or new commit was needed.

The command's original merge verify, run `ccc74838-c563-46d4-9c5e-90acb9d172e1`, ran `bun run framework:verify` on that top and exited 1. Kept log read with `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-verify-1794957618767-614041.log`

Only failing test: `check-site-design render coverage > the committed packages pass the save check silently`, `.claude/skills/_shared/scripts/check-site-design.test.ts:132`. Its CLI status assertion received 1 instead of 0, and Bun recorded `this test timed out after 5000ms`; the homepage suite completed with 237 pass and 1 fail. The aggregate ended by its own verdict, not by a killed runner. Other printed refusal diagnostics belong to passing negative tests.

Cause judgment: no plausible cause in the leaf's diff. The failing test stages homepage package fixtures and runs `check-site-design.ts`, through the satellite package renderer. This leaf touches wireframe assembly, its reader and gate, finalize docs and the IA spine, not that test, CLI, package fixtures, renderer or runner config. Following the no-cause retry rule, B launched exactly one unchanged-head retry with `akrogon verify --attempt 3f8396cd-4f0a-4f04-9ba5-be7fabbe6f8d`, run `dde7df52-d8e5-4f89-8698-c756537e2680`. The completed retry was red; disposition follows.


The unchanged-head retry ran the same command and arguments, `bun run framework:verify`, on `ecebee3d873be59c1542ba46a43f401183b338dc` and completed by the runner's own verdict with exit 1. Kept log read back with `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-verify-1794958315036-1344899.log`

The original homepage test passed on retry in 641.68 ms, so that individual failure was inconsistent. The aggregate did not pass: its only new failure was `c2: a submit still working after the deadline without a POST is a submit_timeout finding`, `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:332`, under configured `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`:

```text
Expected: "submit_timeout"
Received: "no_post"
(fail) c2: a submit still working after the deadline without a POST is a submit_timeout finding [7598.13ms]
```

This test stages a polling form and invokes `verify-form-delivery.ts`. Neither that test, its verifier, browser adapter nor runner config is in the leaf diff. No product cause in this leaf has been established, and B changed no code or expectation at merge.

Known-red command: `akrogon verify --attempt 3f8396cd-4f0a-4f04-9ba5-be7fabbe6f8d --known-red`. It exited 1 with `verify known-red ecebee3d873be59c1542ba46a43f401183b338dc: fail`. No new base run launched because the merge-base already has a whole-green matching receipt: `b3321bfe-937f-40bf-99d1-f60284063034`, SHA `f6d78babaae90643224328b13a5a95ee9bab769d`, command `bun run framework:verify`, exit 0. Its kept log was read with `akrogon log` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-verify-1794955934145-1182898.log`: both named tests passed there, and cheap/core stages ended at exit 0.

Judgment: known-red coverage does not apply. The completed base receipt is green and cannot cover either red head run. No base-red intake is filed. The leaf's wireframe tests passed in the merge runs, but they cannot replace a green configured merge check.

Disposition: hand off to A through `check.fix`, under this same attempt. The narrow failing units to reproduce through run-check are below; these commands have not been run by B and are not evidence of a result:

```sh
akrogon run-check --name merge-red-form-delivery -- bun test --isolate --timeout=120000 --test-name-pattern 'c2: a submit still working after the deadline without a POST is a submit_timeout finding' ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts
akrogon run-check --name merge-red-homepage -- bun test --isolate --test-name-pattern 'the committed packages pass the save check silently' ./.claude/skills/_shared/scripts/check-site-design.test.ts
```

A must preserve the configured timeout semantics and judge any needed proof-command correction under plan.synthesis's equivalence rule. Do not use the whole merge suite as the run-check reproducer. Rejected head and rebase target are recorded above. No merge/push/check gate was attempted after the red disposition. The worktree remains clean at the tested top; no live action, paid call, re-recording or broadcast occurred.

## check.review re-check — 2026-11-18

Verdict: **ready**.
Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Prior rejected top and reviewed head: `ecebee3d873be59c1542ba46a43f401183b338dc`.

A's check.fix pass changed no code and refreshed no branch. `git diff ecebee3d873be59c1542ba46a43f401183b338dc..HEAD` is empty and the worktree is clean. Independently computed `git range-diff f6d78babaae90643224328b13a5a95ee9bab769d..ecebee3d873be59c1542ba46a43f401183b338dc f6d78babaae90643224328b13a5a95ee9bab769d..HEAD`: all seven commits are identical. There is no new repair commit, test change, expectation correction or Test-Change trailer to judge in this re-check. No documented behavior changed and no AREA.md changed.

Read the updated implementation report and both retained narrow-reproducer logs with `akrogon log`:

```text
check merge-red-form-delivery: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-merge-red-form-delivery-1794958501666-1741490.log
check merge-red-homepage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/planning-proxies/wireframe-punished-evidence/implementation/check-merge-red-homepage-1794958505196-1766976.log
```

The report records the rejected aggregate command, its two failures, rejected base/head and the green reruns on the unchanged head. Its reference to the recorded reproducers names the two commands and full arguments already recorded in the preceding merge entry. The form-delivery log runs the named case to completion in 16.88 seconds with two assertions and exit 0; the homepage log runs the named case to completion in 1.53 seconds with four assertions and exit 0. Timings records independently confirm both exits. These are completed isolated passes of the failed units, so the failures are inconsistent. Full-suite load is a possible explanation, not an established root cause. No product repair or proof-command correction was claimed or made, so neither a new fail-before run nor an equivalence mutation is required.

Fresh configured leaf verification is green on this exact head: receipt `ba790be8-abcb-45c4-ac63-b3775d556a77`, setup 0, `bun run framework:verify:cheap` exit 0, completed 2026-11-17T23:35:42.116Z. Read back `implementation/check-cheap-1794958542099-1774362.log` with `akrogon log`. No planned test, case, helper, fixture, config or lockfile changed since the earlier green wireframe proofs. No additional rerun was needed for this evidence-only review.

Earlier F1 remains resolved: the shared waiver shape still uses `reason: text`, and its existing regression is unchanged. No new defect was introduced. No reusable Nit or operator action remains, and no paid or live operation ran in this review.

The earlier full merge receipts remain red and are not replaced by these narrow passes or by the cheap receipt. Return to merge for its required full verification. No known-red exemption or completed merge is claimed.
