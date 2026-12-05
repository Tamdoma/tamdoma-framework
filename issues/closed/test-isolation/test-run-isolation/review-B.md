# Review B: test-run-isolation

Date: 2026-12-02. Phase: check.review. Verdict: **fix**.

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`.
Reviewed head: `f95cdf5818c37e84a97a1a60fc9168608b5bd250`.
Reviewed tree: `c4f4c5750f3a9126b2234b033b3cf60910ab9e0f`.

Read the brief, design, plan, implementation report, affected source and proof files, reference index, hooks AREA and testing guide. Reviewed the whole initial diff independently. No peer review read. No code edits or commits in this pass.

## Fixes

### F1: Re-exec kills browser cleanup helpers before their work finishes

Location: `.claude/hooks/tests/harness/spec-sandbox-preload.ts:29`.

Real source: the repository's existing `browser-owner.test.ts` cases launch real headless Chromium and deliberately kill or exit their owner lanes while the test runner remains alive. The detached reaper must survive that owner long enough to terminate the browser and remove its runtime directory. The first case also keeps a second browser owner alive to verify independent cleanup. These are existing real browser integration tests, not handcrafted inputs.

Trace: a plain root `bun test` now enters the preload's re-exec with `--no-orphans`. When the test kills an owner lane, Bun kills its detached reaper immediately, during the test. The browser-owner tests then wait for runtime directories that no surviving helper will remove. The implementation report records the same causal probe: reaper alive before lane kill, dead 1.5 seconds after it.

Consequence today: the planned plain multi-file invocation of `run-with-root-state-guard.test.ts` and `browser-owner.test.ts` fails three existing tests and leaves runtime directories until test teardown. Its kept run ends normally with **50 pass / 3 fail**, after **373.31 seconds**. The same browser-owner file under explicit `--isolate`, which skips the new re-exec, passes **5 / 0** in **14.57 seconds**. The configured cheap check also passes those browser tests because its script explicitly supplies `--isolate`.

Evidence, read with `akrogon log` from `implementation/`:

- `check obs3-detached-multifile: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-obs3-detached-multifile-1796215927916-2532281.log`.
- `check obs3-browser-isolate-only: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-obs3-browser-isolate-only-1796216821695-2665825.log`.

Short failing excerpt: `runtime dir ... still present after 120000ms; live reapers: 0`.

Contract hit: design Q1-c explicitly requires that the three detached-child sites pass under re-exec. Its accepted rationale concerns a child outliving the **run**, while this helper only needs to outlive its owner **during the still-running test**. The brief's alternative observation statement says killed **at run end**. Neither statement accepts killing required cleanup mid-test. Calling the suites observations does not remove this concrete regression, and a green scripted lane does not prove the changed plain invocation.

Required outcome: preserve these existing owner-death cleanup cases under the plain invocation while retaining criterion 2c's guarantee that no test runner survives killing the outer runner. If that requires changing a locked design decision, route the decision through A rather than treating the failure as accepted residue. Use the existing browser-owner cases as acceptance evidence. The report's claim that its fallback covers this behavior must be corrected with the repair or an authorized decision change.

## Verification assessment

Reused kept evidence because the reviewed head has exactly the same tree as the verified `7c9bb7657be74257f209aa8c783b12c6319ad3bf`. The final commit only supplies a trailer. No paid launches or covered operations ran during review. No fresh suite was necessary to establish F1.

All paths below are under the leaf's `implementation/` directory and were read using `akrogon log`:

| Criterion | Kept evidence | Assessment |
|---|---|---|
| 1: fresh state in both file orders | `check-crit1-final-1796220696005-700362.log`, exit 0, 1 pass | Both orders exercised by the unchanged proof. Corrected proof also shown red on the unfixed preload in `check-crit1-red-after-correction-1796215462943-2508452.log`. |
| 2: status, filter, kill, explicit modes, plain script | `check-crit2-final2-1796220711406-700477.log`, exit 0, 8 pass | Planned cases execute. Kill proof observes the rerun before killing the outer runner. |
| 3: git ceiling | `check-crit3-final2-1796220711578-701600.log`, exit 0, 1 pass | Both control and in-worktree TMPDIR arms execute. Read the red planning log `check-crit3-git-ceiling-1796210427448-4179052.log`, where git incorrectly succeeds. |
| 4: six disposal sites and green worker run | `check-crit4-final2-1796220715561-701719.log`, exit 0, 7 pass | Six injected throws and the real green-run count are covered. The later lint-only S3 edit is separately covered by `check-repair-probe-emdash-1796220796002-737378.log`, exit 0, 1 pass. Read representative original red logs for the three-root green leak and the slowFixture throw. |
| 5: exit-handler comment | Direct source read | Correctly states node/plain Bun scope and exclusion of bun test. |

The report overstates the chronology when it calls every `*-final*` run a run on committed `7c9bb7657b`: those runs precede the lint repair. This does not leave a proof gap because the later S3-only probe covers the only subsequently changed proof input. No proof file or helper changed after those runs.

Configured checks: `issues/verify-runs.jsonl` records run `50ea54b7-297a-4156-8b14-f359bf785a38`, base above, SHA `7c9bb7657b`, tree equal to the reviewed head, setup 0 and cheap 0. Read `check-cheap-1796220844097-738658.log`; its browser-owner lane passes with the explicit isolation flags. The earlier leaf-caused lint failure was repaired, and the clean receipt covers that repair. No known-red cover was used. No planned test or runner configuration was skipped, filtered away, or disabled by the implementation diff.

The report records all five requested observations. F1 is the material defect exposed by the detached-child observation. Timing and TMPDIR corrections in the report do not change acceptance scope.

## Test-Change trailers

Listed from `d26110e93704474a205e8c2e7d4213433b8c2ebc..HEAD` and checked against the path rule in installed `src/test-files.ts`:

| Commit | Exact trailer path | Cited source and judgment |
|---|---|---|
| `17fcd86c04` | `.claude/hooks/tests/test-run-isolation.test.ts` | Worker mismatch: module-top chdir remains visible in its own file. Accepted correction to cross-file criterion-1 proof. `check-u1-crit1-1796215179633-2425422.log` shows the old assertion failing despite isolation. Corrected proof is red on the unfixed preload and green after. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | Design Q3-a / #987. Root disposal restructure, existing assertions retained. Accepted. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` | Design Q3-a / #987. Protected module boot, existing assertions retained. Accepted. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` | Design Q3-a / #987. Protected require and boot, existing assertions retained. Accepted. |
| `bc7c915794` | `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | Design Q3-a / #987. Protected boot and root drain after workers stop, existing assertions retained. Accepted. |
| `bc7c915794` | `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` | Design Q3-a / #987. Dispose on config-edit throw, existing assertions retained. Accepted. |
| `7c9bb7657b` | `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | Leaf lint repair. Split assignment expressions into statements, no expectation change. Later unchanged S3 proof passes. Accepted. |
| `f95cdf5818` | `.claude/hooks/tests/harness/spec-sandbox-preload.ts` | Design Q1-c/Q2-b. Trailer supplies the citation for the earlier product-harness edit in a test-matched path. Correct citation and coverage, subject to F1's behavioral finding. |

The four new proof/helper paths were added during planning, before product changes. No existing regression assertion was deleted or widened. The library comment path is outside the test-file path rule.

## Documentation and remaining findings

No documented behavior changed in the existing hooks AREA usage claims. The root preload remains the sandbox entry point and root invocation remains required. No AREA file changed, and no lesson line was removed. No additional blocking findings or Nits. No operator-only action is required for this review.

## check.repair — 2026-12-02

Head remains `f95cdf5818c37e84a97a1a60fc9168608b5bd250`, with a clean worktree. Re-read both initial reviews, brief, design, plan, implementation report and skill references. A records no Fixes. B's F1 is the only Fix to route. A's N1 describes the same mid-run reaper death but defers it; F1 remains blocking for the concrete existing integration failure and the contradicted Q1-c requirement documented above. A's remaining Nits receive no repair work.

### Handed to A

- **F1 — locked design decision / recorded choice exception.** Q1-c expressly locks `--no-orphans` while requiring the detached-child sites to pass under re-exec. The kept real browser run contradicts that choice's stated compatibility premise. A must weigh that evidence and resolve the conflict, preserving the brief's outer-runner kill guarantee. Dropping the flag without replacing that guarantee, bypassing re-exec for these files, or relaxing the existing browser cleanup assertions does not satisfy F1. The unchanged browser-owner cases provide the real integration acceptance boundary; any replacement runner-kill mechanism also needs current criterion-2c proof, whose present witness is tied to `--no-orphans`. This is not a missing-machinery or operator-access stop.

No Fix repaired by B, no commits, no code or test changes, no live operations and no paid launches. Existing evidence remains applicable to the unchanged head. No verification run for this handoff, as the check.repair rule requires none for a `check.fix` move. Requested destination: `check.fix`, slot A.

## check.review re-check — 2026-12-02, round 1

Verdict: **fix**. F1 resolved. New repair findings: F2 and F3 below.

Prior reviewed base/head: `d26110e93704474a205e8c2e7d4213433b8c2ebc` / `f95cdf5818c37e84a97a1a60fc9168608b5bd250`.
Handed-off base/head: `f9ecb3e6ba38990ae8cc820eca295789b5089093` / `e836573aa5d6505f46e3420391affae64e6e9bd2`.

Computed the required range-diff myself: `check b-recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-recheck-range-1796229672417-241601.log`, read with `akrogon log`. All eight original commits are equivalent after rebase. Only `1267df5e5a` (witness/helper correction) and `e836573aa5` (supervisor implementation) are added. Reviewed their three changed paths. No main commits or unrelated original changes re-reviewed. Worktree clean.

### F1 resolution

The recorded choice was redone using the observed mid-run reaper death as new evidence. The replacement removes `--no-orphans` and preserves isolation. Read `check-u5-browser-owner-f1-1796229148144-193741.log`: the three previously failing, unchanged real browser cases pass under the plain invocation, 3 pass / 0 fail in 13.29 seconds. Browser-owner files did not change across the clean rebase. This resolves F1's named harm. F2 concerns a different guarantee lost by the replacement.

### F2: Supervisor leaves nested test runners alive after outer death

Location: `.claude/hooks/tests/harness/spec-sandbox-preload.ts:50`, introduced by `e836573aa5`.

Criterion hit: brief 2c, **“Killing the outer runner leaves no test runner process alive.”** The watcher kills only `$inner`. Any test runner started by that runner's test files is a deeper descendant and survives. Removing `--no-orphans` removes the former descendant cleanup. This is not a request to kill the browser's cleanup helper during its owner's death.

Real source: existing repo tests start nested `bun test` processes. Examples: `.claude/hooks/tests/test-run-isolation.test.ts:184` starts a slow child runner, and `.claude/hooks/tests/scratch-root-inventory.test.ts:537` runs the real coverage-fixture test driver through `spawnSync`. A seat can cancel the plain outer run while one of these nested runners is active. The scope of criterion 2c also directly names the failing outcome, so its proof does not depend on a production incident.

Ran the representative nested-runner scenario against the real root preload. A scratch parent test starts a child `bun test --isolate`, the child announces its actual PID from inside its running test, and the probe kills the top-level outer runner. Two seconds after the outer has exited, the nested Bun test runner is still alive. The probe observes the exact PID through a Linux pidfd, rather than a path-filtered scan, and then kills that exact spawned process in `finally`.

Evidence: `check b-nested-runner: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-nested-runner-1796229786292-244010.log`, read back with `akrogon log`. Short excerpt: `nested_runners_alive_two_seconds_after_outer_exit [244102]`. The logged command line is `/usr/bin/bun test --isolate .../slow.test.ts`. Exact-PID cleanup completed, and a subsequent read confirmed that process is no longer live and the scratch directory is absent. No other leaf's processes were stopped.

The checked command's complete source is retained in `implementation/b-nested-runner-proof.sh`. It includes the required locked dependency setup. Replay through `akrogon run-check --name nested-runner-proof -- sh <leaf>/implementation/b-nested-runner-proof.sh`.

Required outcome: no descendant test runner survives killing the outer runner, while the unchanged browser-owner cases still pass during normal execution. Add acceptance coverage for the nested case using the existing child-runner proof boundary. The current single-slow-file kill test accepts this broken implementation because it exercises only the immediate inner runner. The report's exclusion of orphaned `--test-worker` descendants based on missing scratch paths is likewise not an exception in the brief: absence from a path-filtered scan is not process death. The repaired behavior and the proof accepting it need to travel together under the repair split.

### F3: Supervisor repair lacks its required Test-Change trailer

Source: `e836573aa5` modifies the existing `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, a `tests`-segment path covered by `src/test-files.ts`. Its message has no `Test-Change:` trailer and no later commit supplies one. The earlier `d1ee27ccfd` trailer predates this edit and cites the original Q1-c/Q2-b implementation, not the supervisor repair.

Consequence today: the repair's machine-readable test-path citation is absent. This violates implement-issue's “Tests are locked after planning” rule that every commit changing an existing matched path has a trailer, allowing a later trailer-only empty commit. The descriptive commit body does identify F1, so supplying the missing trailer needs no new behavioral proof or source investigation. Add the exact preload path with F1 and the supervisor repair as source and reason. This finding concerns the required literal trailer consumed by lifecycle tooling, not editorial wording.

### Evidence and trailer assessment

Read with `akrogon log`: `check-fix-crit1-final2-1796229606607-237117.log` (1 pass), `check-fix-crit2-full-1796229555025-234216.log` (9 pass), `check-fix-crit3-final3-1796229606883-237242.log` (1 pass), and `check-fix-crit4-final3-1796229610989-237380.log` (7 pass). All exit 0 on the current repair inputs. They retain the planned cases and arguments. These green runs do not exercise F2's nested kill case.

The witness correction in `1267df5e5a` cites F1 on `.claude/hooks/tests/test-run-isolation.test.ts`, and cites the PID matcher change on `.claude/hooks/tests/harness/test-run-isolation-helpers.ts`. Both trailers are present and justified by replacing the removed command-line flag with a process-parent witness. Read the red `check-u5-crit2-kill-1796225822753-3308757.log`: the corrected test detects a surviving immediate runner in an intermediate broken implementation. The current full-file green run postdates the correction. The single-runner witness is accepted for its existing case, without treating it as proof of all descendants' absence. `e836573aa5` is subject to F3. Earlier rebased trailers remain as judged in the initial review.

Configured checks: receipt `baff33e2-dadf-4390-9c53-875b5e9dc529` in `issues/verify-runs.jsonl` records current SHA `e836573aa5d6505f46e3420391affae64e6e9bd2`, base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, setup 0 and cheap 0. Read the browser-owner summary and completion in `check-cheap-1796229532240-220393.log`. No planned case was deleted or disabled by the repair. No known-red cover was used. The new red proof has a direct cause in the repair, so no unrelated-red retry applies.

Existing hooks AREA usage claims remain true. No AREA or lesson file changed in the repair. The plan's new implementation note still describes an intermediate `pkill -9 -P` watchdog, while the report accurately describes the final supervisor. Keep that mechanism record aligned when repairing F2. No new Nit or operator-only action. No paid launch or external live operation in this review.

## check.repair — 2026-12-02, round 1 findings

Entry head: `e836573aa5d6505f46e3420391affae64e6e9bd2`, clean worktree. Re-read the current brief, design, plan, report, skill references and latest B re-check. F1 remains resolved. Routed F2 before any branch edit. F3 is a mechanical citation repair assigned to B.

### Handed to A

- **F2 — product code plus its acceptance proof.** The supervisor needs a code change, and the unchanged criterion-2c case does not catch deeper surviving runners. The red nested-runner diagnostic was written by B in this leaf, so it cannot be the unchanged proof that accepts B's own code repair. Hand the code and reproduction test together to A under the explicit repair split. Extend `.claude/hooks/tests/test-run-isolation.test.ts` using its existing child-runner tools, with `implementation/b-nested-runner-proof.sh` and `check-b-nested-runner-1796229786292-244010.log` as the recorded red scenario on the rejected head. Preserve F1's unchanged browser-owner acceptance cases. This is a proven product defect with existing proof tools, not missing machinery or another leaf's prerequisite. The earlier repair missed it by killing only `$inner` and testing only that immediate runner, while the report explicitly excluded deeper workers based on what its scan could see. A must inspect all runner descendants and keep the mechanism record accurate.

### F3 repair

Before: `e836573aa5` changes the existing test-matched preload path but has no `Test-Change:` trailer or later citation for that edit. Its commit body and F1 supply the real source. Repair: a later trailer-only empty commit citing that exact path and F1/F3, as expressly allowed by the lifecycle rule. No source, test, config or proof input changes.

Repaired in `0bcbb917131994050ea8146427e7014273d854fd`. Git's trailer parser now returns `.claude/hooks/tests/harness/spec-sandbox-preload.ts review-B F1/F3: e836573aa5 replaces --no-orphans with an isolated supervisor to preserve browser-owner cleanup, no existing test expectation changed`. No co-author trailer. Before and after trees are identical: `cea2be68d129be9f339d48dee0a2b9dc02ef838e`.

Evidence, both read back with `akrogon log`:

- `check b-f3-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f3-before-1796230006262-257542.log` — required preload citation absent on `e836573aa5`.
- `check b-f3-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f3-after-1796230015836-257801.log` — same citation check passes on `0bcbb91713`.

F3 resolved. F2 remains handed to A. No behavioral proof rerun or verify needed: only commit metadata changed, all product/proof inputs are unchanged, and this pass requests `check.fix`, not merge. No operator actions, paid launches, live external operations or temporary helpers created in this pass. Handoff base remains `f9ecb3e6ba38990ae8cc820eca295789b5089093`; handed-off head is `0bcbb917131994050ea8146427e7014273d854fd`.

## check.review re-check — 2026-12-02, round 2

Verdict: **fix**, solely the recurrent F3 citation defect. F1 and F2 resolved for their recorded scenarios.

Prior reviewed head: `e836573aa5d6505f46e3420391affae64e6e9bd2`. B's subsequent trailer repair/handoff head: `0bcbb917131994050ea8146427e7014273d854fd`. Current reviewed head: `3622c9e83511b115096b61bd71aa02795162a3b6`. Base remains `f9ecb3e6ba38990ae8cc820eca295789b5089093`. No branch refresh this round, so no rebased commits require a range-diff. Reviewed the two new commits and their two-path diff only. Worktree clean.

### F2 resolution and F1 preservation

`ca6aeee52e` adds one nested-runner reproduction before the product change. Read `check-crit2-nested-red-1796230321699-266710.log`: both readiness witnesses pass, then two nested Bun runners survive killing the outer runner. The red assertion is the required absence of runners, not a missing fixture or a failure to start the scenario. Existing test cases and expectations remain unchanged.

`3622c9e835` puts each supervisor in its own session and its inner runner in a separate process group. A surviving watcher observes its own outer's death and kills its inner's group. Nested plain invocations retain their own supervisors, so cleanup cascades rather than killing a nested watcher before it can act. Explicitly isolated nested runners share the containing group. The browser-owner reaper's detached group remains outside these sweeps. The new nested case and the original immediate-runner kill case pass in the current full proof file.

Independently replayed the exact original B diagnostic, unchanged, through its retained `implementation/b-nested-runner-proof.sh` with locked dependency setup. Result: `check b-f2-original-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f2-original-proof-1796231836782-340123.log`, read back with `akrogon log`. Short excerpt: `nested_runners_alive_two_seconds_after_outer_exit []`. This confirms the formerly surviving explicit-`--isolate` descendant dies as well as the new test's nested plain invocation. Probe-owned processes and scratch were cleaned. The temporary hc terminal was removed.

Read `check-f2-browser-owner-final-1796231707991-316228.log`: the three unchanged real browser owner-death cases pass under the plain invocation, 3 pass / 0 fail in 13.04 seconds. F1 stays resolved. No new behavioral Fix identified in the repair.

### F3 reopened: newest preload edit again lacks its own path citation

Actual source: `3622c9e835` changes only `.claude/hooks/tests/harness/spec-sandbox-preload.ts`. Its sole trailer instead names `.claude/hooks/tests/test-run-isolation.test.ts`. The preload is an existing `tests`-segment path under `src/test-files.ts`. No later commit cites the newest preload edit. `0bcbb91713` supplies provenance for the earlier supervisor implementation and predates this replacement, so it cannot cite this repair.

Consequence and contract are the same as F3 above: the required machine-readable citation for the current matched-path edit is absent. The commit body supplies its real source (F2), so repair needs only the permitted later trailer-only commit naming the preload and this cascading-supervisor change. The earlier fix was not wrong, but the new product commit reintroduced the same omission by citing the proof file instead of the file it changes.

Evidence: `check b-f3-round2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f3-round2-1796231866786-341139.log`, read back with `akrogon log`. Git's actual trailer parser returns only the test-file path, and the same exact-path citation check used in the prior F3 repair fails on `3622c9e835`. No behavioral test rerun is needed to repair commit metadata.

### Proof freshness, trailers and checks

Read the current kept proofs via `akrogon log`: `check-f2-crit1-1796231669888-314096.log` (1 pass), `check-f2-crit2-full-1796231687080-314229.log` (10 pass, including the added nested case), `check-f2-crit3-1796231687361-314945.log` (1 pass), `check-f2-crit4-1796231691302-315075.log` (7 pass), and `check-f2-nested-confirm-1796231760656-335631.log` (1 pass). All exit 0 after the latest test/helper and product changes. Planned cases, scope and assertions remain present. No proof-command correction or filter disabling a planned case. Criterion 5's library comment remains unchanged from the accepted read.

Trailer assessment for this repair: `ca6aeee52e` correctly cites F2 and criterion 2c for its added case at `.claude/hooks/tests/test-run-isolation.test.ts`. `3622c9e835` identifies F2 but names that same proof path rather than its changed preload path, subject to F3. Earlier trailers retain their prior assessment.

Configured receipt `990fbcfa-4785-40d9-8f51-b3a9cde61b90` records current SHA `3622c9e83511b115096b61bd71aa02795162a3b6`, tree `dfb007bbc1a8adaa77da805c77ca716fb99bf872`, base above, setup 0 and cheap 0. Read the completion and browser-owner summary in `check-cheap-1796231731933-321505.log`. No known-red cover used. The citation failure is caused by the new commit itself, so no unrelated-red retry applies.

No existing hooks AREA usage claim became stale, no AREA file changed, and no lesson line was removed. Plan implementation notes now record the implemented session/group cascade and supersede the intermediate mechanism. No reusable Nit, operator action, paid launch or external live operation in this review. Code and tests were not edited during review.

## check.repair — 2026-12-02, round 2 findings

Entry head: `3622c9e83511b115096b61bd71aa02795162a3b6`, clean worktree. Re-read the current leaf artifacts and skill references. F3 was the only open Fix, assigned to B as a mechanical citation repair. F1 and F2 retain the accepted current proof recorded above.

F3 repaired in trailer-only empty commit `8db219ee4b6b06c4abc6b573b2a798843cde317f`. The exact preload path now cites F2, recurrent F3 and `3622c9e835`'s cascading-supervisor mechanism. No co-author trailer. Before and after trees are identical: `dfb007bbc1a8adaa77da805c77ca716fb99bf872`. No source, test, config or proof input changed.

Why F3 recurred: `0bcbb91713` correctly cited the first supervisor repair, but the subsequent product commit changed the preload again and cited only the proof file. Checked every other applicable path rather than just adding the missing line: using the installed `src/test-files.ts` matcher, audited all six modified existing test paths and both newly added proof/helper paths edited after their initial addition. For each, the citation must occur on or after its latest edit. The two unchanged planning additions need no existing-test-change citation. Before this repair, only the preload was missing. Afterward, all eight applicable paths are covered. No new permanent checker or product code added.

Evidence, read back with `akrogon log`:

- `check b-f3-all-paths-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f3-all-paths-before-1796231978472-345412.log` — missing only `.claude/hooks/tests/harness/spec-sandbox-preload.ts` on `3622c9e835`.
- `check b-f3-all-paths-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-f3-all-paths-after-1796231990573-345782.log` — same audit reports `missing: []` on `8db219ee4b`.

Ran required `akrogon verify` on committed head `8db219ee4b`. It exited 0 with `reuse receipt 990fbcfa-4785-40d9-8f51-b3a9cde61b90 tree=dfb007bbc1a8adaa77da805c77ca716fb99bf872`. This is the previously reviewed green setup/cheap receipt for the identical code tree, not a fresh execution of the suites. Existing criterion proofs, the independent original F2 diagnostic and F1 browser acceptance remain current because all their inputs are unchanged. No `merge_checks` run by B.

All Fixes resolved. No Handed-to-A items, operator actions or reusable Nits remain. No paid launches or external live proofs in this repair. Worktree clean. Base remains `f9ecb3e6ba38990ae8cc820eca295789b5089093`; final head is `8db219ee4b6b06c4abc6b573b2a798843cde317f`. Requested destination: merge.

## check.repair — 2026-12-02, red merge exit

Merge-exit record: reason `red`, run `f211f30f-c651-400b-8bba-69c080795013`, rejected top `8db219ee4b6b06c4abc6b573b2a798843cde317f`. State supplies no `refusal`, `base` or `base_verdict` field. The recorded merge receipt supplies patch base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, attempt `5fd49750-804b-4d44-a9ca-f0fb8b158982`, setup 0 and `bun run framework:verify` exit 1. Current head remains the rejected top and the worktree is clean.

Read the failing contexts and completion in the merge run's kept `implementation/check-verify-1796232435903-347245.log` through `akrogon log`. Fixture installs fail while resolving `@babel/helper-string-parser@^7.29.17` and `@babel/helper-validator-identifier@^7.29.17`. The unchanged thin-build case fails at its own direct `spawnSync('bun', ['install'], ...)`, before any build or HTML assertion. Other logged lanes also report these dependency-resolution errors. The full command finishes with its own nonzero verdict, rather than a killed or incomplete run. The read-only bounded log excerpt initially closed its pipe early, which produced a separate `akrogon log` EPIPE diagnostic, not a failure of the original verify process.

Ran only the narrow failing unit, after locked dependency setup:

`akrogon run-check --name b-merge-red-thin-build -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-astro/test/thin-build.test.ts -t "the full member renders no thin root at all"'`

Result: `check b-merge-red-thin-build: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-merge-red-thin-build-1796232543030-741184.log`, read back with `akrogon log`. Setup passes. The one named test fails by its own verdict in 1.409 seconds. The failure now shows the specific unavailable resources: npm returns HTTP 404 for both `helper-validator-identifier-7.29.17.tgz` and `helper-string-parser-7.29.17.tgz`. No timeout, browser launch or paid model call was needed to establish this failure.

Judgment: **main-caused dependency failure, not leaf-caused or inconsistent** under the red-merge rule. The failing thin-build source, root package manifest and root lockfile are byte-unchanged from the patch base. The leaf changes no package requirement or installation behavior. Its only fixture-install library edit is a comment, and this failing case uses its own install call anyway. Explicit `--isolate` bypasses the new re-exec supervisor. The added git ceiling cannot cause a registry tarball HTTP 404. The red reproduces outside the land run on the unchanged head, with no cause in the leaf diff. No recorded base cover clears it.

Required next step: resolve the unavailable Babel 7.29.17 fixture-install dependencies on main or at the registry, then recover this leaf. No dependency pin, cache mutation or unrelated code fix belongs on this branch. No commit, Handed-to-A item, new leaf verify or full merge-suite rerun in this pass. All prior leaf Fixes remain resolved. The temporary hc proof terminal was removed. Stopping with `failed` for the uncovered main red as the skill requires.

## check.repair — 2026-12-02, recovered dependency blocker

Recovered entry state is `check.repair`, with the prior `merge_exit` cleared. Head remains `8db219ee4b6b06c4abc6b573b2a798843cde317f`, base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, worktree clean. Re-read the current leaf artifacts and prior red-merge judgment. All leaf Fixes remain resolved. No branch changes or new commits.

Replayed the previously failing thin-build unit with the same setup, test path and filter as the red rerun above. Current result: `check b-recovery-thin-build: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-recovery-thin-build-1796233095320-758443.log`, read back with `akrogon log`. One pass, no failures, 5 assertions, 2.38 seconds. The formerly failing install now completes and the HTML assertions execute.

Read the original merge log in full through a parser to identify failing test lanes and their error messages. Named test failures occur in `test:thin-build` and `test:emdash-conversion`, with the previously recorded Babel resolution failures. The separately logged hero-first-paint script install also has the same Babel resolution error. No new leaf-caused failure identified.

Confirmed the second failing install shape at its real boundary, after locked dependency setup:

`akrogon run-check --name b-recovery-static-parity -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/static-parity.test.ts -t "an always-slash static build converts keeping slashes, noindex and the real 404"'`

Result: `check b-recovery-static-parity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-b-recovery-static-parity-1796233166161-759485.log`, read back with `akrogon log`. One pass, no failures, 47 assertions, 45.27 seconds. The static rebuild, conversion and parity checks now complete. These two narrow greens clear the reproduced dependency blocker on the unchanged branch. They do not claim that every previously failed test or the full merge suite has been rerun. No pins, cache settings or registry configuration changed by B.

Ran required `akrogon verify` on the committed head. Exit 0: `reuse receipt 990fbcfa-4785-40d9-8f51-b3a9cde61b90 tree=dfb007bbc1a8adaa77da805c77ca716fb99bf872`. Prior criterion proofs and the F1/F2 acceptance evidence remain current on the identical code tree. Full `merge_checks` remain the command's responsibility.

Judgment: the previously reproduced external dependency failure is no longer present in the narrow reruns. No uncovered current main red, leaf Fix, Handed-to-A item, operator action or reusable Nit remains. Return the leaf unchanged to merge. Temporary hc proof/verify terminals removed. No paid launch or external write in this pass.
