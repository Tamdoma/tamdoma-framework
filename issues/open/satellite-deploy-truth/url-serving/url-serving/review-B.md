# Review B — url-serving

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Reviewed head: `e999f44377a7b6a1a3edee1b6ea6fdf59a12bfab`.
Worktree clean. Initial blind review. `debate: no`, so positions/rebuttal artifacts are absent as expected. No peer review read, code changed, commits made, or live operations performed.

## Fixes

### B-F1 — Shutdown's criterion-1 config outcome has no detecting test

Source/criterion: brief criterion 1 explicitly requires shutdown's generated config to carry `html_handling: "drop-trailing-slash"`.

The implementation supplies it at `scripts/shutdown-core.ts:218`, but `test/shutdown-core.test.ts` checks access ordering, mutation invocation and link removal only. Its fetch mock returns canonical HTML independently of the generated config. The cited `admin-satellite-network-decommission/test/shutdown-proof.ts` also contains no assertion of `html_handling`, `assets`, or the Wrangler config. The sole new config assertion in `deploy-core.test.ts:1051` exercises the satellite deploy caller, not shutdown's separate caller.

Consequence today: the report claims shutdown config proof from passing preflight/shutdown cases, but none catches the criterion-1 failure of omitting this shutdown argument. This is a named done-outcome with missing verification, not a product defect inferred from uncertainty.

Repair: capture the actual config passed to shutdown's Wrangler invocation in the existing fixture harness and assert its assets fields, including `html_handling`. Show that removing the shutdown argument makes that assertion fail, restore it, and record the passing run. No live operation is needed.

Trace: `check review-final-evidence: 0 implementation/check-review-final-evidence-1792311712612-2694902.log`, read back with `akrogon log`, contains the shutdown tests and the empty proof-script search. `check-deploy-suite-3-1792311236696-2218850.log` reports seven shutdown tests, all access/preflight cases.

### B-F2 — Required deliberate-break proofs are missing

Source/criteria: brief criterion 4 explicitly requires the config-value deliberate break. Criterion 5 explicitly requires disconnecting the production smoke call to turn the offline proof red.

`implementation/report.md` records pre-implementation failures and passing suites, but no run that removes the config value from the implemented configuration or disconnects a production smoke call. The recorded pre-implementation per-site test stops at `log.url_smoke` being undefined, before its redirect half. The new smoke file originally fails at import. These are useful red-first evidence but do not demonstrate the two requested deliberate breaks on the implemented flow.

The current redirect fixture in `url-smoke.test.ts:56` accepts only the request URL and returns a synthetic 307 regardless of fetch options. It never follows redirects or uses the emitted assets config. It therefore cannot establish the required config-removal-to-red behavior, or detect accidentally restoring default fetch redirect following. The planned local HTTP boundary was replaced by direct fetch answers without equivalent redirect-behavior evidence.

Consequence today: the stated negative controls for C4/C5 remain unproved despite the report treating the criteria as complete.

Repair: use the existing local/offline proof tools to record (1) a config-aware local serving case that passes with the satellite assets config and fails with URL/status when its `html_handling` is removed, and (2) the criterion-5 case failing when its production smoke call is disconnected. Restore product code and record current passing results. Use real local HTTP redirect behavior, or an equivalent answerer that honors request redirect options, for the first proof. Keep temporary variants outside the shared reviewed worktree. This needs no new live grant.

Evidence read back: `implementation/check-c1-c5-deploy-core-1792310794648-1821053.log` (48 pass, 4 fail before implementation), `implementation/check-deploy-suite-3-1792311236696-2218850.log` (84 pass), and `check review-boundaries: 0 implementation/check-review-boundaries-1792311676676-2644077.log` (current production wiring and fixture behavior).

## Scope and contract review

The shared writer's absent option preserves the old output shape and field order. Satellite first deploy/redeploy share the configured caller. Shutdown has its own configured caller. Pitch and Workers call sites are unchanged. The smoke is called before live/completion in the per-site, activated-attempt/reconcile and liveness-follow-up paths. Receipt reuse requires non-skipped smoke evidence and a positive checked count. Legacy 1.0.0 receipts remain schema-valid. New 1.1.0 receipts carry smoke evidence.

The hash-identical smoke and shutdown smoke follow plan D7. The pre-existing network `already_deployed` skip is disclosed in the plan/report and is not introduced here. No separate defect is raised for it.

Opened the reference index, skills AREA entry, skill purpose/catalog, quickref, liveness implementation and renderer emitters. Documentation now describes the config option and smoke. No AREA.md changed. No lessons were removed. No additional documented-behavior defect found. No Nits or operator actions.

## Verification evidence

Existing evidence reused instead of rerunning unchanged code:

- `implementation/check-deploy-suite-3-1792311236696-2218850.log`: 84 pass, 0 fail across deploy, shutdown, reconcile and URL-smoke tests. Read with `akrogon log`.
- `implementation/check-schema-recheck-1792311434163-2471685.log`: 52 pass, 0 fail, including schema compatibility and the final deploy-core cases. Read with `akrogon log`.
- `implementation/check-shutdown-proof-1792311259601-2272291.log`: `SHUTDOWN_PROOF PASS`, including removal/restore and negative cases. Read with `akrogon log`. This proves shutdown flow, not B-F1's config field.
- `implementation/check-cheap-1792311603081-2562787.log`: final reported `akrogon verify` run on reviewed head, read with `akrogon log`. No required-check failure identified. No check runner skip/filter/disable change in the diff. `package.json` adds the smoke file to the existing deploy suite.

The report uses a combined suite rather than the plan's separate c1/c3/c5 labels, but runs the same files without filters. Final fixture/test changes precede the recorded final passing runs. Remaining material proof gaps are B-F1/B-F2 above. No dependency-using proof or full check rerun was needed for this review.

## Test-Change trailers

Reviewed against `/home/ivan/Work/infra/akrogon/src/test-files.ts` and each cited source. Paths below are relative to `.claude/skills/dev-cf-pages-deploy/`.

- `deff3f6b9`: `test/deploy-core.test.ts` — adds criterion tests, no old expectation changed. Accepted.
- `e999f4437`: `test/url-smoke.test.ts` — preserves the scheme in origin rewriting and makes the empty dist contain assets only. C3/C4 support the corrections to these new tests. Accepted.
- `e999f4437`: `test/deploy-core.test.ts` — canonical fetch responses satisfy C5. New failure-state expectations match existing `recordDeployFailure` reset behavior while still asserting failure never reaches live. Accepted.
- `e999f4437`: `test/shutdown-core.test.ts` — canonical responses satisfy the added smoke. Old expectations preserved. Accepted, subject to B-F1's missing config proof.
- `e999f4437`: `test/redeploy-reconcile.test.ts` — existing successful response gains canonical markup and a new reconciliation gate case is added. C5 supports both. Accepted.
- `e999f4437`: `test/_helpers/site-fixture.ts` — emitted canonical/og/sitemap and seeded smoke receipt represent C5 inputs. Accepted.
- `e999f4437`: `test/_helpers/network-fixture.ts` — emitted canonical/og/sitemap represent C5 inputs. Accepted.
- `e999f4437`: `test/offline-cloudflare/index.ts` — self-canonical default HTML allows the real smoke to validate fixture pages. C5 supports it. Accepted.

No old regression assertion was removed. The current gaps concern missing criterion proof, not unjustified expectation changes.

## 2026-10-18 — check.repair

Input head: `e999f44377a7b6a1a3edee1b6ea6fdf59a12bfab`. Repaired head: `a51dd1d92c90967f026c1b0d4c4c5720d8ead1ce`.

### A-F1 repaired

- Reproduction commit `f9523afb1`: one parameterized reproduction covers per-site and network first publication with `skip_liveness_check` while the custom domain throws on every request. It requires `LIVENESS_SKIPPED`, zero page requests, a retained receipt recording skipped smoke, and the ledger remaining `deploying`. No existing expectation changed. The Test-Change trailer cites A-F1's documented operator flow.
- Product commit `a51dd1d92`: both the per-site completion path and `finishActivatedDeploy` write skipped smoke evidence when liveness is skipped, then retain their existing `LIVENESS_SKIPPED` halt. Non-skip paths still run the smoke, and skipped evidence still fails the receipt-reuse predicate. This corrects plan D5's skip behavior to preserve the existing documented flag contract, as A-F1 requires.
- Searched all smoke call sites. The two completion paths above share the defect and were fixed. `finishLivenessFollowUp` is entered only when `existingSkippedDeployLog` has rejected `run.skipLiveness`; shutdown has no skip flag. Hash-identical update remains a smoke-gated success path without staged activation. No separate repeat-round defect exists.
- Red: `akrogon run-check --name repair-a-f1-red -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'skip liveness preserves an unavailable'` → `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1792311997298-3060669.log`; both cases fail with `URL_SMOKE_FAILED` instead of `LIVENESS_SKIPPED`.
- Green: same test command with label `repair-a-f1-green` → `check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1792312012745-3076665.log`; 2 pass, zero page requests. Both red and green logs read back with `akrogon log`.
- Existing planned proofs, written by A, also pass on the repaired content: `check repair-criterion-proofs: 0 implementation/check-repair-criterion-proofs-1792312023757-3076848.log`, 86 pass across deploy-core, shutdown-core, redeploy-reconcile and url-smoke. Includes existing skip/follow-up, receipt-reuse, reconciliation and red-smoke gates. Log read back with `akrogon log`. This retains C1–C4 evidence and reruns C5's affected deployed paths without changing their assertions.
- `check repair-final-state: 0 implementation/check-repair-final-state-1792312051882-3097498.log`: clean worktree, repaired head above, and diff whitespace check passes. No temporary helper files or live resources created.

### Handed to A

- **B-F1:** criterion 1 lacks only capture/assertion of shutdown's actual generated assets config and the corresponding deliberate break. Existing tools: `createShutdownFixture`, its Wrangler shim, and `shutdown-core.test.ts`. The skill assigns missing proof cases/captures using existing runners to A.
- **B-F2:** criteria 4/5 lack only the config-removal and disconnected-production-call negative-control cases/recordings. Existing tools: the real `checkUrlSmoke`, renderer fixture dist, local Bun HTTP serving, and the offline deployment harness already used by `deploy-core.test.ts`/`redeploy-reconcile.test.ts`. The skill assigns these missing proof cases/recordings to A. No new live action or missing fixture factory is required.

No operator actions. No additional reusable Nit held by B. Required verification result and phase handoff follow below.

### Final verification and handoff

- On committed head `a51dd1d92`, the exact planned C5 command `akrogon run-check --name c5-deploy-paths -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` passes: `check c5-deploy-paths: 0 implementation/check-c5-deploy-paths-1792312053705-3096729.log`, 54 pass, zero fail. Read back with `akrogon log`.
- `akrogon verify` passes on committed head `a51dd1d92c90967f026c1b0d4c4c5720d8ead1ce`: `verify cheap: 0 implementation/check-cheap-1792312058951-3086249.log`; `verify leaf a51dd1d92c90967f026c1b0d4c4c5720d8ead1ce: green`. Log read back with `akrogon log`. No merge checks run.
- C1/C2 config inputs and C3/C4 extraction/pass-rule inputs are unchanged by the repair. Their earlier green proof remains valid, and the combined criterion run above also passes. C5's changed call sites are rerun, including the existing proof cases B did not write.
- A-F1 is repaired. B-F1/B-F2 remain handed to A under the skill's explicit missing-case/capture/recording rule. Destination: `check.fix`.

## 2026-10-18 — check.review after check.fix

Verdict: **ready**. Base `5d255da16d2296661ba7e3fe72b36a18c56e8353`; reviewed head `3d88509e5eefc70561c6c1d422eba1576c549ed4`. Worktree clean. No new findings, Nits or operator actions.

### Repair scope and refresh

Computed both range comparisons independently: prior reviewed base/head `5319be650..e999f4437` against `5d255da16..3d88509e5`, and prior repair handoff `5319be650..a51dd1d92` against the same new range. All five earlier commits are patch-equivalent after rebase. Only `3d88509e5` is newly added after B's repair. The refresh introduced no changed patches or conflict resolutions. Compared the old/rebased skip repair's two files directly as well: no changes. Main's commits were excluded from repair review.

Evidence: `check recheck-range: 0 implementation/check-recheck-range-1792312361441-3559958.log`, read back using `akrogon log`; the additional prior-reviewed-head comparison is kept in `implementation/check-recheck-reviewed-range-1792312384444-3592844.log`.

### Findings closed

- **A-F1 closed:** the patch-equivalent skip repair still records skipped smoke, preserves staging and halts `LIVENESS_SKIPPED`. Both unavailable-domain reproductions and the existing follow-up/reconciliation cases pass in the final complete suite.
- **B-F1 closed:** shutdown's real Wrangler wrapper captures the actual config before cleanup. The new assertion checks assets keys/value, directory, custom route and workers_dev. Removing shutdown's argument produces the expected missing-key failure: `implementation/check-bf1-break2-1792312225354-3336203.log` (7 pass, 1 fail). Restored shutdown and smoke tests pass: `implementation/check-bf-green-1792312235804-3351674.log` (13 pass). Both logs read back.
- **B-F2 closed:** the added Bun HTTP server serves renderer bytes and changes slashless answers from 200 to 307 when the generated assets policy is disabled. The real smoke uses actual fetch redirect behavior, and the test requires `URL_SMOKE_FAILED` with 307 after disabling that policy. Writer-emission removal makes the generated-config assertion red (`implementation/check-bf2-writer-break-1792312242782-3360100.log`). Disconnecting the production smoke makes the existing per-site evidence assertion red (`implementation/check-bf2-disconnect-1792312230901-3345536.log`). Restored local HTTP tests pass (`implementation/check-bf-green2-1792312244499-3362912.log`, 5 pass). All three logs read back. No live mutation occurred.

### Final evidence and trailers

Read back the final complete deploy suite: `implementation/check-cf-pages-full-1792312278137-3378960.log`, 157 pass, 0 fail across 11 files, including both new cases and all shared-fixture consumers in that suite. The final required verification log `implementation/check-cheap-1792312332514-3429005.log` was also read back, with the report recording `akrogon verify` green on this head. Both runs follow the final test/helper changes. No runner skip/filter/disable was added. Existing passing evidence is sufficient, so no checks were repeated during re-review.

Accepted all three `Test-Change` trailers on `3d88509e5`: `test/_helpers/site-fixture.ts` adds actual config capture for criterion 1; `test/shutdown-core.test.ts` adds its missing config case; `test/url-smoke.test.ts` adds criterion 4's HTTP proof and parameterizes origin rewriting while preserving its existing default. No old expectation or regression case was removed or weakened. B's added reproduction trailer was already reviewed during repair and remains patch-equivalent.

Opened the unchanged URL-smoke documentation against the repaired test boundary. No documented behavior changed in A's test-only repair. No AREA.md or lesson changes. No reusable Nit held by B. All prior Fixes are closed; request `merge`.


## 2026-10-18 — merge attempt 51291c0d-78ee-47aa-bab0-239ec5740669

Verdict: stack red. Tested top `a454538ce79be131ea2ab4534cf9fed940c64d22`; rebase target / built-on `975f25d9c747f3dc9dacfeaf6d582ffc51879960` (`origin/main`). Clean holder worktree at the supplied top. No fetch, rebase, repair commit, live mutation or push performed.

Ran `akrogon verify --attempt 51291c0d-78ee-47aa-bab0-239ec5740669`. Setup passed: `verify setup: 0 implementation/check-setup-1792327291025-3510022.log`. Required merge check failed: `verify verify: 1 implementation/check-verify-1792327369967-3510022.log`; `verify merge a454538ce79be131ea2ab4534cf9fed940c64d22: red`. Read the failing log with `akrogon log`. The exact configured failing command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

`framework:verify:fast` stops on `hooks:selftest`, with 4337 passing and four failing tests. These failures have direct causes in the stack diff, so no unchanged-head rerun or known-red base comparison applies:

- **M-F1 (formspark-settings-update):** scratch-root inventory reports checkout writes at `integrations/tests/formspark-update.test.ts:123,124,130,131`. The new `makeRepo` anchors fixtures in checkout `.temp` rather than an external scratch root.
- **M-F2 (url-serving):** `prereq-fails.test.ts:142` rejects the substring `smoke` anywhere in `test:cf-pages-deploy`. This leaf adds the local `url-smoke.test.ts` to that command. Output: `Expected to not contain: "smoke"`; received the explicit suite including `url-smoke.test.ts`. This check intends to exclude the live smoke, but its broad substring assertion also catches the new offline test. Merge B does not correct test expectations.
- **M-F3 (url-serving):** `validate-handoff-schema.test.ts:1937` reports workspace artifact-root binding inventory drift. The new URL-smoke manifest adds `validation/url-smoke.inputs.optional.network_root`, `validation/url-smoke.inputs.variants[deploy_mode=pitch].pitch_root`, and `validation/url-smoke.inputs.variants[deploy_mode=satellite].site_root` absent from the reviewed inventory.
- **M-F4 (purchase-facts):** `validate-handoff-schema.test.ts:2047` reports `New runner input reads undeclared by the owning skill manifest: .claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The new validator reads `spec.inputs.purchase_facts` and triggers the runner input scanner.

Source inspection evidence: `check merge-red-cause: 0 implementation/check-merge-red-cause-1792327381497-3565828.log`. Holder brief, design, plan, implementation report and both reviews read. Completion-owner briefs and epic sibling briefs gathered before any possible push. No advisory Nits. No resources created or retained.

Routing the applied stack through `akrogon phase url-serving check.fix --slot B --attempt 51291c0d-78ee-47aa-bab0-239ec5740669` as required for a red stack with members. The command owns restoring the holder and restarting its turn alone. No broadcast is due because no completion occurred.

Observed phase result: command exited 0 and printed `stack red; holder turn restarts alone`. This attempt ended without a push. The holder remains queued for a fresh merge turn alone.


## 2026-10-18 — memberless merge attempt 6c936ae4-b1d2-430d-bc5d-42216ef281e1

Verdict: red, hand back to A. Tested head `9c01dab80e101b4fe56906bcd6a28167ab68ca77`; built-on / rebase target `975f25d9c747f3dc9dacfeaf6d582ffc51879960` (`origin/main`). No members. Clean worktree at the supplied top. No rebase, code edit, commit, live action or push performed.

Re-read skill, brief, design, plan, implementation report and reviews. `akrogon verify --attempt 6c936ae4-b1d2-430d-bc5d-42216ef281e1` failed: `verify setup: 0 implementation/check-setup-1792327453411-3576774.log`; `verify verify: 1 implementation/check-verify-1792327529785-3576774.log`; `verify merge 9c01dab80e101b4fe56906bcd6a28167ab68ca77: red`. Exact failing configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the required-check log using `akrogon log`. `framework:verify:fast` stopped at `hooks:selftest`: 4276 pass, 2 fail across 287 files. Both failures have direct causes in this leaf, so an unchanged-head retry or known-red comparison does not apply.

- **M-F2 confirmed:** `.claude/hooks/tests/prereq-fails.test.ts:142` asserts `expect(cmd).not.toContain('smoke')`, but the suite now includes the offline `url-smoke.test.ts`. Output: `Expected to not contain: "smoke"`, received the explicit Pages test command ending in `url-smoke.test.ts`. The surrounding test intends to exclude `smoke/real-cloudflare.test.ts` and include every other test. A must correct the overly broad assertion to preserve that functional boundary without removing the new offline test from coverage. Cite brief criteria 3–5 and the real suite command in the Test-Change trailer.
- **M-F3 confirmed:** `.claude/hooks/tests/validate-handoff-schema.test.ts:1937` reports `Workspace artifact-root manifest bindings should match the reviewed semantic sweep`. The received set adds the new URL-smoke manifest's `inputs.optional.network_root`, `inputs.variants[deploy_mode=pitch].pitch_root`, and `inputs.variants[deploy_mode=satellite].site_root`. A must review those declarations against the subroutine's actual inputs and update the inventory to the justified declarations, citing the new manifest and brief in the Test-Change trailer. Do not remove the workspace-root validation or blindly relax its assertion.

Source inspection: `check memberless-cause: 0 implementation/check-memberless-cause-1792327458440-3577971.log`, read back with `akrogon log`. M-F1 and M-F4 belonged to members and do not recur on this top.

The merge skill prohibits test expectation correction by B. These two fixes therefore go to A through `check.fix`, rather than an in-place mechanical repair. No advisory Nits or operator blockers. No resources created or retained. No completion broadcast is due.

Observed phase result: `akrogon phase url-serving check.fix --slot B --attempt 6c936ae4-b1d2-430d-bc5d-42216ef281e1` printed `moved check.fix`. Slot A owns M-F2/M-F3 repair. No push occurred.


## 2026-10-18 — check.review after memberless merge repair

Verdict: **ready**. Base `975f25d9c747f3dc9dacfeaf6d582ffc51879960`; prior merge-reviewed head `9c01dab80e101b4fe56906bcd6a28167ab68ca77`; reviewed repaired head `1eb96a8346f49cfab8ed586df64875b681d5c76e`. Worktree clean. No new findings, Nits or operator actions.

Reviewed only `9c01dab80..1eb96a834`: one commit changing two hook test files. Independently computed `git range-diff 975f25d9..9c01dab80 975f25d9..1eb96a834`; all six earlier commits are unchanged and the repair is the sole addition. No refresh changes or conflict resolutions. Evidence: `check repair-diff: 0 implementation/check-repair-diff-1792327807952-3791025.log`, read back with `akrogon log`.

- **M-F2 closed:** narrowing the broad `smoke` substring assertion to `smoke/` preserves the exclusion of the live smoke directory. The existing explicit `smoke/real-cloudflare.test.ts` exclusion, directory-runner checks and per-file inclusion loop remain. The new offline URL smoke stays in the suite. This corrects the stale expectation against the actual command required for brief criteria 3–5.
- **M-F3 closed:** the inventory adds exactly the three workspace-artifact-root bindings present in the URL-smoke manifest: optional network_root, pitch pitch_root and satellite site_root. Reviewed against the live manifest and adjacent sibling declarations. The vocabulary checks and exact inventory comparison remain intact.

Accepted both `Test-Change` trailers on `1eb96a834`: `.claude/hooks/tests/prereq-fails.test.ts` cites brief criteria 3–5 and the real offline suite command; `.claude/hooks/tests/validate-handoff-schema.test.ts` cites the new manifest and its root declarations. Both changed paths match the installed `src/test-files.ts` rule. No test is skipped, filtered out or disabled. No product code, helper, fixture, lockfile or done-criterion input changed, so earlier criterion evidence remains applicable. No documented product behavior changed. Opened the reference index, hooks AREA and the URL-smoke catalog page. No AREA or lesson file changed. No reusable Nit held by B.

The report includes the rejected command, rejected base/head, reproducing command with arguments and its red result, unchanged rerun base, repaired head and green result. Read both proof logs with `akrogon log`:

- `implementation/check-merge-repro2-1792327704046-3665159.log`: 293 pass, 2 fail on the rejected head. The named failures reproduce M-F2/M-F3.
- `implementation/check-merge-repair-green-1792327726539-3684987.log`: 295 pass, 0 fail on the repaired head, including both formerly failing cases. The recorded reproducer is `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/prereq-fails.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`.
- `implementation/check-cheap-1792327770851-3699833.log`: required `akrogon verify` cheap check green on committed head `1eb96a834`, following both test changes. Read back the log. No additional run is needed for unchanged content. Full merge checks remain with the merge seat.

All earlier behavior/proof findings remain closed. M-F2/M-F3 are closed by this repair. Request `merge` with verdict `ready`.
