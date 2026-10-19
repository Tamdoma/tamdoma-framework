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


## 2026-10-18 — stacked merge attempt f15242f5-5f96-493e-86e7-a4a51c5327ec

Verdict: stack red. Built-on / rebase target `e074c1a1a02c099c5af401bd26d2c31df2ad8341`; tested head `207a04dff7727982a939aafa07f48665d4a447ea`. Members: frozen-assignment, cadence-ideation, launch-recovery, neutral-identities. Worktree clean at the supplied top. Read the holder brief, design, plan, report and reviews plus completion-owner and epic sibling briefs. No fetch, rebase, repair commit or push performed.

`akrogon verify --attempt f15242f5-5f96-493e-86e7-a4a51c5327ec` completed red. Setup: `verify setup: 0 implementation/check-setup-1792349533860-3146813.log`. Required merge command: `verify verify: 1 implementation/check-verify-1792350283792-3146813.log`; `verify merge 207a04dff7727982a939aafa07f48665d4a447ea: red`. Exact failing configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read its log through `akrogon log`, including the named failures and failing output. The fast checks completed; `framework:verify:core` failed in multiple groups. The stack has direct causal changes, so no unchanged-head retry or known-red comparison is warranted for this rejected stack.

- **M-F5 — shared fixture route drift:** the stack re-records fixture-network content/dist (`69a651505`, `f57c4821b`), removing both routes hardcoded by the holder's negative smoke cases. `test:cf-pages-deploy`: 155 pass, 2 fail. The redirect case targets `/custom-shower-systems-and-body-sprays/pie-allen`, which is no longer emitted, so the expected halt never happens. The canonical case reads absent `dist/products-we-use/index.html` and fails ENOENT. Both paths are absent in the tested git tree. This is an integration failure against brief criterion 4, not evidence the smoke's production redirect policy is wrong. Source: `check stack-route-history: 0 implementation/check-stack-route-history-1792350356119-3481602.log` and the kept verify log.
- **M-F6 — deployment parser expectation drift:** `test:cf-workers-deploy` has 526 pass, 1 fail, `listDeployments parses the recorded real deployments response` (`deploy-core.test.ts:8000`). The launch-recovery diff now retains deployment `versions`, but this existing expected object omits the new returned list. Actual adds `versions: [{ percentage: 100, version_id: "048db193-db7f-4489-b50d-08e2c2ae40da" }]`. The stack touches the parser and changes its mapped output directly. No expectation correction is allowed on a stacked merge top.
- **M-F7 — other shared fixture integration failures:** `test:render-satellite` reports 15 failing cases across run-render-sites, operator-photos, favicon and site-nav, including site-2 audit `position_mismatch` at `/leak-detection-services`; `test:satellite-fixture-network` fails its per-site audit with `route_page_missing` at `/plumbing-service-contracts`; `test:renderer-expectations` reports hash mismatches from 1.0.0 through 1.8.0; `test:satellite-network` fails `fixture-network-bookstore > same seed and config select identical cells and identities`; `test:satellite-network-plan` fails its plumbing baseline comparison; `test:satellite-anatomy` fails the page-records chain and the combined shortage case (`need 39` expected, actual `have 12 need 46`). The stack changes shared fixture config, content, dist, renderer expectations and related setup. The full log preserves all individual failures for the next isolated turns. Their separate root causes are not claimed resolved here.

The log also reports remote-image's build-network assertion (`CONNECT cdn.shopify.com:443`); this is not needed to judge this stack red, whose direct route/parser incompatibilities are already established. No unrelated repair attempted.

Supporting inspection: `check stack-red-attribution: 0 implementation/check-stack-red-attribution-1792350346822-3481147.log` shows the changed listDeployments projection; `check stack-red-fixtures: 0 implementation/check-stack-red-fixtures-1792350336728-3480635.log` shows the smoke fixture dependency and stack fixture changes. No advisory Nits or operator blockers. No live resources created or retained. No completion or broadcast occurred.

Route through `akrogon phase url-serving check.fix --slot B --attempt f15242f5-5f96-493e-86e7-a4a51c5327ec` under the stacked-red rule. The controller owns restoring the holder and restarting it alone.

Observed phase result: command exited 0 and printed `stack red; holder turn restarts alone`. No push occurred. This attempt ends; the next holder merge turn is isolated.


## 2026-10-18 — isolated merge attempt 2d4cd56c-756e-43d3-b6ed-be7f026f6ed2

Verdict: red, M-F5 confirmed without members. Built-on / rebase target `e074c1a1a02c099c5af401bd26d2c31df2ad8341`; tested head `7fabfe02fbd52fa5f8f2c6b9a6206a1aa793223a`. Worktree clean at the supplied top. No fetch, rebase, repair commit, live mutation or push performed. Re-read the skill, brief, design, plan, report and reviews and gathered all satellite-deploy-truth completion-owner briefs.

Ran `akrogon verify --attempt 2d4cd56c-756e-43d3-b6ed-be7f026f6ed2`: setup passed (`verify setup: 0 implementation/check-setup-1792350425387-3487744.log`); required merge command failed (`implementation/check-verify-1792351176614-3487744.log`, exit 1); `verify merge 7fabfe02fbd52fa5f8f2c6b9a6206a1aa793223a: red`. Exact configured failing command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the kept check log with `akrogon log`. Fast checks completed; core fails in `test:cf-pages-deploy`, with 155 pass and 2 fail across 11 files:

- Redirect case (`url-smoke.test.ts:111–116`): the hardcoded `/custom-shower-systems-and-body-sprays/pie-allen` is not emitted by the current fixture, so its 307 override is never exercised. Output: `error: expected the smoke to halt`.
- Canonical case (`url-smoke.test.ts:126–128`): the hardcoded `products-we-use/index.html` is absent from the copied fixture. Output: `ENOENT: no such file or directory, open .../url-smoke-canonical-.../dist/products-we-use/index.html`.

**M-F5 remains open:** these tests were added by this leaf and are now incompatible with the fixture at the current base. The prior stacked run exposed this interaction, but isolating the holder does not remove it. This directly blocks the required merge check and the criterion-4 negative proofs. No unchanged-head retry or known-red comparison applies: the added tests and their hardcoded paths are the direct cause. The production smoke's coverage and real HTTP serving-emulation cases pass; no production defect is inferred from these stale test targets.

Hand to A: repair both negative cases against the real emitted fixture. Prefer selecting an actual emitted indexable page from the copied dist over substituting another incidental fixed slug. Keep the redirect, URL/status and canonical-mismatch failure assertions. Prove the targets exist and the canonical substitution actually changes the chosen page, so either negative control cannot silently miss its input. Record the rejected base/head above, reproducing command and arguments red on this head, rerun base/head and green result in `implementation/report.md`, with justified `Test-Change` trailers. The existing runner and helpers can exercise both cases, so no new machinery or live action is required.

M-F6 and the earlier stacked renderer/planning failures do not recur as failing tests on this isolated run. The log includes negative-control diagnostics in other suites; they are not treated as extra defects without their runner failing. The actionable rejection is the two Pages smoke tests above.

Evidence: `check isolated-route-cause: 0 implementation/check-isolated-route-cause-1792351194451-3813448.log` shows both fixed paths and the scoped diff. No advisory Nits or operator blockers. No resources created or retained. No completion broadcast due.

The merge skill prohibits B from correcting test expectations at merge. Route to A through `akrogon phase url-serving check.fix --slot B --attempt 2d4cd56c-756e-43d3-b6ed-be7f026f6ed2`.

Observed phase result: command exited 0 and printed `moved check.fix`. A owns M-F5 test repair. No push occurred.


## 2026-10-18 — check.review after M-F5 repair

Verdict: **ready**. Base `e074c1a1a02c099c5af401bd26d2c31df2ad8341`; prior rebased merge-reviewed head `7fabfe02fbd52fa5f8f2c6b9a6206a1aa793223a`; repaired reviewed head `0f4cf87f44024b980fc7769d4be29afc17f021b0`. Worktree clean. No new findings, Nits or operator actions.

Independently computed `git range-diff e074c1a1..7fabfe02f e074c1a1..0f4cf87f`: all seven earlier commits are unchanged, with only the M-F5 test repair added. Reviewed only that repair, excluding main's re-recorded fixtures. Evidence: `check mf5-repair-diff: 0 implementation/check-mf5-repair-diff-1792351327595-3873256.log`, read back with `akrogon log`.

**M-F5 closed.** Both negative cases now reuse `expectedRoutes` to select a page that actually exists and has its emitted self-canonical link. Failure to find one throws. The redirect case overrides that real route and retains URL, 307 and halt-code assertions. The canonical case reads the same existing page, changes its canonical and asserts changed bytes before calling the production smoke. The original mismatch/halt assertions remain. This removes dependence on fixture slugs without weakening the criterion-4 controls or altering production behavior. The current passing cases also prove the selected page is reached by the production smoke.

Accepted the `Test-Change` trailer for `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` on `0f4cf87f`: it cites the actual re-recorded fixture and rejected merge as the source for changing the stale test targets, while preserving the acceptance assertions. No test skip, filter, runner change, helper outside this file, product file or lockfile changed. Earlier criterion evidence for unaffected inputs remains valid. Opened the reference index and URL-smoke catalog page; no documented behavior changed. No AREA or lesson file changed. No reusable Nit held by B.

The implementation report records the rejected merge command/log, rejected base/head, the reproducing file command and arguments, the two failures on that rejected head, the refresh mapping and rerun base/head plus green result. Read back both the rejected merge log and final repaired proof:

- `implementation/check-verify-1792351176614-3487744.log`: the actual merge run on rejected head names both negative cases, with `expected the smoke to halt` and canonical-file ENOENT. This is the kept red evidence for the recorded reproducer `bun test ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`.
- `implementation/check-mf5-repair-green-1792351264357-3821672.log`: 5 pass, 0 fail on repaired head, including coverage, both negative cases, empty set and real serving emulation. It follows the latest test/helper changes.
- `implementation/check-cheap-1792351301034-3823557.log`: required `akrogon verify` cheap check green on committed head `0f4cf87f`, read back. Full merge verification remains with the merge seat.

No check rerun was needed during re-review because the final committed repair already has current passing evidence. Prior behavior/proof findings and M-F2/M-F3 remain closed. Request `merge` with verdict `ready`.


## 2026-10-19 — stacked merge attempt 606cf6a6-65ee-46d3-b4ff-181e80195738

Verdict: checks green, merge refused for member test citations. Built-on `8b7e0943951e004fee6267595cab71469833ee27`; tested top `cd94814b60e67e3a0cc96f96f0339a471089054f`. Member: launch-recovery. Clean worktree at the supplied top. Read the current skill, brief, design, plan, report and reviews, and gathered every satellite-deploy-truth and emdash-launch completion-owner brief. No fetch, rebase, code edit, commit, live mutation or push performed.

`akrogon verify --attempt 606cf6a6-65ee-46d3-b4ff-181e80195738` completed green. Receipt `8daae6ff-a53e-4865-be64-fc2cfa580049`, scope merge, tree `dff5892e8f3311a7118846f41d3e8a3a316682a5`, setup 0, command `bun run framework:verify` exit 0. Setup log `implementation/check-setup-1792363963961-882074.log`; merge log `implementation/check-verify-1792364710226-882074.log`. Read back the merge log with `akrogon log`. Receipt checked independently from the registered repository's verification records: `check merge-current-receipt: 0 implementation/check-merge-current-receipt-1792364783789-1215113.log`, read back with `akrogon log`. No required or advisory test failure. M-F5 no longer fails.

**M-F8 — launch-recovery lacks two required Test-Change citations.** Ran `akrogon phase url-serving merged --slot B --check --attempt 606cf6a6-65ee-46d3-b4ff-181e80195738`; exit 1, before push. The command refused:

```text
Changed test files need a citation:
Test-Change: .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts <source and reason>
Test-Change: .claude/skills/dev-build-emdash/test/placeholder-worker.test.ts <source and reason>
```

The command requires each citation in a final commit trailer block and permits a later empty commit. This is a required merge-contract failure, not a failed test or an inferred product defect. No commit is permitted on a stack top carrying members. Per the skill's explicit trailer-refusal rule for stacks, route through `akrogon phase url-serving check.fix --slot B --attempt 606cf6a6-65ee-46d3-b4ff-181e80195738` and end this attempt. The controller owns restoring the holder and restarting it alone. The member needs source-backed citations in its own later pass.

No advisory Nits or operator blockers. No resources created or retained. No issue/epic completion occurred, so no broadcast is due.

Observed phase result: command exited 0 and printed `stack red; holder turn restarts alone`. This describes the controller route after the citation refusal; test verification itself was green. Nothing pushed.


## 2026-10-19 — isolated merge attempt 6073aa4c-4923-41c2-a017-ff72ab0f8eb8

Verdict: green, validated for push. Built-on `8b7e0943951e004fee6267595cab71469833ee27`; tested top `ea0d8a055769cb0e28af9056858bcfbcfca0b57c`. No members. Worktree clean. Re-read the merge skill, brief, design, plan, report and reviews, plus all satellite-deploy-truth completion-owner briefs. No fetch, rebase, code edit, repair commit or live mutation performed.

`akrogon verify --attempt 6073aa4c-4923-41c2-a017-ff72ab0f8eb8` exited 0. Setup: `verify setup: 0 implementation/check-setup-1792364840931-1220782.log`. Required merge check: `verify verify: 0 implementation/check-verify-1792365585419-1220782.log`; `verify merge ea0d8a055769cb0e28af9056858bcfbcfca0b57c: green`. Read the kept check log with `akrogon log`. No required or advisory failure.

`akrogon phase url-serving merged --slot B --check --attempt 6073aa4c-4923-41c2-a017-ff72ab0f8eb8` exited 0, printed `ok`. Green receipt and test-change citations accepted. The launch-recovery citation refusal from the previous stack does not apply to this memberless top. No Nits, operator blockers or created/retained live resources. Proceeding through the controller-owned push and completion move.

Observed merge result: `moved merged`, `epic complete satellite-deploy-truth`. The controller reported checkout pending because the registered checkout has an overlapping uncommitted `learnings/LESSONS.md` edit and is 181 commits behind origin/main. The merge remains complete; that unrelated edit was not changed.
