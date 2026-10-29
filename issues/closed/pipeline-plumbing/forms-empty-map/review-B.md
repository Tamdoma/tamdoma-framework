# Review B: forms-empty-map

Date: 2026-10-28
Phase: check.review, initial blind review
Base: `a61f027e07314309da5a2f4254ea571cad140dcc`
Reviewed head: `32a1b7cffdc0a3df8b5a1c59f6c7827cabbac8e1`
Verdict: **fix**

## Fixes

### F1 — Replace the prose wording gates and correct their proof claims

Location: `.claude/hooks/tests/forms-empty-map.test.ts:29–60`; plan C2/C3 proof mapping and implementation report criterion 2 evidence.

Actual source: the planned `bun test ./.claude/hooks/tests/forms-empty-map.test.ts` command and the repository's `hooks:selftest` discovery of this new file. The tests require English fragments (`zero network`, `replaces any earlier map`, `no provision`, `zero forms`) and blacklist a few English fragments. These are agent instructions, not commands, numbers or fixed references executed literally. check-issue explicitly rejects prose/output-wording tests, and the supplied Function over form rule reserves this judgment for a thinking agent.

Consequence today: the added proof command accepts a violation of criterion 2 while rejecting equivalent instructions. In an isolated temporary copy of the committed files, changing only the DONE row to `when no forms are rendered, skip form-keys.yaml and return DONE` leaves all five tests green. Changing only `replaces any earlier map` to `overwrites any previous map` makes the test at line 45 fail. This demonstrates both the missing all-surfaces proof and the unnecessary wording restriction. The real worktree was never edited; the temporary directory was removed on exit.

Evidence, read back with `akrogon log`:

`check review-B-doc-gate-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-review-B-doc-gate-proof-1793228254919-2034593.log`

Short excerpt: violating DONE row: `5 pass / 0 fail`, test exit 0. Equivalent overwrite instruction: `4 pass / 1 fail`, test exit 1. The outer command's zero exit verifies both diagnostic outcomes; it is not a passing criterion test.

Required repair: remove the prose-only gates, retain meaningful checks of executable/schema contracts, and record agent judgment of the no-forms statements instead of claiming literal substring tests prove their meaning. Correct the plan/report proof mapping under plan.synthesis's proof-command correction rule, preserving the criteria and recording the old/new proof and equivalence evidence. Do not grow a synonym matcher or add a paid/live action. This includes changes to test expectations and a proof-command correction, so B's repair pass must hand this item to A under the stated exceptions.

## Contract and scope review

The product contract text otherwise matches D1–D5: the no-forms branch writes `$schema: form-keys-v1` plus `forms: []`, replaces an earlier map, skips provision, returns DONE, and describes `provision_result` as null. Description, Step 3, Output, checklist, DONE row and SKILL table no longer say the no-forms file is absent. Step 4.4 reads an empty list as zero forms, stamps no unit, and scopes the missing-key halt to a form-bearing composition route. For a formless inventory that loop has no route to halt on.

The proof switches no-form-control to `[]`, rejects missing files and stray rows, and changes real-landing-noform to require an existing zero-row map and published assignments. Pre-publish halt cases retain absent-file expectations. deliverable-verification logic, forms-declaration and runner configuration are unchanged. No planned test was filtered, skipped or disabled.

Opened `docs/reference-index.md`, its Skills/Hooks/Workflow AREA entries, and the changed subroutine contract pages. No AREA.md is changed or deleted. The changed behavior is documented in the product pages themselves. No lessons file is changed or used as review input. The installed skill's relative lesson-rule pointer is missing; the source copy was read at `/home/ivan/Work/infra/akrogon/skills/lesson-rule.md`.

The locked design makes this a contract-text leaf with no model/provider invocation. The report accurately limits the real-landing-noform assertion to an unexecuted future consumer run. I did not interpret its existence or the offline helper tests as proof of a fresh model execution, and did not expand this leaf into that excluded live action.

## Verification evidence

Existing evidence was read back through `akrogon log`; no full check rerun was needed because the reviewed head and relevant proof inputs are unchanged.

- E1: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-cheap-1793228068816-1897080.log` — retained green `akrogon verify` check on head `32a1b7cff`; its schema-baseline output records that full head. The report's earlier lint failure was leaf-caused and fixed, not accepted as a base red.
- E2: `check forms-empty-deliv-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-deliv-final-1793227824092-1693635.log` — 24 pass, including the real route handoff's missing-file rejection and empty-map acceptance. The later commit changes only the independent prose test, so this proof remains current. Planning deliberate-break evidence was read from `check-forms-empty-deliv-red2-1793227601885-1558072.log`: the new case fails after the file is written when obligation satisfaction is deliberately broken.
- E3: `check forms-empty-proof-verdict-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-proof-verdict-final-1793227824260-1693776.log` — 26 pass after the proof-script change, including empty-map acceptance, missing-file rejection and stray-row rejection. Its test, helpers and fixtures have not changed since that run. `check-forms-empty-proof-verdict-red-1793227606935-1563530.log` shows the stray-row assertion failing before the verdict repair.
- E4: `check forms-empty-doc-pins-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-doc-pins-fix-1793228041190-1891658.log` — five tests green after the latest edit to that test file. Its earlier five-test red was also read. These runs establish freshness, but F1 shows why they do not establish the claimed semantic proof.
- E5: `check review-B-lines-and-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-review-B-lines-and-receipt-1793228196975-2011811.log` — live collector/checker and proof-reader tracing, numbered test lines, unchanged runner diff and clean code worktree. The earlier empty `review-B-doc-gate-counterexample` capture ran no Python input through run-check and is not evidence; E5's subsequent diagnostic is the separately named `review-B-doc-gate-proof` cited under F1.

## Test-Change trailers

Compared `a61f027e07314309da5a2f4254ea571cad140dcc..HEAD` with the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

- T1, `6c515d1ba`: `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts adds the page-assembly-prep empty-form-keys case proving criterion 1 (empty map passes check 4, missing file fails it); no existing expectation changed` — supported by brief criterion 1 and the diff.
- T2, `6c515d1ba`: `Test-Change: .claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts adds the empty-map verdictCase trio and a verifyFormKeys empty-map case proving criterion 4, and narrows the absent expectation to pre-publish halt cases; the no-form-control spec change in run-formspark-build-wiring-proof.ts is the product edit that lands after` — supported by brief criterion 4 and design D5's absent-file distinction. The old no-form assertion is retained for pre-publish halts.
- T3, `32a1b7cff`: `Test-Change: .claude/hooks/tests/forms-empty-map.test.ts replaces the biome-flagged [^] regex with an indexOf window check; same pin, no expectation changed` — the diff preserves that assertion and addresses the recorded lint error. This trailer is accurate; F1 concerns the underlying test design.

## Nits and operator actions

None. No credential, provider call, paid session or live mutation was attempted. No code was changed or committed during review.

## 2026-10-29 check.repair

Read both initial reviews against their shared head `32a1b7cffdc0a3df8b5a1c59f6c7827cabbac8e1`. A has no Fixes or operator actions. B's F1 is the sole blocking finding. A's N1–N3 remain non-blocking and are not repair scope.

The head is unchanged and the code worktree is clean. No Fix is eligible for a B repair, so no code, test, plan or design was edited and no repair commit was made. Existing criterion and verification evidence remains unchanged; no tests or verification suite were rerun for this handoff.

Evidence, read back through `akrogon log`:

`check repair-B-handoff-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-repair-B-handoff-state-1793228516016-2290108.log`

The capture confirms the unique authoritative leaf, the reviewed head, no committed or uncommitted code diff, and the existing prose assertions. No live action or missing proof machinery is involved.

### Handed to A

- F1: correct the prose-based test expectations and C2/C3 proof mapping, retaining the brief's outcomes and the design's no-model/no-provider scope. This meets check.repair's exceptions for “any correction of a test expectation” and “a needed proof-command correction”; A must record the correction and its evidence in the plan/report. The original F1 diagnostic remains the before evidence.

Requested destination: `check.fix` for A's correction. No open operator action.

## 2026-10-29 check.review — repair re-check

Prior reviewed base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `32a1b7cffdc0a3df8b5a1c59f6c7827cabbac8e1`.
Handed-off base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `cfdfa53cc866b3171bd3e42879cfd55458b706d9`.
Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Reviewed only the repair from the prior reviewed head: commit `cfdfa53cc` deletes the 62-line prose pin file, with no product, runner, helper or fixture changes. The report explicitly records no branch refresh, so no range-diff is needed. The worktree is clean. No documented product behavior changed in this repair, and no AREA.md or index pointer changed.

F1's false expectations are removed with their reason. The added `Test-Change: .claude/hooks/tests/forms-empty-map.test.ts deleted — review F1 (check review-B-doc-gate-proof: 0) showed its literal-fragment pins reject equivalent instruction wording and accept a violating DONE row; C2/C3 are proved by the recorded instruction review instead` trailer matches the deleted path under `src/test-files.ts` and cites the demonstrated defect. The original trailers remain judged above. This deletes an invalid prose gate, not a functional regression test.

Read the correction in plan.md's Implementation notes, report.md's Repair round 1, instruction-review.md, the extraction log and the live instruction surfaces. The old and replacement proofs preserve C2/C3's observable outcomes. Independently judged all named no-forms surfaces and the batch reader: an empty map is published, the provision call is skipped, a stale map is replaced, DONE is returned, the no-run result is null, and a formless inventory has no form-bearing route on which to raise the missing-key halt. The original diagnostic's `skip form-keys.yaml` DONE row contradicts C2 and is rejected by this judgment; `overwrites any previous map` preserves the result and is accepted. This is instruction review under the locked contract-text design, not an automated language matcher or a claim of fresh model execution.

C1's functional test proves the completion-checker's existence obligation with missing/present states. C4's functional tests prove the proof helper's empty-map/schema and verdict behavior. Both remain intact and were rerun after the deletion. The separate real-landing-noform model run remains explicitly unexecuted, as allowed by the design's no-model/no-provider scope. No additional live or paid action was introduced.

Evidence read back through `akrogon log`:

- E6: `check review-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-review-B-repair-diff-1793228965926-2695456.log` — complete repair diff, commit trailer, unchanged base report, instruction-review artifact and clean worktree.
- E7: `check forms-empty-instruction-surfaces: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-instruction-surfaces-1793228573603-2318507.log` — extracted contract surfaces independently compared with the current files; deletion does not alter their input bytes.
- E8: `check forms-empty-deliv-recheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-deliv-recheck-1793228916015-2616805.log` — 24 pass, 0 fail, including missing-map refusal and empty-map acceptance.
- E9: `check forms-empty-proof-verdict-recheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-proof-verdict-recheck-1793228916320-2617533.log` — 26 pass, 0 fail, including empty map, absence, stray rows and pre-publish halt behavior.
- E10: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-cheap-1793228940272-2622327.log` — retained green akrogon verify check; schema-baseline output records head `cfdfa53cc866b3171bd3e42879cfd55458b706d9`.

No inputs changed after those runs, so no redundant suite rerun was performed. B holds no reusable Nit to record as a lesson. Requested destination: merge.

## 2026-10-29 merge — attempt 1ac6ae88-a4c8-40d1-be77-7055e1deef93

Command-applied rebase target: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
Prior reviewed base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `cfdfa53cc866b3171bd3e42879cfd55458b706d9`.
Applied/tested top: `606b9f4a7ae6d23304455aca23f9e3d7337a543f`.

The worktree is clean and HEAD matches the prompted top. B did not fetch, rebase, push or edit code. Independent range-diff shows all five leaf commits unchanged (`=`) after the command-applied rebase. The six-file leaf diff contains no browser capture implementation, capture fixture, font-gate test, package script or runner change.

The land run handed over red verify run `455fc95d-85b8-4004-ab43-2197f019e01c`. Exact invocation: `akrogon verify --attempt 1ac6ae88-a4c8-40d1-be77-7055e1deef93`; failing configured command: `bun run framework:verify`, exit 1. Its retained log was read with `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793231164135-4073743.log`

Observed failing tests:

- M1: `test:cf-workers-deploy`, `capture waits for a fetch chained off a delayed response at both widths`, deploy-core.test.ts:10093: expected response SHA256 `4b68bd3973d3501a666b0bec08a6e81ca1c409f4ea3d4cad1e148781a0ded45f`, received undefined.
- M2: `test:cf-workers-deploy`, `capture waits for the current document load after a previous document loads during goto`, deploy-core.test.ts:10259: expected SHA256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined.
- M3: `test:satellite-network`, `font gate at the browser boundary > a valid font face the page text never uses refuses`, chain-capture-font-gate.test.ts:193: expected refusal naming `Unused Sans`, received `connectOverCDP: Target page, context or browser has been closed`.

Inspected these test inputs: M1/M2 serve local HTML/fetch scenarios directly to captureSite; M3 mutates a font manifest in its own fixture. None consumes this leaf's changed instructions or proof helpers. No plausible cause in the leaf diff was found. Started the required one retry on the unchanged head with the same attempt: run `eee06905-2a17-44c0-afae-ccc1a7f9bed8`; final disposition follows below.

Supporting kept evidence:

- M4: `check merge-B-red-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-merge-B-red-inventory-1793231189710-106177.log` — applied top, clean worktree, leaf diff and batch identity.
- M5: `check merge-B-red-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-merge-B-red-receipt-1793231194640-106530.log` — range-diff and remote ancestry.
- M6: `check merge-B-failure-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-merge-B-failure-context-1793231235507-122368.log` — failing test sources, runner commands and all six pipeline-plumbing leaf briefs gathered for the completion owner.

### Merge retry and known-red disposition

The required unchanged-head retry completed red, exit 1, on `606b9f4a7ae6d23304455aca23f9e3d7337a543f`. Exact invocation remained `akrogon verify --attempt 1ac6ae88-a4c8-40d1-be77-7055e1deef93`; configured command remained `bun run framework:verify`. Retained log read with `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793231458975-112338.log`

M2 repeated: `capture waits for the current document load after a previous document loads during goto` failed at deploy-core.test.ts:10259, expected SHA256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined. M1 and M3 did not fail again, but the configured command stayed red and is not accepted as an inconsistent green retry.

Then ran `akrogon verify --attempt 1ac6ae88-a4c8-40d1-be77-7055e1deef93 --known-red` on the same head. The comparison reused completed red head run `eee06905-2a17-44c0-afae-ccc1a7f9bed8` and completed green base run `9da4d945-2029-4761-bf04-74b59c6c5051` for the identical configured command `bun run framework:verify` at base `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`. Its base comparison record is run `56ba10bd-f987-460e-86e8-bab1aa45523a`.

The command printed `verify merge 23b07e52c4b941c41d7d2b60daaef98ebdbf305d: green` and `verify known-red 606b9f4a7ae6d23304455aca23f9e3d7337a543f: fail`, exit 1. Read the retained base log with `akrogon log`:

`verify verify: reused 9da4d945-2029-4761-bf04-74b59c6c5051 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-verify-1793230890333-3891371.log`

Runner completeness and causal fit: the base log records the compared base SHA and the same M2 test by name as passing. The head log records that real test failing. This does not establish a base red or a cause in the leaf. The known-red failure is therefore accepted as blocking, not waived. No base-red intake is filed because the comparison does not establish the same failure on the base.

### Handed to A after red merge

M2: investigate the repeated response-capture failure and clear the rejected integration check. Narrow reproducing command preserving the failing file's test setup: `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. This is the command for A's run-check reproduction, not a result B claims to have run; A must reproduce on the rejected head before a product repair. Do not rerun the configured whole merge command through run-check. Preserve the old/new head, base, exact reproducing command, red output and subsequent green evidence in implementation/report.md as check.fix requires.

No in-place mechanical repair was identified. B changed no code, made no commits and performed no push or merged call. The final worktree remains clean at the prompted top. Requested disposition: `check.fix` under attempt `1ac6ae88-a4c8-40d1-be77-7055e1deef93` because the same check/unit is red twice and known-red comparison failed.

## 2026-10-29 check.review — re-check after red merge

Prior rejected/reviewed base: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
Prior rejected head and handed-off head: `606b9f4a7ae6d23304455aca23f9e3d7337a543f`.
Handed-off base: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
Verdict: **ready**. No product repair, new Fix, Nit or operator action.

A's reported fetch/rebase was a no-op. Independently ran `git range-diff 23b07e52c4b941c41d7d2b60daaef98ebdbf305d..606b9f4a7ae6d23304455aca23f9e3d7337a543f 23b07e52c4b941c41d7d2b60daaef98ebdbf305d..HEAD`: all five commits are unchanged (`=`). The repair diff is empty. F1 remains resolved, no new Test-Change trailer is required, no documented behavior changed, and no AREA.md or index pointer changed.

The report's Repair round 2 records the rejected configured command and repeated M2 failure, the rejected base/head, the exact narrower rerun and arguments, its green result, the unchanged rerun base/head, and green configured cheap verification. It claims no product fix and introduces no proof-command correction. Its 417-test rerun used Bun 1.4.4, whereas the rejected merge used the pinned 1.4.3-canary.1; B independently filled that runtime evidence gap below rather than inferring equivalence from A's run.

After the configured setup, B ran the same 417-test file with the repository's node_modules/.bin first on PATH, matching the merge runner's pinned Bun and child-command resolution:

`akrogon run-check --name review-B-m2-pinned -- sh -c 'export PATH="$PWD/node_modules/.bin:$PATH"; exec bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts'`

Result: Bun `1.4.3-canary.1 (620b50f6a)`, 417 pass, 0 fail, including M2 by its exact test name. No test, helper, expectation, fixture, filter or runner was changed. The narrow result is inconsistent with the rejected full-run failure on the same head; it does not establish a product defect or a known base red. No source change is justified by this evidence. The previous full merge runs remain red records, and the next merge attempt must obtain its own full-suite receipt.

Evidence read through `akrogon log`:

- E11: `check forms-empty-m2-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-forms-empty-m2-repro-1793231635419-364924.log` — A's 417-test green rerun on the rejected head, under Bun 1.4.4.
- E12: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-cheap-1793231661927-445161.log` — green configured check; schema-baseline output records head `606b9f4a7ae6d23304455aca23f9e3d7337a543f` and the pin verifier confirms the repository runtime.
- E13: `check review-B-m2-pinned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-review-B-m2-pinned-1793231813970-503545.log` — B's pinned-runtime rerun, 417 pass, 0 fail; M2 passes at 659.63ms.
- E14: `check review-B-m2-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-review-B-m2-final-state-1793231837744-523955.log` — unchanged head and clean worktree after the test run.

C1/C4 functional proof inputs and C2/C3 instruction-review inputs are unchanged. No redundant criterion suite or merge suite was run during this re-check. B holds no unresolved reusable Nit. Requested destination: merge.

## 2026-10-29 merge — attempt 3c4dfd69-3b03-4f4f-951e-83b10a0215b1

Command-applied base: `e20032c89cd560fa385b9705522d9bb982375619`.
Prior reviewed base/head: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d` / `606b9f4a7ae6d23304455aca23f9e3d7337a543f`.
Applied/tested top: `1b33953b6c43d71a01834760fe318a9506d3d5ff`.

HEAD matches the prompted top and the worktree is clean. B independently computed range-diff against the prior reviewed range: all five commits remain unchanged (`=`). No fetch, rebase, source edit or commit was performed by B. The leaf's six-file diff still changes only the forms contracts, checker test and Formspark proof helpers/tests.

Read the land run's retained log through `akrogon log`. Invocation: `akrogon verify --attempt 3c4dfd69-3b03-4f4f-951e-83b10a0215b1`. Configured command: `bun run framework:verify`, exit 1, run `f4f098e1-f398-4030-ad74-71c097efa653`.

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793232652659-943369.log`

This run has different failures from the prior attempt; M2 is no longer red:

- M7: `capture-verify.ts --case record keeps failure evidence at caller and default holders`, capture-failure-mode.test.ts:230/333/411, expected no gained status entries, received `!! seo/`.
- M8: `font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses`, chain-capture-font-gate.test.ts:122, expected `Roboto`, received browser navigation failure with `Timeout: Target.getTargets`, code `cdp_timeout`, timeoutMs 15000.
- M9: `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`, chain-capture-font-gate.test.ts:136, expected `Roboto`, received `send: Target page, context or browser has been closed`.
- M10: `font gate at the browser boundary > a valid font the pages use passes the gate`, chain-capture-font-gate.test.ts:147, received `CHAIN_FONT_REFUSED site-2: browser launch failed` because Chrome exited before announcing DevTools, code 21.

Inspected the named tests. M7 compares global checkout status before/after its capture-pair fixture; M8–M10 use local font fixtures and browser capture. None consumes the leaf's changed forms instructions or proof helper. No plausible leaf-diff cause is established. Started the required one unchanged-head retry with the same invocation/attempt, run `69cccd22-0e81-4c8f-bc43-5140984249f0`; disposition follows below.

Kept context: `check merge-B-attempt2-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-merge-B-attempt2-context-1793232978797-1209587.log` records the applied batch, red run, range-diff, clean worktree and unchanged leaf diff. `check merge-B-attempt2-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-merge-B-attempt2-source-1793233005551-1219560.log` records the failing test sources and all six completion-owner leaf briefs gathered again.

### Attempt 3c4dfd69 retry result

The required single retry completed green, exit 0, on the unchanged head `1b33953b6c43d71a01834760fe318a9506d3d5ff`. Invocation: `akrogon verify --attempt 3c4dfd69-3b03-4f4f-951e-83b10a0215b1`; configured command: `bun run framework:verify`; run `69cccd22-0e81-4c8f-bc43-5140984249f0`.

`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793233228329-1209914.log`

Read this log through `akrogon log` and confirmed all four formerly failing tests by name now pass. The earlier red run `f4f098e1-f398-4030-ad74-71c097efa653` and this green retry are **inconsistent** under Shared endings. Both retained logs are recorded above. No known-red comparison or base-red filing is appropriate for a green retry. No code, test expectation, fixture or verification command changed, and no repair commit was made. Proceeding to the command's merged --check gates and tested-head push under the same attempt.

`akrogon phase forms-empty-map merged --slot B --check --attempt 3c4dfd69-3b03-4f4f-951e-83b10a0215b1` returned `ok`. The completion owner's six leaf briefs were gathered in the source-context capture above. Submitting the tested head through the command's merged operation.
