# Review B: rerun-subtree-publish

Date: 2026-11-04. Phase: check.review. Verdict: **ready**.

Base: `2b844bbd1fa65049cd532eee95f3c1e36601a85e`.
Reviewed head: `9299b25c6ff51ac7f5edb4f0ed95a9e180ba59f9`.

No Fixes, Nits, or operator actions found. Initial review was independent. No peer review was read, no product files were edited, and no commits were made.

## Scope and contracts

Reviewed all three changed files against the brief, binding design corrections, plan D1–D9, and implementation report. Followed both completion callers through `evaluateVerificationDisposition`, the verifier's prefix remap, and the shared promotion and forwarding-marker helpers. Verification blocks before promotion when local obligations fail. Both verification and replacement use the same local-output predicate.

Nested replacement removes only the selected shared subtree after the ancestor-level stray scan. Root replacement carries the shared record before removal and uses the first-promotion rename. Record-less and foreign roots are refused before replacement. The partial-removal recovery limit matches the locked design and is tested.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/orchestrator/handoff-schema.md` Shared-Owned Output, and `.claude/workflow/orchestrator/verification.md`. No documented behavior claim needs changing: promotion still follows verification, uses filesystem renames, and recheck replays completion. No AREA.md or lesson-list changes occur in the diff.

## Verification

Read the following retained logs with `akrogon log`:

- `check rerun-tests-impl2: 0 implementation/check-rerun-tests-impl2-1793797160001-1770854.log` — all 29 tests pass, including all 12 added cases. Command matches the plan: `bun test --timeout=30000 ./.claude/hooks/tests/promotion-recheck.test.ts` without a test filter.
- `check shared-promotion-suite: 0 implementation/check-shared-promotion-suite-1793797162483-1771935.log` — all 9 existing promotion tests pass.
- `check hooks-typecheck: 0 implementation/check-hooks-typecheck-1793797166013-1772067.log` — hooks TypeScript check passes.
- `check cheap: 0 implementation/check-cheap-1793797204730-1776625.log` — configured checks ran through `akrogon verify`. Receipt `543e74ff-79fa-402e-acf7-2f0cf896df55` in `issues/verify-runs.jsonl` records exit 0 for the exact reviewed head and tree `d44e936330393059f401f9383f3a654ebda6e3f6`.

Paths above are relative to this leaf. Timing rows confirm the passing criterion run followed the test commit and the implementation's final edit sequence. The reviewed diff changes no runner, test selection, preload, fixture helper outside the reviewed test, or configured checks. No proof-command correction was made. Existing green evidence was sufficient, so no test suite was repeated during review.

| Criterion | Evidence assessed |
| --- | --- |
| 1 | T1 checks new shared bytes, exact subtree entries, sibling preservation, byte-identical record with consumers, and marker-only local root. |
| 2 | T2 publishes the absent second-site subtree and preserves the existing sibling and record. |
| 3 | T3 checks exact root replacement and record preservation. T4 rechecks after complete shared-root removal. T5 refuses a record-less partial root while retaining the local payload and carried record. |
| 4 | T6 completes the nested remove-before-rename state through the real recheck process. |
| 5 | T7 blocks on the missing local required file without a record-conflict diagnostic. T8 names the stray and checks that payload, record, and shared subtree stay put. |
| 6 | T9–T12 cover absent, empty, bookkeeping-only root, and nested bookkeeping payload states. Existing recheck and promotion tests cover consumers-preserving repair and foreign/record-less refusals. |

Read the base red log `check rerun-tests-base: 1 implementation/check-rerun-tests-base-1793796925797-1391876.log` and clean root-case red `check rerun-t3-base-clean: 1 implementation/check-rerun-t3-base-clean-1793797040617-1447862.log`. The former reproduces stale shared bytes, second-site/recheck failure, missing-local acceptance, and stray acceptance. The latter specifically shows the stale root entry surviving. Repair-path cases that already passed on base are existing behavior pins.

Read the recorded deliberate-break logs E1–E6. They turn the corresponding cases red for whole-root deletion, omitted stray refusal, treating an empty directory as output, excluding nested bookkeeping payload, the incorrect conflict emit, and omitted root record carry. These are planned criterion proofs, not unexplained failing checks. The first implementation's marker-leak failure is superseded by the complete green criterion run.

## Test-Change trailers

`2b844bbd1fa65049cd532eee95f3c1e36601a85e..HEAD` contains one trailer, on `33c1d7c8d739d962b74c3fe38a0849914e751e76`:

```text
Test-Change: .claude/hooks/tests/promotion-recheck.test.ts added subtree re-publication cases plus a rel/tokenFile fixture parameter; no existing expectation changed
```

The path matches `src/test-files.ts` in the installed command's source repository. The diff adds the brief's subtree/recovery cases and parameterizes the fixture while preserving its old defaults and every existing assertion. No changed or deleted old expectation needs a contradictory source. The trailer accurately describes the change.

## Grants and final state

`readiness.yaml` has empty grants, produces, retained resources, and proofs. The plan and report describe isolated filesystem fixtures only. Timing entries and retained logs show no paid or covered live launch. Review launched none. No reusable Nit requires a lesson entry.

Final inspection confirmed a clean worktree, the same reviewed head, and no whitespace errors in the full diff.

## 2026-11-04 check.repair

Read both initial reviews for `9299b25c6ff51ac7f5edb4f0ed95a9e180ba59f9`. Review A F1 is repaired. My initial review missed that the stray scan was conditional on local output, while criterion 5 also requires refusal when the declared subtree is absent or empty.

Repaired head: `3002b223d5f44136ada5a4aec9f6ddc49aa405b8`. Base remains `2b844bbd1fa65049cd532eee95f3c1e36601a85e`.

### F1 repair and evidence

Added one reproduction test in `dc764310608feda5762c793a22eb8bc8f5a4ea59`, with a `Test-Change` trailer citing review A F1 and brief criterion 5. It exercises the real posttool completion boundary for absent and empty local subtrees with a stray directory, requiring refusal naming the stray and preserving local payload, shared artifacts, sibling, marker, and consumers record. No existing assertion or fixture expectation changed.

Before the product fix, `check repair-f1-red: 1 implementation/check-repair-f1-red-1793797472922-1805971.log` failed because the absent-subtree case advanced to `finish` instead of remaining at `promote`. Read the retained log with `akrogon log`.

Product commit `3002b223d5f44136ada5a4aec9f6ddc49aa405b8` moves the existing stray scan ahead of the replacement/repair choice, after record ownership is established. The ancestor walk stops at absent directories, which are permitted in marker repair. Search found one stray-scan implementation and one call site. The first-promotion path and predicate remain unchanged. Added the required dated implementation note to `plan.md`, citing criterion 5, before making the repair.

After the fix, `check repair-f1-green: 0 implementation/check-repair-f1-green-1793797496940-1807010.log` passed both states, with 16 assertions. Read the retained log with `akrogon log`.

The source and test changed, so all criterion proofs were rerun on the committed repaired head through the unchanged planned command, `bun test --timeout=30000 ./.claude/hooks/tests/promotion-recheck.test.ts`. `check repair-planned-proofs: 0 implementation/check-repair-planned-proofs-1793797517259-1808164.log` shows 30 passing tests, including all A-authored criterion cases and the reproduction. This is the required planned proof B did not write. `check repair-promotion-suite: 0 implementation/check-repair-promotion-suite-1793797514570-1808163.log` shows all 9 existing promotion tests passing. Both logs were read back with `akrogon log`.

`akrogon verify` completed successfully on `3002b223d5f44136ada5a4aec9f6ddc49aa405b8`, printing `verify leaf 3002b223d5f44136ada5a4aec9f6ddc49aa405b8: green`. Only configured leaf checks ran, with no merge checks. The worktree is clean and the repair diff passes `git diff --check`.

Receipt `c632ba71-3411-4534-a4b0-8915e738f804` records the repaired head, tree `b0c664256330e4f76fa34cee6fb313560fa35263`, and the configured `cheap` check exiting 0 in `implementation/check-cheap-1793797548548-1810125.log`.

### Other findings and handoff

Review A N1 remains outside the locked re-run scope: first promotion still renames the whole root as designed. It supplies no additional repair requirement or reusable lesson held by B. N2 describes correct root-only bookkeeping handling and accurate relative paths, so B holds no remaining concern from it. No reusable Nit is held, no operator action is open, no grants were used, and there were no paid or covered live launches.

### Handed to A

None. All Fixes are repaired. Ready for merge.

## 2026-11-04 merge: rejected verification

Attempt: `cd1e9ed6-2b00-4859-886f-b7cee1d2d3dd`. The command applied the rebase onto `f1e713afee933317098c3cc25ae49815dcc7286c`, producing tested top `37dd28dd28eb909858d98e1ce8028e58885ba11b`. Prior reviewed base/head were `2b844bbd1fa65049cd532eee95f3c1e36601a85e` / `3002b223d5f44136ada5a4aec9f6ddc49aa405b8`.

Computed `git range-diff 2b844bbd1fa65049cd532eee95f3c1e36601a85e..3002b223d5f44136ada5a4aec9f6ddc49aa405b8 f1e713afee933317098c3cc25ae49815dcc7286c..37dd28dd28eb909858d98e1ce8028e58885ba11b`. All four commits are equivalent after the rebase. The worktree is clean and remains on the supplied top. No fetch, rebase, product edit, commit, or push was performed by B in this merge pass.

The command's `akrogon verify --attempt cd1e9ed6-2b00-4859-886f-b7cee1d2d3dd` produced merge receipt `229f3382-c721-403e-bb3e-cbde6a181056`. Its failing configured command, exactly as invoked, was `bun run framework:verify`, exit 1, on the base and head above. Retained output: `implementation/check-verify-1793797912963-1826683.log`, read through `akrogon log`. The completed hooks lane reports 4952 passing tests and two failures:

### M1: scratch-root scanner scope collision

Failed test: `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` in `.claude/hooks/tests/scratch-root-inventory.test.ts:287`.

Failure reports `checkout-write` at `.claude/hooks/infrastructure/shared-promotion.ts:330`, `:334`, and `:335`: the existing metadata writer and forwarding-marker writer.

The leaf introduces `const localRootPath = resolveInRepo(localRootRelative)` inside `deriveSharedDeliverableRoots`. The scanner builds one file-wide binding map, then treats unrelated helper parameters also named `localRootPath` as that local variable. This contradicts the scanner's stated rule that unresolved parameters are not judged. The legitimate promotion helpers and their parameter writes predate this leaf, and promotion tests bind their spec roots to isolated fixtures. The new local binding makes this leaf causally responsible for the red check, while the failure identifies a scope-analysis defect rather than proof of a checkout write. Renaming a product variable merely to evade the scanner would leave that defect in place.

This requires correcting the scanner's analysis or its proof contract, beyond a mechanical merge repair. Handed to A. A must reproduce with the narrow failing boundary through run-check, preserving the checkout guard and isolate semantics, for example `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts`, then show the actual fix green and rerun the rejected verification command as required by check.fix. A proof-command correction, if needed, must satisfy the plan.synthesis equivalence rule.

### M2: effort-driver checkout gained an ignored directory

Failed test: `run-effort-guard-live: nonzero stub exits still record receipts, export .spec, and remove the owned root` in `.claude/hooks/tests/driver-failure-mode.test.ts:286`. Its final checkout-status assertion reports `checkout gained entries: !! seo/`, receiving `["!! seo/"]` instead of `[]`.

The leaf touches neither this driver nor its runner. The log establishes a real failing assertion, but does not establish which concurrent writer created `seo/` or whether the failure exists on base. This remains unresolved verification evidence, not an accepted known-red or an asserted product defect. Handed to A to reproduce the narrow case through the existing checkout-guard runner, retain both head and base evidence when applicable, and resolve it before re-verification. Suggested scope: the same guarded isolated Bun invocation on `.claude/hooks/tests/driver-failure-mode.test.ts` with `-t 'run-effort-guard-live: nonzero stub exits'`.

No unchanged full-suite retry or known-red comparison was run: the configured command has a demonstrated cause in the leaf for M1 and already needs A's correction. No second full-suite run would remove that deterministic scanner failure. No base-red issue was filed because no completed matching base failure was established.

### Merge disposition

Return to `check.fix` under the current attempt. No operator-only blocker, paid launch, or live fixture was involved. Nothing was pushed. Both failing outcomes, the exact rejected command, rebase target, tested head, and retained log are recorded above for A's repair and subsequent B review.

## 2026-11-04 check.review after check.fix

Prior rejected head: `37dd28dd28eb909858d98e1ce8028e58885ba11b`.
Reviewed head: `28979edeed56eda581732f7bf48e44b49ba086a3`.
Base for both: `f1e713afee933317098c3cc25ae49815dcc7286c`.
Verdict: **fix**, for the verification-record gap F2 below.

Reviewed only the repair diff: `fdf35be9b7c37ba95a12d75a2c758fc90f35378b` and `28979edeed56eda581732f7bf48e44b49ba086a3`, affecting the scratch-root scanner and the two integration test fixtures. The report records no additional branch refresh, and the rejected head is an ancestor of the reviewed head. No main-branch commits were reviewed as repairs. The worktree is clean and the repair diff has no whitespace errors.

M1's previously failing inventory now passes, and its new sibling-function case still flags the actual checkout-bound write. M2's changed fixtures route `getSeoSiteArtifactRoot` and approved-profile resolution through private temporary project roots, restore the environment and remove those roots. The upload assertion still checks the remote path and committed profile bytes. No existing case is removed or skipped. F1's product repair is unchanged. No additional code defect is established by this review.

Read the retained logs through `akrogon log`: `check m1-repro: 1 implementation/check-m1-repro-1793798119751-2082003.log`, `check m1-green: 0 implementation/check-m1-green-1793798595609-2127109.log` (7 pass), `check m2-repro: 0 implementation/check-m2-repro-1793798168415-2087878.log` (the previously failing driver case passes alone), `check m2-integrations2: 0 implementation/check-m2-integrations2-1793798907535-2172349.log` (55 pass), and `check m2-driver-concurrent: 0 implementation/check-m2-driver-concurrent-1793798979056-2193300.log` (60 pass across three files). The earlier integration run's approved-profile assertion failure is superseded by the complete 55-case green log after that assertion changed.

Configured leaf verification receipt `aa49da73-552e-42a9-a454-88ccfd71f5b7` is green for tree `019f93e8884eadd8a91641fa352ce1498954d64a`, identical to the reviewed head's tree after its trailer-only amend. A fresh full merge receipt belongs to the next merge attempt and is not requested here.

### F2 — Fix: missing executed commands in the merge-repair evidence record

Source: this check.fix handoff follows the failed merge verification `229f3382-c721-403e-bb3e-cbde6a181056`. The check-issue recheck contract requires `implementation/report.md` to carry the rejected command and failing output, rejected base/head, and the actual rerun command with arguments, base/head, and green result. Missing material verification evidence is a Fix.

The new report names log labels and results but does not record the executed M1 and M2 rerun commands and arguments. It calls `akrogon verify --attempt cd1e9ed6` the rejected command, while that attempt is abbreviated and the failed receipt's actual command is `bun run framework:verify`. It calls the narrower M2 evidence the `hooks:selftest` lane, without recording the invocation or concurrent launch arrangement. The concurrent log retains only a short result tail ending in `FINAL`, so the log itself does not recover the command, runner flags, status propagation, or arrangement. The report's detached-base `seo/` observation also has no command or retained capture reference.

Consequence today: the next reviewer cannot reconstruct which guarded/isolated commands ran on which revisions, or verify the asserted concurrent reproduction and absence observation from the saved handoff. The existing green results establish that tests passed, but do not supply the required merge-repair provenance.

Required repair: complete `implementation/report.md` with the actual rejected command and failure reference, rejected base/head, and each executed narrow reproduction/rerun command with all arguments, its tested base/head and retained result. Record how the M2 concurrent launch preserves each process's exit status and where the claimed absence/base-writer observation is retained. Existing logs may be reused where that information is recoverable. If it was not retained, capture only the missing narrow proof using the existing runner and record it. No full merge-suite rerun is requested, and an expired merge-attempt command is not required.

This is an evidence gap, not a request to change the locked design or add a product feature.

### Test-Change trailers and documentation

The pushed range's earlier promotion trailers retain their prior judgments. New trailers are:

```text
Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts binding map gains block-scope resolution with flat-map fallback; the same-name const/parameter false positive from the M1 merge rejection now scans clean, two scope unit cases added, no finding rule changed
Test-Change: integrations/tests/seo-spider.test.ts pins CLAUDE_PROJECT_DIR to a temp project root carrying the seo manifest and approved profile; pull artifact writes and cleanups follow it, the committed-bytes upload assertion compares content, no case removed
Test-Change: integrations/tests/pagespeed.test.ts pins CLAUDE_PROJECT_DIR to a temp project root carrying the seo manifest; collect artifact writes and cleanups follow it, no case removed
```

All three paths match `src/test-files.ts`. M1 is grounded in the retained merge and narrow red output. M2 is grounded in the actual integration writers and failed checkout-status assertion. Its changed upload-path expectation follows the deliberately relocated fixture, while preserving the byte-content obligation. No unauthorized expectation deletion is present.

Opened the testing guide, integration documentation entry point, and the cited static-checker scope history. The history supports the report's explanation of scope ownership. No documented behavior changed, and no AREA.md is changed. No covered or paid launch occurred, no new test was run during review, and no operator action or reusable Nit is held.

## 2026-11-04 check.repair — F2 disposition

Reread the latest review, plan, brief, design, and implementation report. The head remains `28979edeed56eda581732f7bf48e44b49ba086a3` and the worktree is clean. F2 is the only current Fix. Its missing material is the executed narrow-proof command record and capture provenance, not missing runner machinery or a product defect.

No product or test change, commit, proof launch, or verification run was made. Existing green results remain retained. The check.fix destination requires no new configured check run. There is no operator action or reusable Nit held by B.

### Handed to A

F2 — existing-runner capture/recording exception: complete `implementation/report.md` with the actual M1 and M2 narrow commands, arguments, tested base/head, exit-status handling, and retained capture references. Existing tools are `akrogon run-check`, the checkout-guarded Bun runner, and the already-run scanner, integration, and driver tests. Recover the original invocation metadata if available. Capture only any missing narrow evidence otherwise. Preserve each child process's status before output filtering. This addresses the merge-repair proof-record requirement without changing the proof machinery, test expectations, product behavior, or locked design. No full merge-suite rerun is requested.

## 2026-11-04 check.review — F2 evidence update

Base: `f1e713afee933317098c3cc25ae49815dcc7286c`. Prior and current reviewed head: `28979edeed56eda581732f7bf48e44b49ba086a3`, tree `019f93e8884eadd8a91641fa352ce1498954d64a`. There is no code diff or branch refresh. Scope is the new F2 report appendix and its retained evidence. Verdict: **fix**, F2 remains open.

The report now identifies the rejected configured command and revisions, supplies the narrow M1 invocation, and retains two new M2 observation results. Read `check m2-base-writer: 0 implementation/check-m2-base-writer-1793799422439-2459388.log` (31 pass and a base writer observed) and `check m2-head-absent: 0 implementation/check-m2-head-absent-1793799431793-2460500.log` (55 pass and no checkout seo directory observed). Those observations and M1's earlier red/green results remain useful.

F2's requested status-preserving concurrent proof is still absent. The newly disclosed `m2-driver-concurrent` command runs `bun test --timeout=30000 --isolate` on three files without `--parallel`. Bun's local help distinguishes `--isolate` (a fresh global per file) from `--parallel` (worker processes). The project's hooks runner uses `--parallel=8`. Listing three files with isolation does not reproduce that parallel arrangement.

The disclosed shell command also runs `bun test ... 2>&1 | tail -8` without pipefail or saving Bun's status, then ends with `echo FINAL`. Its final exit is the echo's status, not Bun's. The report's statement that run-check captured the Bun invocation's exit status is therefore false. The retained text says 60 tests passed, but the reported check exit does not establish status propagation, and the run does not establish the claimed concurrent scenario. This is the same F2 verification defect, now traced to its actual executed command rather than inferred from missing metadata.

The new base/head observer commands are still placeholder shell descriptions, followed by claims that full argv is retained in capture pairs. The retained timing rows contain labels and exits, not argv, and the named `capture-m2*` files do not exist in the leaf's implementation folder. Inspection and Bun help are retained in `check recheck-f2-evidence-files: 0 implementation/check-recheck-f2-evidence-files-1793799516758-2468113.log`, read back with `akrogon log`.

Complete F2 with one narrow, guarded parallel run whose real exit reaches run-check directly. Existing machinery suffices:

```sh
akrogon run-check --name f2-m2-parallel -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --parallel=3 --parallel-delay=0 --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/pagespeed.test.ts ./.claude/hooks/tests/driver-failure-mode.test.ts
```

Record its exact invocation, base/head, and retained result. Correct the old concurrent/status claims rather than treating the historical shell exit as Bun's. Put the actual observer command text or a retained runnable capture in the report if keeping those observations as replayable proof. Do not rely on absent capture pairs for argv. No full merge-suite run, new test case, product edit, or design change is requested.

Earlier code-review and Test-Change judgments remain unchanged. No documented behavior changed. The worktree is clean, the same green leaf receipt still covers its tree, and no test, paid stage, or covered live operation was launched by B. No operator action or reusable Nit is held.

## 2026-11-04 check.repair — F2 proof-command correction

The latest review has one Fix, F2, on unchanged head `28979edeed56eda581732f7bf48e44b49ba086a3`. The earlier evidence repair missed its root: it documented the historical serial, status-masking command instead of replacing it with the requested parallel, status-preserving invocation. The report's other observer entries also still substitute descriptions for executed shell text and point to absent capture pairs. These instances are all covered by F2.

No independent product or test Fix is available for B. This remaining work meets both check.repair exceptions: a needed proof-command correction and a missing existing-runner capture. No proof machinery is absent, no operator action is needed, and no live action is widened. No files in the worktree were changed, no commit or proof launch was made, and no configured checks were rerun for this check.fix handoff.

### Handed to A

F2 — proof-command correction and capture exception: run the exact `f2-m2-parallel` command in the preceding review, retain its actual exit and complete output through run-check, and record the tested base/head. Record the old/new commands and why the correction preserves the same test cases while restoring parallel runner semantics and real exit propagation. Correct the report's historical concurrency/status claims and replace its placeholder observer commands with actual retained invocations, or clearly withdraw those observations as replayable proof. The existing guarded Bun runner suffices. No full merge suite, new case, product change, or design change is requested.

## 2026-11-04 check.review — F2 cleared

Verdict: **ready**. Base remains `f1e713afee933317098c3cc25ae49815dcc7286c`. Prior and reviewed head are both `28979edeed56eda581732f7bf48e44b49ba086a3`, tree `019f93e8884eadd8a91641fa352ce1498954d64a`. No code changed or branch refresh occurred. This pass reviewed only the corrected evidence record and retained proof.

Read `check f2-m2-parallel: 0 implementation/check-f2-m2-parallel-1793799681986-2478695.log` with `akrogon log`. Its header states `3x PARALLEL`, its complete output names both integration files and the driver file, and it reports 60 passing tests, zero failures, and 349 assertions. The previously failing effort-driver case is explicitly green. Timing run `3853a781-fe5e-42f1-b515-ba27b7980ba0` independently records the check's completed exit 0.

The report records the exact corrected command:

```sh
akrogon run-check --name f2-m2-parallel -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --parallel=3 --parallel-delay=0 --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/pagespeed.test.ts ./.claude/hooks/tests/driver-failure-mode.test.ts
```

Accepted the command correction: the same three files and all 60 cases run, with no test or expectation changes. The checkout guard and assertions that produced the rejected merge's real failure remain in use. Parallel worker execution now matches the relevant runner semantics. There is no shell pipeline or trailing success command to replace Bun's exit. The unchanged checkout-guard runner propagates child failures, so the earlier shell's false-green mechanism is removed from the accepted proof.

The report now explicitly supersedes the historical serial run and acknowledges that its exit belonged to `echo FINAL`. It records the rejected configured command, failure log, rejected base/head, repaired base/head, corrected command arguments, and green result. It supplies the observer shell text and correctly separates those historical observation lines from their shell exit status, and no longer claims absent transient captures retain argv. Those observations are supporting traces; the guarded parallel run is the accepted M2 completion proof. F2 is resolved.

F1 remains repaired. M1 and M2 code-review conclusions and Test-Change trailer judgments from the earlier recheck remain valid because the source head is identical. Configured leaf receipt `aa49da73-552e-42a9-a454-88ccfd71f5b7` remains green for this exact tree. The full merge receipt will be produced by the next merge attempt. No stale test proof is used for changed input, and no additional suite run was necessary during this review.

The worktree is clean. No documented behavior or AREA.md changed. No additional Fix, reusable Nit, operator action, covered launch, or paid stage is held. No worktree file was edited or committed by B in this pass.
