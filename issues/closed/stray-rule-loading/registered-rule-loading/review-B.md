# Review B: registered-rule-loading

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Reviewed head: `124794a11561c3130d47584bc9386f54df5f5104`.
Initial blind review. No peer review read. Debate was disabled, so positions-B.md and rebuttal-B.md are absent as expected. Worktree is clean. No code edits or commits made.

## Fixes

### F1: Criterion 2 lacks three required CLI outcomes

At `.claude/hooks/tests/engine.test.ts:152-159`, the load-error, wrong-id and missing-run fixtures exercise only `loadRules`. The only failing-rule CLI invocation at lines 161-169 covers a missing file. Brief done-criterion 2 explicitly requires each of all four variants to make the same `pretool-skill` invocation exit 2 and name the file or id on stderr.

Consequence today: the report marks C2 green without exercising three explicitly required outcomes at the hook boundary. The engine-only assertions cannot catch a hook admission regression for those outcomes. This is a criterion proof gap, not a claim of a demonstrated product defect. Extend the existing `FAILURE_VARIANTS` cases with the existing `runCliHook`, `RULE_INPUT`, isolated spec root and named stderr assertions, and record a current passing run. Existing machinery is sufficient. Under the repair split, the missing cases/captures belong to A.

### F2: Criterion 4 remains red, and hooks:verify has no kept proof

Brief criterion 4 and plan C4 require the literal three-file command and `bun run hooks:verify` to pass. The recorded three-file command returns 1 with nine named test failures, and its identical retry returns 1 again. The base replay has the same nine failures. I agree these failures are pre-existing: the same names fail at the same assertions on base, and the two-file isolated run passes. They are not evidence of a loader regression.

Nevertheless, the report's isolated runs do not make the required command pass. I ran `akrogon verify --known-red`: exit 0, `reuse receipt f940f935-9960-48aa-9f53-f6ad9c189445 tree=a9c89c5ac2c0948348810b4b387494f6e362a5b8`. That receipt covers configured `cheap`, not the red three-file command. The installed verify implementation returns early on a green receipt and does not compare this command's head/base logs. It therefore supplies no known-red clearance for this required criterion command.

The report also claims `bun run hooks:verify` passed with 4240 tests, but the implementation log inventory contains no kept log for that command. The cheap log runs `framework:verify:cheap`, which does not run `hooks:selftest` or `hooks:verify`. Consequence today: C4 is not supported by passing, retained evidence for its specified commands. Supply the kept hooks:verify result and resolve the literal red command or obtain a brief correction through A's locked-decision route. Do not silently replace the required command with isolated runs or expand this loader change into unrelated test repairs.

## Verification evidence

Paths below are relative to this leaf's `implementation/`. Cited logs were read with `akrogon log`.

- `check criterion-tests: 1 implementation/check-criterion-tests-1792310272975-1172434.log`: red-first at test commit `6191f4086b09168616cb8142af49f570ff98fcd1`, 11 pass / 3 fail, covering stray loading and missing-file diagnostics.
- `check criterion-tests: 0 implementation/check-criterion-tests-1792310307131-1213412.log`: engine criteria on reviewed head, 14 pass / 0 fail. Tests have no later committed changes.
- `check deliberate-break: 1 implementation/check-deliberate-break-1792310310262-1217086.log`: restoring scan-driven loading turns the stray-file test red. Supports C5.
- `check criterion-tests: 1 implementation/check-criterion-tests-1792310354953-1264115.log`: required three-file command, 23 pass / 9 fail.
- `check criterion-tests-retry: 1 implementation/check-criterion-tests-retry-1792310372241-1280038.log`: same command and nine failures on retry.
- `check threefile-base: 1 implementation/check-threefile-base-1792310364134-1271812.log`: base, 21 pass / same 9 fail. Logs contain real test names and complete summaries, with matching failing assertions. Causal judgment: pre-existing shared-process behavior, not this diff.
- `check engine-isolate: 0 implementation/check-engine-isolate-1792310415230-1313266.log`: 14 pass.
- `check siblings-isolate: 0 implementation/check-siblings-isolate-1792310415597-1313665.log`: 18 pass. Useful diagnostic evidence, not a replacement for C4.
- `check cheap: 0 implementation/check-cheap-1792310407870-1281151.log`: retained configured check evidence. Known-red invocation reused its green receipt as noted above.
- `check review-b-context: 0 implementation/check-review-b-context-1792310659469-1634316.log`: clean status, full diff and commit trailers.
- `check review-b-docs: 0 implementation/check-review-b-docs-1792310673667-1655840.log`: affected documentation, hook catch and criterion-test lines.

Review navigation commands also retained their output. An attempted `akrogon verify --help` returned an unsupported-option error in `check-review-b-evidence-inventory-1792310674064-1656612.log`; this was a CLI discovery error, not a product/test failure.

## Whole-diff assessment

The product change selects registered filenames before require, preserves fail-closed diagnostics and development cache clearing, and removes the scan, unregistered-id/duplicate checks and priority fallback sort. Current registry insertion order is ascending numeric priority. C1, C3 and C5 have retained proof. The exported `getRulePriority` retains its live unknown-id fallback as plan D3 requires. Rule behavior and consumer cleanup are untouched.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md`, the loader, pretool catch and CLI harness. No documented behavior changed on those pages. No AREA.md is changed or deleted, so no changed-area path listing applies. No lesson removal or runner configuration change is in the diff. No live grant or operator-only action is needed.

## Test-Change trailers

Commit `6191f4086b09168616cb8142af49f570ff98fcd1`:

> Test-Change: .claude/hooks/tests/engine.test.ts plan.synthesis registered-rule-loading; replaced the two cases pinning the old folder-scan refusal (rogue file, duplicate id) with the criterion tests: stray file never loaded, per-registered-file failure variants naming file+id, missing registered file e2e exit 2, and shipped-folder membership both directions

This is the only changed old test file under `src/test-files.ts`'s path rule. The operator decision in brief/design explicitly authorizes replacing rogue-file and duplicate-id refusal expectations. Registered load failure, missing-run and missing-registered protections remain, with registered fixtures. Trailer source is valid. The incomplete criterion coverage is F1, independently of that authorization.

## Nits and operator actions

None.

## check.repair — 2026-10-18

Read both initial reviews, the current brief/design/plan/report and the repair rules. A has no Fixes. Head remains `124794a11561c3130d47584bc9386f54df5f5104`, with no worktree changes or repair diff. Both B findings remain verification matters rather than demonstrated product defects. No B-owned code repair or commit is required.

### Handed to A

- **F1:** Criterion 2 needs three missing CLI cases for load error, wrong exported id and missing run. Existing `FAILURE_VARIANTS`, `makeRegisteredRulesDir`, `RULE_INPUT` and `runCliHook` can run them. Exception: the skill explicitly assigns missing criterion cases/captures using existing machinery to A. Add the cases and keep a current passing engine-test run.
- **F2:** Criterion 4 needs a kept `bun run hooks:verify` recording using the existing command and `akrogon run-check`, plus resolution of the required three-file command's pre-existing red result. Exceptions: a missing proof recording belongs to A, and a correction of the locked brief command belongs to A. Preserve the head/retry/base failure evidence. Any proposed acceptance-command correction must be handled through A's locked-decision route, without silently substituting isolated runs or widening product scope.

No proof machinery is absent, no unmerged dependency is needed, and no operator-only action is open. No plan, design or code was changed, so existing unchanged criterion proofs remain applicable and no new deliberate break is needed. `akrogon verify` on the unchanged committed head returned 0, reusing receipt `f940f935-9960-48aa-9f53-f6ad9c189445`, tree `a9c89c5ac2c0948348810b4b387494f6e362a5b8`. This retains configured cheap-check evidence only and does not close F1/F2.

Context evidence: `check repair-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stray-rule-loading/registered-rule-loading/implementation/check-repair-b-context-1792310761169-1780636.log`, read back with `akrogon log`.

Disposition: hand off to `check.fix` in slot A. No repairs or commits by B in this pass.

## Re-check after check.fix — 2026-10-18

Verdict: **fix**. Reviewed only repair `124794a11561c3130d47584bc9386f54df5f5104..9762505ff221e480faa72ff89aabb9a1c947df96`, on unchanged base `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. No branch refresh or rebase was reported, so range-diff is not applicable. Clean worktree. The repair changes only engine.test.ts, adding the three requested CLI invocations and pinning their project directory. No new product defect, changed AREA.md, lesson removal or documented behavior change was found.

### Earlier findings

- **F1 resolved:** Each of the load-error, wrong-id and missing-run fixtures now invokes `pretool-skill`, asserting exit 2 and `checkpoint-gate.ts` on stderr. Missing-file coverage remains. The retained current full-suite log contains these cases passing after the repair commit. Existing assertions are preserved.
- **F2 partially resolved, still blocking:** The retained hooks:verify log now proves 4240 selftests pass with zero failures and the other verification stages complete. However, the unchanged brief criterion 4 still requires the literal three-file command to pass. A's new literal run and B's current retry both return 1 with the same nine failures. The prior base evidence still supports the judgment that these are pre-existing, not caused by the leaf. No correction to the brief command or command-scoped known-red clearance was supplied. B reran `akrogon verify --known-red` after the retry: it returned 0 by reusing cheap receipt `6c0201d8-1fe4-4ca6-9636-3d4d60ed5689`, tree `4d22ba920ccf8d610755d68293c14fae2e7b3033`; it did not run or clear the red three-file command. Thus the remaining part of the original F2 is unchanged. This is not a new blocking finding introduced during re-check.

### Evidence

All paths below are relative to this leaf's implementation directory and logs were read back with `akrogon log`.

- `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792311036384-2089699.log`: complete repair diff and trailer, head and clean status.
- `check criterion-tests: 0 implementation/check-criterion-tests-1792310906323-1926206.log`: 32 isolated tests pass with the added CLI assertions.
- `check hooks-verify: 0 implementation/check-hooks-verify-1792310952313-1927980.log`: current full verification proof, including each repaired engine case and 4240 pass / 0 fail.
- `check threefile-literal: 1 implementation/check-threefile-literal-1792310954794-2014089.log`: repaired head, 23 pass / 9 fail.
- `check recheck-b-threefile-retry: 1 implementation/check-recheck-b-threefile-retry-1792311063037-2100860.log`: same command on repaired head, 23 pass / same 9 fail, complete named failures. Dependency setup ran under the install lock first.
- `check f1-break: 1 implementation/check-f1-break-1792310903598-1924808.log`: filename stripping makes the load-error case red. The failure occurs at the existing loadRules assertion before its new CLI assertions, so this log does not independently prove the report's specific claim that the new CLI assertion turned red. The current positive CLI coverage itself is directly present and passing.

Repair trailer in `9762505ff221e480faa72ff89aabb9a1c947df96`:

> Test-Change: .claude/hooks/tests/engine.test.ts check.fix F1 (criterion 2 requires each failure variant's pretool-skill exit 2 naming the file); added per-variant runCliHook exit-2 cases, no existing expectation changed; also pins CLAUDE_PROJECT_DIR so the e2e is hermetic under any bun file order

The cited criterion authorizes the added cases, and project-directory pinning keeps those same cases valid under sibling test environment changes. No existing expectation was weakened. No remaining Nit or operator-only action. F2 returns through check.repair for the existing A-owned criterion-command resolution.

## check.repair round 2 — 2026-10-18

Head remains `9762505ff221e480faa72ff89aabb9a1c947df96`, with a clean worktree and no changes since re-check. F1 and the hooks:verify-recording part of F2 are resolved. No B-owned product repair remains, so no code or tests were changed and no commit was made. The unchanged tests were not repeated: the immediately preceding re-check already retained the same nine failures on this head.

### Handed to A

- **F2, remaining criterion-command requirement:** The current brief still requires the non-isolated three-file command to pass. Exception: resolving an incorrect locked brief criterion belongs to A, not B. The existing `bun test --isolate` runner already provides the passing execution mode, and `.claude/hooks/AREA.md` documents that mode for hooks:selftest. A must resolve the criterion through the locked-decision route and record its disposition, or supply actual clearance covering the red command. Repeating the same base-failure explanation or the cheap receipt does not address the remaining finding. Do not widen the loader leaf into sibling-test repairs.

No missing proof machinery, external dependency or operator-only action is asserted. B did not edit brief.md, design.md or plan.md. `akrogon verify` returned 0 on the unchanged committed head, reusing cheap receipt `6c0201d8-1fe4-4ca6-9636-3d4d60ed5689`, tree `4d22ba920ccf8d610755d68293c14fae2e7b3033`.

Evidence: `check repair-b-round2-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stray-rule-loading/registered-rule-loading/implementation/check-repair-b-round2-context-1792311105803-2118597.log`, read back with `akrogon log`.

Disposition: `check.fix` in slot A for the remaining F2 item only.

## Re-check after check.fix round 2 — 2026-10-18

Verdict: **ready**. Prior reviewed base `5319be6502399d03d1aa668cfd3b963a0cb1afb2`, prior reviewed head `9762505ff221e480faa72ff89aabb9a1c947df96`. Handed-off and reviewed base `00ea78f4ceb4bc77414484f39ff8230140d59485`, reviewed head `6da1e69a5c55d42f1c2947790b31af7b9cc5ddac`.

Re-read current brief, design, plan, implementation report and skill references. Independently computed `git range-diff 5319be6502399d03d1aa668cfd3b963a0cb1afb2..9762505ff221e480faa72ff89aabb9a1c947df96 00ea78f4ceb4bc77414484f39ff8230140d59485..6da1e69a5c55d42f1c2947790b31af7b9cc5ddac`: all three commits map with `=`, with no added or changed patch or conflict resolution. Worktree clean. Main's intervening changes were not reviewed as repair.

### Earlier findings

- **F1 remains resolved:** The unchanged repaired tests retain CLI exit-2 and named-file assertions for every registered-rule failure variant. Current criterion and hooks:verify logs show these cases passing.
- **F2 resolved:** The operator-amended brief criterion 4 explicitly requires `bun test --isolate` over the three named files. Plan C4 and its dated implementation note match that requirement. The current retained run passes all 32 tests. The retained `bun run hooks:verify` run also completes successfully, including 4259 selftests across 287 files, zero failures, parity and the remaining stages. The current configured cheap check passes. The old non-isolated command is no longer the required acceptance command, so no known-red substitution is used to close this finding.

### Evidence

Paths below are relative to this leaf; all cited logs were read back using `akrogon log`.

- `check review-b-refresh: 0 implementation/check-review-b-refresh-1792316339782-2450307.log`: independently computed range-diff, clean status, reviewed head, changed paths and complete Test-Change trailers.
- `check criterion-tests: 0 implementation/check-criterion-tests-1792316110753-2289456.log`: amended three-file isolated command, 32 pass / 0 fail, including all repaired engine cases.
- `check hooks-verify: 0 implementation/check-hooks-verify-1792316178355-2293201.log`: current full hooks verification, 4259 selftests / 0 fail and 23 parity tests / 0 fail, with every verification stage completing.
- `check cheap: 0 implementation/check-cheap-1792316210345-2377400.log`: current configured check from A's `akrogon verify` on the handed-off head.
- `check review-b-current-evidence: 0 implementation/check-review-b-current-evidence-1792316352576-2456689.log`: retained summaries from the full logs, current test source and `.claude/hooks/AREA.md` describing the isolated runner.

No additional test run is needed: no patch changed during refresh, and current post-refresh proof already covers the amended criterion and configured checks. Historical C1/C3/C5 evidence remains applicable to the unchanged leaf patches. This handoff did not follow a red merge, so rejected-merge rerun evidence does not apply.

### Test-Change trailers on refreshed commits

- `54e2330da9d450fda8afcfe0c87236266195b864`: `Test-Change: .claude/hooks/tests/engine.test.ts plan.synthesis registered-rule-loading; replaced the two cases pinning the old folder-scan refusal (rogue file, duplicate id) with the criterion tests: stray file never loaded, per-registered-file failure variants naming file+id, missing registered file e2e exit 2, and shipped-folder membership both directions`
- `6da1e69a5c55d42f1c2947790b31af7b9cc5ddac`: `Test-Change: .claude/hooks/tests/engine.test.ts check.fix F1 (criterion 2 requires each failure variant's pretool-skill exit 2 naming the file); added per-variant runCliHook exit-2 cases, no existing expectation changed; also pins CLAUDE_PROJECT_DIR so the e2e is hermetic under any bun file order`

These are the same authorized test patches and sources assessed in the earlier reviews. No expectation was changed by this refresh. No documented behavior changed. No AREA.md change, lesson removal, runner weakening, new Fix, remaining Nit or operator action. No code edits or commits by B. Request merge.

## Merge stack attempt — 2026-10-18

Attempt `438c1cb4-a031-45df-a9b7-c332cad598d8`. Applied stack top/tested head `ec6845e518cd90cb41ce6a27acda20d6c35223fd`, built on `ea05f1d589a86c7b1484d3b76748860281b58b64` (`origin/main`). Members: project-status-pages, purchase-facts, formspark-settings-update, shown-prop-coverage, export-ingest, url-serving, frozen-assignment. Initial worktree clean and HEAD matched the supplied top. No fetch, rebase, code edit or commit by B.

Ran `akrogon verify --attempt 438c1cb4-a031-45df-a9b7-c332cad598d8`: exit 1, merge red. Setup passed. The configured failing command, exactly as invoked, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792333230053-2586033.log`. Read the retained log using `akrogon log`; named hook tests completed with 4339 pass / 2 fail. Failing output:

- `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads`: `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts` is an undeclared runner input, reported at `validate-handoff-schema.test.ts:2050`.
- `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`: `integrations/tests/formspark-update.test.ts:123,124,130,131` creates fixture directories and spam-word data under the checkout's `.temp`, reported at `scratch-root-inventory.test.ts:285`.

Cause judgment: both reported sources are new files in this stack relative to the built-on base. The purchase-facts script directly reads `spec.inputs.purchase_facts`; the Formspark test's `makeRepo` explicitly anchors its fixture root under `REAL_INTEGRATIONS/../.temp`. These are stack-caused failures, not unexplained or unrelated reds. No retry or known-red run applies. A stack with members permits no repair commit, so return through `check.fix` to let the command reject the batch and restart the holder alone. Nothing pushed and no completion broadcast sent.

Supporting kept evidence, read back with `akrogon log`:

- `check merge-b-stack-context: 0 implementation/check-merge-b-stack-context-1792333142419-2585207.log`: clean status, stack HEAD and changed-file inventory.
- `check merge-b-red-cause: 0 implementation/check-merge-b-red-cause-1792333236396-2642814.log`: failing assertions and complete named-test summary extracted from the retained verify log.
- `check merge-b-red-source: 0 implementation/check-merge-b-red-source-1792333243241-2643502.log`: both source files are additions relative to the built-on base, with the implicated input read and checkout fixture root.

Completion-owner briefs were gathered before the attempted push, including all leaves under the relevant epics. Broadcast dependencies were checked in advance, but the sender was never invoked because no completion occurred.

Actual phase result: `akrogon phase registered-rule-loading check.fix --slot B --attempt 438c1cb4-a031-45df-a9b7-c332cad598d8` exited 0 and printed `stack red; holder turn restarts alone`. This rejected the stack rather than moving the holder to check.fix. End this pass and await the command's fresh solo merge attempt.

## Memberless merge attempt — 2026-10-18

Attempt `8ed933f7-1cc7-4898-9890-ab78b8167a0c`. Applied top `b36314884238724ce9584bf1597acaf654e7d29c`, built on `ea05f1d589a86c7b1484d3b76748860281b58b64` (`origin/main`), no members. Re-read brief/design, plan, report, reviews, merge and broadcast skills. Worktree clean, HEAD matches the prompt, and the pushed range contains only the two reviewed loader/test paths. Independently computed range-diff from the last reviewed leaf range to this rebased range: all three commits map with `=`, no patch changes. Completion owner is standalone issue `stray-rule-loading`, whose ISSUE.md points only to this leaf. No code edit, fetch, rebase or commit by B.

Context evidence, read back with `akrogon log`:

- `check merge-b-alone-context: 0 implementation/check-merge-b-alone-context-1792333292984-2650144.log`: clean status, correct top, scoped diff and current documentation.
- `check merge-b-alone-refresh: 0 implementation/check-merge-b-alone-refresh-1792333299865-2651508.log`: unchanged three-patch range-diff.

Started `akrogon verify --attempt 8ed933f7-1cc7-4898-9890-ab78b8167a0c` on this head. Result follows below.

Verification result: exit 0, `verify merge b36314884238724ce9584bf1597acaf654e7d29c: green`. Kept command result: `verify verify: 0 implementation/check-verify-1792334065353-2650227.log`. Read via `akrogon log`: 4280 hook selftests across 287 files, zero failures, followed by successful core integration stages; rest-a completed in 174.79s and rest-b in 694.34s. No advisory commands configured and no remaining Nits. Full verification covers cheap under merge_covers. No retry or known-red clearance used.

Kept summary: `check merge-b-green-summary: 0 implementation/check-merge-b-green-summary-1792334073234-3033142.log`, read back using `akrogon log`.

`akrogon phase registered-rule-loading merged --slot B --check --attempt 8ed933f7-1cc7-4898-9890-ab78b8167a0c` returned `ok`, accepting the green receipt, current head and Test-Change citations. Request command-owned fast-forward push of this tested head and standalone issue completion.
