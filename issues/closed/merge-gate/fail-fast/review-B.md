# Review B: fail-fast

Date: 2026-10-10. Phase: check.review. Debate: no, so no positions-B.md or rebuttal-B.md are expected.

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`.
Reviewed head: `137e23d6010935319b37ad557a12a97ed1098a52`.

Current verdict: ready. The resumed review below supersedes the earlier selftest blocker and failed disposition. No concrete defect found in the four-file implementation diff, and no Nits retained.

## Review evidence

Read brief.md, plan.md, design.md, implementation/report.md, the four-file diff, the guard implementation, contracts-verify traversal, run-test-changed selection, docs/reference-index.md, .claude/hooks/AREA.md, .claude/hooks/README.md and .claude/docs/validation.md. No AREA.md changed. No documented behavior claim needs updating: the reference index points to package.json for verification entry points, and the opened hook docs do not describe the old outer sequencing or stage reporting.

The public command retains one root-state guard. Its unquoted `bun run` segments preserve fast/core traversal and evidence collection. Only the outer composition changes, so internal sequential/parallel no-exit-on-error membership remains intact. The runner stops on red, preserves numeric status, records child signals, forwards trapped SIGTERM/SIGINT and re-raises after reporting. The red-child sentinel fixture proves guard detection still wins over the child's status.

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` (exit 0, no dependency changes), reran `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`: exit 0, 42 pass, 0 fail, 135 assertions, 2.09 seconds. These cover all four done-criteria, including both trapped signals and a child killed alone. This rerun verifies the changed CLI behavior and signal concern. No real core or merge check was run.

Reused the report's completed parity/contracts checks and its red-before/green-after evidence rather than repeating completed broad checks. The report's exit-2 deliberate break tests a result token expectation rather than breaking runner sequencing, but the recorded preimplementation run (10 failures followed by 42 passes) and the executable core-marker assertions provide functional regression evidence.

## Blocking check and base comparison

F1: `hooks:selftest` is a required check and remains red in the recorded completed runs. Actual source: the configured selftest run in nested framework issue worktrees. C8 hides the worktree's local ffmpeg package directories, then invokes the video intake CLI, whose `createRequire(import.meta.url)` can resolve installed packages from the ancestor checkout. The CLI returns 0 where C8 expects nonzero at `.claude/hooks/tests/video-intake-optimizer.test.ts:635`. Consequence today: the required selftest and hence verification gate fail independently of this leaf's stage-runner change. This hits the configured `selftest` check and the plan's whole-leaf-green requirement.

Completed leaf command: `bun run hooks:selftest`, after frozen installation, exit 1. Log: `implementation/ff-leaf-selftest.log`. Terminal result: 3497 pass, 1 fail, 232 files, 227.49 seconds. Failing name: `video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens`. Failure tail: `Expected: not 0` at the assertion above, followed by `error: script "hooks:selftest" exited with code 1`.

Completed detached-base command: the same `bun run hooks:selftest`, after frozen installation, at `5cb74c3c6002f12a5d463e5728dd5763cd828188`, exit 1. Log: `implementation/ff-base-selftest.log`. Terminal result: 3490 pass, 1 fail, 232 files, 189.71 seconds. Same failing name, same `Expected: not 0` at line 635, followed by `error: script "hooks:selftest" exited with code 1`. The report records equivalent nested-worktree conditions and removal of the detached checkout.

Both saved logs were inspected to their terminal results. `git diff BASE...HEAD --name-only` contains only the stage runner, the two verification test files and package.json. No touched file changes video intake or its missing-dependency scenario. The unchanged base failure therefore explains the leaf failure. Existing completed evidence is reused without another full suite/base run.

The missing-dependency expectation itself agrees with the optimizer's documented contract (a missing package must fail naming the dependency). The reproduction does not establish that this expectation should be changed or deleted, so the wrong-expectation repair exception is not invoked. The skill's red-on-base stop applies.

## Test-Change trailers

`45a9725a68d4f48d580f5e6962ca58e21c615fb4`:

- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts: updated the stays-wrapped literal to the staged body and added fixture tests for red-fast stop, red core lane coverage, green stage lines and the runner usage error; no existing expectation weakened beyond the cited new-body contract.`
- `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts: updated the framework public wrapper literal, reshaped the destructive fixture to a red fast stage child that also materializes the sentinel, and added detached-process-group SIGTERM/SIGINT tests plus a child-alone-kill test; no existing expectation weakened beyond the cited new-body contract.`

`137e23d6010935319b37ad557a12a97ed1098a52`:

- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts fail-fast design Taken 1a requires the outer-step assertions; updated the stays-wrapped literal to the staged body and added fixture tests for red-fast stop, red core lane coverage, green stage lines and the runner usage error; no existing expectation weakened beyond the new-body contract.`
- `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts fail-fast design Taken 1a and selector-lock 3a (guard still wraps the run, signal named); updated the framework wrapper literal, reshaped the destructive fixture to a red fast stage that materializes the sentinel, and added SIGTERM/SIGINT and child-alone-kill tests; no existing expectation weakened beyond the new-body contract.`

Both paths match src/test-files.ts. The follow-up commit supplies exact paths and concrete design sources for the initial trailers. The changed existing literals reflect Taken 1a, and the destructive fixture strengthens the red-child sentinel proof while retaining detection assertions. No existing regression test is removed.

## Phase result

Required action: `akrogon phase fail-fast failed --reason "bun run hooks:selftest red on base 5cb74c3c6002f12a5d463e5728dd5763cd828188; see review-B.md" --slot B`.

Actual result: `moved failed` (exit 0). No code changes or commits made during review.

## Resumed check.review, 2026-10-10

Base and reviewed head are unchanged. The plan, design, implementation report and four-file diff are unchanged. Reused the completed review, trailer assessment and focused proofs above.

F1 resolved by changed environmental conditions: `/home/ivan/Work/infra/tamdoma/framework/node_modules/ffmpeg-static` and `/home/ivan/Work/infra/tamdoma/framework/node_modules/ffprobe-static` are now absent. This removes the ancestor dependency resolution that caused the recorded C8 failure. The review did not remove or modify these packages.

Reran the configured selftest command for this specific concern: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`. Installation exited 0 with no dependency changes. Selftest exited 0: 3498 pass, 0 fail, 22963 assertions, 232 files, 183.00 seconds. C8 passes, and the suite includes all 42 focused stage/guard tests. Saved terminal output: `implementation/review-B-selftest.log`. The previous red logs remain historical evidence, not a current blocker. A new base run is unnecessary because the current leaf check is green.

All four done-criteria have passing proofs. The earlier parity/contracts evidence remains applicable to the unchanged diff. No open Fix, Nit or operator action remains. No code changes or commits made. Verdict: ready. Requested next phase: merge.

Actual phase result: `akrogon phase fail-fast merge --slot B --verdict ready` returned `moved merge` (exit 0).

Applied attempt `612d5e56-5087-40a2-976b-21c3b91de350` verification result: exit 0 on top `35bd4ce02db82187c70f687f8e65d9fcc378eecf`, base `a9253998a403dccbf99b42214c43928ea502f887`. Exact configured command and environment recorded in the applied-attempt section. Log: `implementation/merge-stack-verify.log`. Fast `wall_time=242.4s exit_code=0`, core `wall_time=291.7s exit_code=0`. Deployment lane: 355 pass, 0 fail, 1943 assertions; formerly failing Wrangler bundling test passed in 1694.70ms. No advisory failures.

Read the merge-gate owner index and all seven leaf briefs (cheap-checks, fail-fast, selected-check, audit-errors, dist-capture-disk, spawn-deadlines and page-measure-full-id). The other six leaves are merged, so landing fail-fast can complete this issue. No carried batch members.

Restored the same test-generated coverage/fixture changes and removed Python __pycache__; worktree is clean and HEAD remains the recorded top. `akrogon phase fail-fast merged --slot B --check --attempt 612d5e56-5087-40a2-976b-21c3b91de350` returned `ok` (exit 0), recording the tested top and accepting the Test-Change trailers.

`akrogon phase fail-fast merged --slot B --attempt 612d5e56-5087-40a2-976b-21c3b91de350` exited 0 and printed `moved merged` and `issue complete merge-gate`. Completion folder moved to `issues/closed/merge-gate`. Authenticated remote read-back via `git ls-remote origin refs/heads/main` confirms main at tested top `35bd4ce02db82187c70f687f8e65d9fcc378eecf`.

## Applied merge attempt 612d5e56, 2026-10-10

Attempt: `612d5e56-5087-40a2-976b-21c3b91de350`. Confirmed clean worktree at the recorded top `35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Refreshed AKROGON_BASE: `a9253998a403dccbf99b42214c43928ea502f887`. No fetch, rebase or commit performed. The new base includes dist-capture-disk and spawn-deadlines, so the previous replay cannot substitute for verification of this integrated head.

All configured checks remain covered by merge_covers. Running the required merge check: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`, with AKROGON_BASE as above. Installation exited 0 with no dependency changes. No advisory commands.

## Solo merge, 2026-10-10

Attempt: `fd1d7847-c4a9-439d-b2d2-b4ab0dd52e40`. Fetched origin and rebased onto `origin/main` at `ac40f01aeb9fe2764bd967dc475b06a55d45e885`. Prior reviewed head: `137e23d6010935319b37ad557a12a97ed1098a52`. Resolved head: `126c50c9e4acbefcdf8bbf6dd6482f1fc2d7537a`.

Resolved one package.json conflict by retaining main's `framework:verify:fast` cheap+selftest composition and this leaf's staged `framework:verify` command. Main's lane membership and cheap checks are preserved. Tests merged mechanically with main's updated baseline assertions.

Recorded `git range-diff 5cb74c3c6002f12a5d463e5728dd5763cd828188..137e23d6010935319b37ad557a12a97ed1098a52 ac40f01aeb9fe2764bd967dc475b06a55d45e885..126c50c9e4acbefcdf8bbf6dd6482f1fc2d7537a` in `implementation/merge-range-diff.txt`. The range difference contains only changed main context and the combined script resolution. Refreshed AKROGON_BASE to `ac40f01aeb9fe2764bd967dc475b06a55d45e885`. The installed retired-lesson helper returned `none`, so no removal commit is needed.

All configured checks are covered by merge_covers, leaving the configured `verify` merge check as the required run. No advisory commands or required credentials.

Merge check command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`, with AKROGON_BASE=`ac40f01aeb9fe2764bd967dc475b06a55d45e885`. Tested head: `126c50c9e4acbefcdf8bbf6dd6482f1fc2d7537a`. Installation exited 0. Verification completed with exit 1. Log: `implementation/merge-verify.log`. Fast stage: `wall_time=188.7s exit_code=0`. Core stage: `wall_time=425.6s exit_code=1`; all lanes completed.

Failure: `pinned Wrangler bundles the copied review wrapper and CSP contract`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1342`, timed out after 5000ms (5078.92ms). An additional between-tests assertion at line 1380 reported `Expected: not 0` for the unresolved-contract dry-run bundle. Deployment lane terminal result: 351 pass, 1 fail, 1 error, 352 tests, 425.58 seconds. Final output: `error: script "framework:verify:core" exited with code 1`, core stage line above, `error: script "framework:verify" exited with code 1`.

The four-file diff contains neither this test nor bundling code and preserves the base's parallel core lanes. No plausible cause in the leaf diff. Running the identical configured command once in a mktemp-allocated detached worktree at fetched main `ac40f01aeb9fe2764bd967dc475b06a55d45e885`, with the same Bun/runtime, frozen dependency install and AKROGON_BASE. Awaiting its terminal result before disposition.

### Completed base comparison and rejected merge

Detached base command (exactly the same configured command and AKROGON_BASE as above) completed with exit 1 after installation exited 0. Base log: `implementation/merge-base-verify.log`. Wrangler bundling test passed in 1608.43ms. Deployment lane: 352 pass, 0 fail, 1924 assertions, 432.50 seconds; core completed successfully in 432.51 seconds. Base failed afterward with `[root-state-guard] Root activation sentinel preservation violation ... was absent and was materialized; child exited successfully` and `error: script "framework:verify" exited with code 1`. No failing test name on base: the terminal failure is the sentinel guard. The temporary base checkout was removed with `git worktree remove --force` before disposition.

The base result does not explain the leaf's timeout/unresolved-bundle assertion. Therefore the comparison does not establish red-on-base causation for the rejected leaf run, and no repo-wide base-red hold is requested. The failed leaf run remains unattributed: no causal defect in the stage-runner diff has been established. The merge skill's ordinary check.fix ending applies.

F2: The configured full merge check on tested head `126c50c9e4acbefcdf8bbf6dd6482f1fc2d7537a` failed in the real parallel core run, with the exact command, base, output and logs above. Consequence: the head cannot be recorded as tested or pushed. Required criterion: configured `merge_checks.verify` must pass. Repair must resolve the rejected result and replay that exact command; implementation/report.md must record rejected and replayed base/head, arguments and result. The passing base test is evidence of run-dependent behavior, not proof that the leaf regression is fixed.

Test runs generated a changed context-loading-coverage.md, removed the tracked test-bsf-scripts-batch fixture, and created Python __pycache__. Restored the two tracked test-generated changes to HEAD and removed the generated cache. Worktree is clean, and the resolved head is unchanged. No extra commit or push occurred.

Actual phase result: `akrogon phase fail-fast check.fix --slot B --attempt fd1d7847-c4a9-439d-b2d2-b4ab0dd52e40` returned `moved check.fix`. No merge or broadcast took place.

## Re-check after check.fix, 2026-10-10

Base: `ac40f01aeb9fe2764bd967dc475b06a55d45e885`. Prior rebased reviewed head and current reviewed head: `126c50c9e4acbefcdf8bbf6dd6482f1fc2d7537a`. Repair diff is empty (`git diff --exit-code PRIOR..HEAD` exits 0), no repair commits or Test-Change trailers added, and worktree is clean. Review scope is the rejected merge finding and its replay evidence, with no new implementation to review.

Confirmed implementation/report.md records the exact rejected command and arguments, rejected base/head/result, and replay base/head/result. Both runs use the same base and head. The replay command is `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`, with AKROGON_BASE set to the base above. A reports installation and verification exit 0.

Inspected `implementation/merge-verify-replay.log` through its terminal result: fast `wall_time=262.4s exit_code=0`, core `wall_time=446.8s exit_code=0`, deployment lane 352 pass/0 fail, Wrangler bundling test passed in 1807.81ms. No `error: script` or sentinel-violation line occurs in this replay. This also supplies the previously awaited live green stage-reporting evidence. No additional check rerun is warranted for an unchanged head with a completed exact-command replay.

F1 remains resolved by the recorded environmental correction and passing hook suite. F2 is resolved by the successful replay of the required merge check. This proves the current run passed, not that intermittent timeout behavior has been eliminated. No blocking finding introduced by repair, no missing replay evidence, and no retained Nit or operator action. Verdict: ready. Request merge.

Actual phase result: `akrogon phase fail-fast merge --slot B --verdict ready` returned `moved merge` (exit 0).
