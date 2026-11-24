# Slot B review

Verdict: **fix**

Base `79ddb36cf274e794dc52a7617dc735103143c688`. Reviewed head `c8f10a372bf6e98caacd66c785c79b4c9c72f51c`.

## Fixes

- **F1. The Design Request Walk's verification inputs point to the wrong phases under the runbook's fill rule.** The approved walk orders `variant-finalize`, `content-verify`, then `rendered-review` (`.claude/skills/admin-design-mini-blueprint/SKILL.md:152`). The runbook tells the orchestrator to construct verification handoffs from the just-completed phase (`.claude/workflow/orchestrator/mini-blueprint-plan.md:75`). That gives content verification the finalize handoff, which `readPrepHandoff` rejects with `MISSING_INPUT` (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:84`). The existing consumer test confirms that refusal in `implementation/check-hic-b-coverage-source-1795358684741-2051861.log`. The same instruction gives rendered review the content-verify handoff, which lacks the assignments data required by `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:43`. The existing mini-blueprint handoff writer points coverage to prep and review to finalize (`.claude/workflow/scripts/run-variant-count-proofs.ts:349` and `:365`). Give these two routes explicit source phases under Verify-Phase Handoffs so the walk satisfies criterion 4.
- **F2. The criterion 4 test passes when the required audit binding is absent.** It searches the entire section separately for the audit skill name and `inputs.phase_handoff_path` (`.claude/hooks/tests/handoff-inputs-checked.test.ts:58`). The existing `test-verify` rule supplies the key even if the audit rule loses it. I removed only the audit binding in a temporary copy of the current runbook and ran the current test, which passed (`implementation/check-hic-b-c4-gap-1795358670451-2038687.log`). The plan's original red run removed the audit heading too. Make the proof catch a missing binding within the audit rule and demonstrate that deletion fails.
- **F3. The admission contract still describes input checks as manifest-only.** An orchestrator or skill author following `.claude/workflow/orchestrator/handoff-schema.md:176` has no indication that an undeclared field can block dispatch. The committed `undeclared-input.json` case demonstrates that refusal with `review_focus`, and the Skill-lane rule uses the same validator. Update the admission contract to describe the scan over all supplied inputs, including values outside the receiving manifest. This is the admission behavior changed by criterion 1.

## Verification

- C1 and C2 used the planned validator command on the reviewed head, with six passes in `implementation/check-hic-c1-1795358380242-1729546.log`. The base comparison shows five expected refusal failures. The deliberate break shows the pass case catching both overbroad matching and objective scanning. The Buffalo copy differs from the source handoff only in `objective`. The existing pretool rule blocks dispatch when this validator returns invalid.
- C3 used the recorded branch/base replay. I sorted and compared both kept `REFUSED` lists. The only additions were the five intentionally refused proof fixtures. The existing 98 refused paths match. Logs are `implementation/check-hic-replay-branch-1795358421933-1776627.log` and `implementation/check-hic-replay-main-1795358439072-1803191.log`.
- The planned full docs command ran all three cases on the reviewed head, including the planned filtered C4 case, and passed in `implementation/check-hic-docs-1795358383123-1731557.log`. Its red-first counterpart detects both C5 violations. F2 records the narrower C4 counterexample.
- Leaf verify receipt `140e371d-fc2c-40f8-9773-7d9f71caeaf8` is green for the reviewed head. It covers configured `cheap`, including all 351 wiring tests, and is a leaf receipt. The runner and fixtures match the plan and no planned cases were skipped. No paid or live grants or launches were recorded.
- The diff contains no `AREA.md` changes or lesson removals. The reference index leads to the hooks, workflow and skills contracts reviewed here. `git diff --check` passed.

## Test-Change trailers

All eight trailers are on `e99812fff32af71124cf8c9a0fcdf886ae304447`. Each path matches the installed `src/test-files.ts` path rule. The existing test file only appends cases, and the other paths are new. The additions match the criterion sources listed below. F2 records a defect in what one new case proves.

| Path | Trailer and source judgment |
|---|---|
| `.claude/hooks/tests/validate-handoff-schema.test.ts` | Adds refusal and pass cases for C1 and C2. Existing expectations are unchanged. |
| `.claude/hooks/tests/handoff-inputs-checked.test.ts` | Adds docs checks for C4 and C5. Existing expectations are unchanged. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/buffalo-a4534fc4-unit-ids.json` | Adds the C1 #820 source fixture with the objective redacted. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/no-inputs-manifest.json` | Adds the manifest-less C1 validator fixture. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/pass-angle-bracket-objective.json` | Adds the C2 anchoring and objective fixture. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/undeclared-input.json` | Adds the undeclared-key C1 fixture. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/unit-ids-array-item.json` | Adds the array-item C1 fixture. |
| `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/writer-brief-section.json` | Adds the optional-string C1 fixture. |

## 2026-11-22 check.repair

- **B F1** — `e37da626661459b7d43fd6c02ac74676f5d5f178` fixes the source handoffs in Verify-Phase Handoffs. The old rule always took the “just-completed phase handoff.” The new rule names `variant-planner` for `content-verify` and `variant-finalize` for `rendered-review`. The existing writer uses these sources at `.claude/workflow/scripts/run-variant-count-proofs.ts:349` and `:365`. The existing coverage consumer's result when given finalize is recorded in `implementation/check-hic-b-coverage-source-1795358684741-2051861.log`. The planned docs suite passed on the repaired head in `implementation/check-hic-docs-1795358816572-2167072.log`.
- **B F3 / A F1** — `2970aef3b73d63eb00c368535291877f8abc92ec` fixes the admission contract. The old text said “checks inputs only against the receiving procedure's own manifest.” The new paragraph documents refusal anywhere under `inputs`, including undeclared fields and manifest-less skills. The six planned validator cases passed on this head in `implementation/check-hic-c1-1795358815860-2167074.log`.

Both commits are docs-only and `git diff --check` passed. The C3 validator and replay inputs are unchanged. The configured leaf verify belongs to the next merge-bound pass.

## Handed to A

- **B F2** — Existing test expectation correction for criterion 4. Use the planned Bun test in `.claude/hooks/tests/handoff-inputs-checked.test.ts` to check that `inputs.phase_handoff_path` belongs to the audit rule. Demonstrate a failing run when only that binding is deleted and a passing run with it restored. The original false positive is recorded in `implementation/check-hic-b-c4-gap-1795358670451-2038687.log`.

## 2026-11-22 check.review after repair

Verdict: **ready**. Base `79ddb36cf274e794dc52a7617dc735103143c688`. Prior reviewed head `c8f10a372bf6e98caacd66c785c79b4c9c72f51c`. Repaired head `9c2f0e28445ebe72c72771286145ae15a6612871`. The base did not change.

- **F1 resolved.** The repaired runbook assigns the planner handoff to `content-verify` and the finalizer handoff to `rendered-review`, matching the existing handoff writer and consumers.
- **F2 resolved.** The assertion now checks the audit rule's block. The kept run with only the audit binding removed failed at the missing-key assertion while retaining the audit header and optional upstream field (`implementation/check-hic-c4-fix-red-1795358872654-2197456.log`). The restored rule passed the same case (`implementation/check-hic-c4-fix-green-1795358878955-2200422.log`). The repair commit's `Test-Change:` trailer names `.claude/hooks/tests/handoff-inputs-checked.test.ts` and cites the demonstrated false positive and the deliberate break.
- **F3 resolved, including A's F1.** The admission docs now describe placeholder refusal throughout `inputs`, independently of manifest membership.

On the repaired head, the planned docs and validator commands passed all nine cases (`implementation/check-hic-docs-final-1795358891755-2205815.log` and `implementation/check-hic-c1-final-1795358893786-2207154.log`). C3's prior replay still applies because its validator and fixture inputs did not change. The configured leaf check passed on this head in receipt `c5ae3c43-859b-4e96-adc6-09a1ca21c8a5` (`implementation/check-cheap-1795358956638-2208459.log`). The three repair commits touch only two docs and the existing C4 assertion. `git diff --check` passed and the worktree is clean.

## 2026-11-22 check.repair after red merge

Run `1ecabbff-1929-4943-a019-0a4a135e51f5`. Top `a59535cb67a2dd8189b2660e31e9e967e110f32d`. The run receipt identifies base `01569d27e7c221be005f4dea80df7bfb3678646c`. The merge exit recorded neither a refusal nor a base verdict. This is the leaf's first red merge receipt.

- **Merge evidence.** `implementation/check-verify-1795364275541-2136888.log` shows `framework:verify:cheap` exiting 0, six leaf validator cases passing and all three leaf docs cases passing. The core stage failed across independent suites, including hook and test timeouts, a factory child timeout, timing-sensitive first-paint and local restart failures, and the Wrangler removal fixture. Total run time was 20m27s against the receipt's 9m16s reference time.
- **Base and diff.** The completed whole-suite receipt `e3149d41-fc63-4601-ad0a-55dad25aeb80` is green on the exact base. The range-diff maps all seven reviewed commits without patch changes. The leaf does not change the runner, root package inputs, factory code, paint code, or satellite audit code. The rebase did not change the validator or committed replay fixtures.
- **Isolated reruns on the rejected top.** The photo-carry file that logged an unnamed hook timeout passed all 28 cases (`check hic-merge-photo-carry: 0`, `implementation/check-hic-merge-photo-carry-1795364376147-130881.log`). The Wrangler removal fixture that failed its package preview assertion passed in isolation (`check hic-merge-wrangler-removed: 0`, `implementation/check-hic-merge-wrangler-removed-1795364414067-122231.log`).

The evidence supports intermittent failures in the full run. The leaf's checks passed within that run, and there is no evidence of a persistent main failure or a defect caused by this patch. Return the unchanged top to `merge` for the command-owned retry.

## 2026-11-22 check.repair after second red merge

Run `d9794cad-b393-475e-9180-f6fea4cafd89`. Rejected top `1343eca2c36898b8b410d5ca25e14f20792aee9f`. The receipt identifies base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`. The merge exit recorded neither a refusal nor a base verdict.

- **Leaf evidence.** `implementation/check-verify-1795368802855-2102259.log` shows `framework:verify:cheap` exiting 0 and all nine handoff tests passing. The seven leaf commits have identical patches to the previous attempt by range-diff. The change from the rejected base to current `origin/main` only narrows fixture copies in other hook tests. The failing replay, history-free, and effort-runner tests and the suite commands are identical across those bases.
- **Main evidence.** The separate completed checkout receipt `b82ae8c8-4c9f-46b9-856a-5342fa673e69` on current `origin/main` `a17c7e8269094bc4eb5b4bc65db38e470828f4ef` failed `bun run framework:verify`. Its recorded checkout log `/home/ivan/.akrogon/watch/framework/consults/repair-round-bound-1/check-verify-1795368681259-1255870.log` is outside the `akrogon log` resolver, so I read the kept file at the receipt's path. Both logs show the same 15s timeout for `capture starts live collection when a matching state has a missing recording`, the same 300s timeout for `a consumer repo with no framework objects > test:satellite-content exits 0`, and `CHAIN_TEST_FAILED` with child exit `null` at about 75s for `the fixture-network script replays with tools unable to start and reports the recorded set`. Both also show null child status in the effort-runner stub test.
- **Cover and disposition.** The failed land receipt contains unnamed hook failures and a script-level failure, which the main-red cover declines. The repeated failures are timeouts or nameless failures, and the rejected top was rebased since the prior attempt. There is no land base verdict identifying a repeated leaf-caused test. The independently red main checkout places the matching failures outside this leaf. Leave the branch unchanged and stop in `failed` pending resolution of the satellite replay and hook failures on main.

## 2026-11-22 check.review after recovery

Verdict: **ready**. Rejected base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`, head `1343eca2c36898b8b410d5ca25e14f20792aee9f`. Handed-off base `b9c7bef498deb85a31b466c386bd13a986a584ae`, head `52de55557c52f80f86f332edbeec4dc22ab62960`.

- **Repair diff.** I computed the range-diff between the two base/head pairs. All seven patches are identical and there are no added or changed leaf commits. F1–F3 remain resolved. The validator, committed fixture inputs and recording inputs for C3 are unchanged. The leaf diff passes `git diff --check`.
- **Prior main failure.** Whole-suite receipt `09db2533-4b98-472b-b7c2-705444ecf6cd` is green on landed revision `f71e77aeb8943943693c6b755a4e565698646337`. Its kept log shows the failing fixture-network replay, capture, history-free, and effort-runner cases passing under the normal runner. Main later advanced one commit that changes effort-guard test setup. The earlier isolated reruns are supplementary evidence from the first rebase. I added their exact arguments, revisions and the rejected run's output reference to the implementation report. The abandoned run has a clearance record and is excluded from passing evidence.
- **Current leaf.** Receipt `91655e56-21f8-4ed0-ad9d-4f405690af71` is green for configured `cheap` on the handed-off head. Its log `implementation/check-cheap-1795376913856-1217948.log` shows all six C1/C2 validator cases passing. The planned docs command passed all three C4/C5 cases on the same head (`check hic-review-docs: 0`, `implementation/check-hic-review-docs-1795377601859-2002047.log`).

## 2026-11-22 check.repair after chain deadline failure

Run `87098d36-e77c-490d-973f-4bb85c36857d`. Rejected top `a6ef8d1c2ccd094d3c9fd12444dc5090e6f86026`, base `793f363567adefdff40c47752452e49fde645ffb` from the receipt. The red exit records no refusal or base verdict.

- The full merge check had one failing test, `the recorded-pass chain test enforces its measured deadline`. Its nested replay exited 0 after about 21.5s, while the outer test expected a nonzero exit. The leaf's validator and docs cases passed and the cheap stage exited 0. Evidence is in `implementation/check-verify-1795382153156-1855171.log`.
- Base commit `793f363567` raised the replay's enforced limit from 15s to 34s in `.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts:116`. The outer test still supplies 15s to the injector at `.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts:47`, making the shim's main sleep 17s. That sleep is now below the enforced limit, so the nested replay can complete normally and fail the outer assertion. The timeout test and replay files were unchanged in the leaf diff and at tracked main `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875` when reviewed.
- A separate merge on the same base, receipt `7b89271c-ebea-4e22-9fef-d2d488396f5f` for `repair-round-bound`, failed the same assertion with a successful child at 21.68s. Its patch does not change the satellite test tree. This leaf's range-diff has seven unchanged patches and `git diff --check` passed.
- The isolated rerun on the rejected top reproduced the outer assertion failure with the child exiting 0 after about 21.1s (`check hic-merge-chain-deadline: 1`, `implementation/check-hic-merge-chain-deadline-1795382822321-3015749.log`). Command: `akrogon run-check --name hic-merge-chain-deadline -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts -t '^the recorded-pass chain test enforces its measured deadline$'`.

The failure comes from main's stale test delay and is uncovered by the merge guard. Stop in `failed` on the unchanged head until the timeout test's injected delay exceeds the replay deadline again.

## 2026-11-22 check.review after deadline fix

Verdict: **ready**. Rejected base `793f363567adefdff40c47752452e49fde645ffb`, head `a6ef8d1c2ccd094d3c9fd12444dc5090e6f86026`. Handed-off base `f0c8cf52def548f077d07e3b7b742e551b37d362`, head `04dcee5789ab89ff93a27a4a57b4bf9dddc0476f`.

- I computed the range-diff between these base/head pairs. All seven leaf patches match. F1–F3 remain resolved, `git diff --check` passed and the worktree is clean.
- Main's fix shares the 34s replay limit between the test runner and the timeout probe. The identical focused test arguments failed on the rejected head and passed in 36.5s on the handed-off head. I verified the kept logs and corrected the command label and revision details in the implementation report. The subsequent main commit changes only the history-free test and leaves the deadline fix intact.
- Leaf receipt `01440da7-4e21-4bf9-8c1e-cdd4dbda11b5` passed configured `cheap` on `04dcee5789`, including all six validator cases. Prior replay and docs evidence still applies to the unchanged validator, fixture, and planner files. The current token sweep finds matches only in the validator and proof fixtures.

## 2026-11-23 check.repair after lead-trigger failure

Run `71eeb6c8-613b-49aa-95fc-10de5732be1c`. Rejected top `d2854c662fd778b81a9cf1e9eb2f2746a42dc7d5`, base `1e5c405049606e95dee096df860dd8dda77774a3` from the receipt. The merge exit records no refusal or base verdict.

- `implementation/check-verify-1795388032809-2037765.log` records one failing command, `test:lead-trigger`. Its extracted GTM fixture passed all eight Playwright cases, then `verify-script-execution.js` reported `SCRIPT_EXECUTION_FAILED` with `containerGlobal=false loaderRequest=true`. All leaf validator and docs cases passed.
- The complete same-base merge receipt `bba348f5-d6ed-49aa-9715-870d9c4ed262` was green. The kept log `check-verify-1795386207861-1921980.log` specifically shows `script-execution: ok` and `lead-trigger: ok`. The leaf changes no lead-trigger fixture, Astro gate, shared library or package input. All seven leaf patches match the last review by range-diff and `git diff --check` passed.
- On the unchanged rejected head, `akrogon run-check --name hic-merge-lead-trigger -- bun run test:lead-trigger` exited 0. The kept log `implementation/check-hic-merge-lead-trigger-1795388720099-4084005.log` shows `script-execution: ok` and `lead-trigger: ok`. The full merge receipt `f70bf035-ca32-4ce9-8c93-58970a1c4f85` on the newly landed main revision `9f7c505bc67603261555d941ec2c229bff147e6d` also passed the gate.

Classified as inconsistent. The failure did not reproduce on the rejected head and the recorded main checks are green. Return the unchanged leaf to `merge`.

## 2026-11-23 check.repair after EmDash offer sitemap failure

Run `cfc82433-a406-4e6f-b518-afc5934c542c`. Rejected top `f535f5b8680ea31da03c047e2a2bb160bbfd0274`, base `3b07152a89f49f8c7f55da4bedac2484401aaf6e` from the receipt. The merge exit records no refusal or base verdict.

- `implementation/check-verify-1795391473764-1241369.log` records a single failure, `a later published offer is committed to the served-route record and listed in the sitemap`, in `test:emdash-routes`. The local hub did not answer before `waitForRestart` reached its 180s ready deadline. The route and sitemap assertions were never reached. All nine handoff tests passed and the cheap stage exited 0.
- The full merge receipt `8098d220-f83c-4f79-b41b-e49d2ef9936f` is green on the exact base. The kept log `check-verify-1795390548453-4106458.log` shows the same EmDash case passing in 60.3s. Earlier run `1ecabbff-1929-4943-a019-0a4a135e51f5` hit the same restart timeout on a different head. The seven leaf patches match the last review by range-diff. The leaf does not change the EmDash test, dev server, shared library or root package inputs. `git diff --check` passed.
- The isolated rerun on the unchanged rejected head exited 1 at the same `waitForRestart` timeout after 290.4s. Command: `akrogon run-check --name hic-merge-offer-sitemap -- bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts -t '^a later published offer is committed to the served-route record and listed in the sitemap$'`. The kept log is `implementation/check-hic-merge-offer-sitemap-1795392385840-4040262.log`. Receipt `06cc39dd-9ed4-4d92-8b5a-fccb7077e7d8` on later main `0ee676c3253991791236a6acdd6d1abb81a11b69` also passed this case. The EmDash files, shared libraries and root package inputs are unchanged across those two main revisions.

The restart timeout reproduces outside the merge suite with no cause in the leaf diff. The current main pass establishes that the EmDash fixture failure is intermittent. The reason the server failed to return is unconfirmed. Stop in `failed` on the unchanged head pending resolution of the EmDash restart failure.

## 2026-11-23 check.review after EmDash recovery

Verdict: **ready**. Rejected base `3b07152a89f49f8c7f55da4bedac2484401aaf6e`, head `f535f5b8680ea31da03c047e2a2bb160bbfd0274`. Handed-off base `5cc9735d5820f292b0b60f5bb74136d05d66db55`, head `18ba7b82beffd33e9faab9d8cb8f4f19100e1e55`.

- I computed the range-diff. All seven leaf patches match, F1–F3 remain resolved, and `git diff --check` passed.
- The same focused EmDash test arguments failed on the rejected head and passed in 47.9s on the handed-off head. The full merge receipt `b45e27c7-0c61-4302-8b6c-8228296d618e` on the handed-off base also passed that case, in 83.0s. I verified the logs and recorded the exact failed command and rerun revisions in the implementation report. The restart cause remains unconfirmed. The subsequent main commit adds a failure-rerun helper.
- Leaf receipt `5a3806e8-2663-473c-8769-c8ffab6a2b7b` passed configured `cheap` on the handed-off head, including all six validator cases. The planned docs command passed all three cases on the same head (`implementation/check-hic-review-docs-1795418393301-1212832.log`).
- C3 replay compared the current base and leaf validators over committed JSON in both planned roots. The first diagnostic hit the file-list output buffer before validation. A second run read the tracked JSON paths from a file and completed (`implementation/check-hic-review-replay-1795418462632-1387429.log`). Main admitted or refused 236 handoffs and the leaf evaluated 242. The only added refusals were the five proof fixtures. The temporary base worktree was removed.
