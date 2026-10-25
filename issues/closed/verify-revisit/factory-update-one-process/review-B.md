# Review B: factory-update-one-process

Verdict: ready
Base: 448d255fe1a0069d19fccc562582b290376f595e
Reviewed head: 18851dace479ad5593374f8c88bd412ec0975ae8
Date: 2026-10-24

## Scope and findings

Initial blind review of all three changed files against brief, design, plan, implementation report and live consumers. Debate is off, so no positions/rebuttal artifacts are expected. No Fixes, Nits or operator actions.

The runner imports the sorted runtime glob sequentially. The shared fixture harness has constants and functions rather than per-file mutable state. Existing fixtures have no live process.exit calls after release-strip's exit-to-throw change. The process.exit strings in release-runner.fixtures.ts execute in generated child runners. The fixture assertions are unchanged. No separate-process exception is used.

Criterion 1: the real suite's preserved run passes all 51 actual fixture files. The plan's 52-file count is a counting error, with no omitted fixture or hand-maintained runner list. The current proof records one PID across four imports. The report records revision, load and wall time (68.158s at approximately load 38, versus the kept clean 74.59s baseline). This comparison alone does not establish a clean-host speedup. The brief explicitly assigns the full-suite after measurement and keep-rule check to this leaf's merge verify and the chart door, so those remain merge work.

Criteria 2 and 3: the real copied runner returns 1 for both an assertion-style throw and process.exit(7), names both files, runs the later files, includes a newly created glob member, and writes the timestamped summary log. The committed proof was red against the old process-per-file runner (four PIDs). I reran it on the reviewed head because the report's earlier green proof preceded the final stream-wrapper type correction. Current result: one test, ten assertions, all passing.

Read the admin-factory-update skill page, skills area entry, testing guide, package scripts and spaced-checkout consumer. No documented consumer behavior changed. Entry point, runtime discovery, failure status and file naming, and timestamped log location remain intact. No AREA.md is changed. No test command, runner configuration or planned test was skipped, filtered or disabled in the diff. No lesson is changed.

## Verification evidence

All paths below are under this leaf's implementation directory and were read back with akrogon log.

- `check review-b-inspect: 0 implementation/check-review-b-inspect-1792865725055-1621589.log`: clean worktree, exact diff, head and commit trailers.
- `check criterion-2-3-proof: 1 implementation/check-criterion-2-3-proof-1792865330963-550111.log`: pre-change proof fails on expected one PID versus four actual PIDs.
- `check review-b-current-proof: 0 implementation/check-review-b-current-proof-1792865756973-1673569.log`: locked setup followed by the exact planned bun test command on the reviewed head. Supersedes the older proof run for current-head evidence.
- `check criterion-1-full-run: 0 implementation/check-criterion-1-full-run-1792865463276-874481.log`: all 51 fixture files passed, log path printed, after the final runner change.
- `check criterion-1-wall: 0 implementation/check-criterion-1-wall-1792865551993-1057101.log`: real 1m8.158s, with revision/load supplied by the implementation report.
- `check typecheck: 0 implementation/check-typecheck-1792865421675-842037.log`: planned skills:typecheck after the stream-wrapper signature correction.
- `check cheap: 0 implementation/check-cheap-1792865637574-1289200.log`: existing akrogon verify receipt on the reviewed head. No code changed during review, so no repeated full checks were needed.

## Test-Change trailers

Commit 18851dace479ad5593374f8c88bd412ec0975ae8 contains both trailers required by src/test-files.ts for changed existing files under test/:

- `.claude/skills/admin-factory-update/test/run-fixtures.ts`: runner mechanics only, citing brief criterion 1. Accepted: the diff replaces process-per-file evaluation with imports and retains discovery, failure naming and logging.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`: process.exit(1) becomes a thrown Error without changing assertions. Accepted: the design explicitly permits fixture entry/failure-signalling changes for in-process execution.

Commit 1d60ad0c908c3308d947627c1b2d4e89e681b111 adds a new proof file and changes no existing test file, so no trailer is required there.

## Merge attempt 93844eb3-0620-4b99-b98f-100445ff017d, 2026-10-24

Applied top and tested head: 18851dace479ad5593374f8c88bd412ec0975ae8. Rebase target: 448d255fe1a0069d19fccc562582b290376f595e. The command-applied top equals the reviewed head and the worktree is clean (`check merge-b-inspect: 0 implementation/check-merge-b-inspect-1792867759188-3881774.log`, read back with akrogon log). No fetch, rebase or code repair performed.

The automatic land run a9553c05-137a-466c-aef4-ec04be0903eb failed its configured merge check `verify`, whose exact command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Preserved output: `implementation/check-verify-1792867724454-2935241.log`, read through akrogon log. Actual failing unit is hooks:selftest (`bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`). Its summary reports:

```text
(fail) (unnamed) [48732.66ms] — beforeEach/afterEach timeout
(fail) phase-capture captureStage > (unnamed) [54781.24ms] — beforeEach/afterEach timeout
(fail) a failing second prepareRun still removes the first scratch root [164113.15ms] — timeout after 120000ms
4576 pass, 3 fail
```

The log locates the unnamed failures in satellite-live-replay-cases.test.ts and phase-capture.test.ts, and the named failure is in capture-failure-mode.test.ts. These tests and their hook/replay/consumer implementation are untouched. The three-file leaf diff changes only the factory-fixture runner, release-strip failure signalling and its new proof. The failing tests do not invoke this runner. No plausible causal change is present, so this is the Shared endings unchanged-head retry case. The factory suite itself passed all 51 files in 226.36s in this rejected full run. Overall rest-d finished in 497.52s, so this rejected run cannot prove the green-and-shorter keep rule.

Started the one unchanged-head retry with `akrogon verify --attempt 93844eb3-0620-4b99-b98f-100445ff017d`, run 31482597-7794-4612-b63d-1c7a24804580. Outcome recorded below when complete.

The verify receipt records the inner invoked command as `bun run framework:verify`, exit 1, start 18:39:44.742Z and end 18:48:45.363Z (540.621s execution). The shell command above is its configured logging/setup wrapper. Queue wait from merge_stamp 18:17:11.778Z to batch.started 18:39:42.072Z was 1350.294s, separate from execution. Load sampled near retry start at 18:50Z was 15.86/34.63/40.28 (`check merge-b-host-load: 0 implementation/check-merge-b-host-load-1792867800330-3887770.log`, read back with akrogon log).

The unchanged-head retry completed red: verify receipt run 42977bb6-754a-4575-8ef9-ad4070dcd213, start 18:49:33.968Z, end 18:57:26.548Z, 472.580s execution. `verify` / `bun run framework:verify` exited 1. Log `implementation/check-verify-1792868246059-3883831.log` was read with akrogon log. All three hook failures recur: unnamed at 35224.06ms, phase-capture captureStage > unnamed at 36907.95ms, and `a failing second prepareRun still removes the first scratch root` at 146937.34ms (120000ms timeout). There is also a failure in `runParity is importable, injects one browser, and never launches its own` at variant-parity-shared-browser.test.ts:59: child status 11 versus expected 0, empty stderr. That test exercises the unchanged browser parity module and has no dependency on the factory-fixture runner. No expectations were corrected or tests disabled.

The retry still passes all 51 factory fixtures. Started the required `akrogon verify --attempt 93844eb3-0620-4b99-b98f-100445ff017d --known-red` base comparison without changing HEAD. Its result and causal-fit judgment follow below.

### Merge ending: check.fix required

The required known-red comparison returned exit 1 (`verify known-red 18851dace479ad5593374f8c88bd412ec0975ae8: fail`). It reused the completed red head run 42977bb6-754a-4575-8ef9-ad4070dcd213 and ran merge-base 448d255fe1a0069d19fccc562582b290376f595e fresh as run 28381348-c07a-44fa-9bf0-5d0407703c18. Base `bun run framework:verify` exited 0, start 18:57:39.649Z, end 19:05:55.872Z, 496.223s execution. Base log: `implementation/check-verify-1792868754805-135994.log`, read back with akrogon log alongside the red head logs above.

Runner completeness and causal-fit judgment: the base log contains real named tests, including the previously failing second-prepareRun cleanup and injected-browser parity cases, and records hooks:selftest at 4577 pass, 0 fail across 301 files. The head's two unnamed hook failures are setup/teardown failures rather than completed named cases, and the named timeout and parity failures do not fail on this fresh base. This cannot be accepted as known-red passing evidence. There remains no demonstrated code-level cause in the three-file diff, but the mandatory merge check failed twice and the base comparison did not clear it. No B mechanical repair or test-expectation change is justified. A must resolve the recorded check failures through check.fix and produce a green merge verification with the same arguments, recording fail-before/pass-after for any product repair or the required correction record for a proof-command correction.

The retry's factory suite passed in 163.45s; the fresh base's original runner passed in 207.00s. Both revisions and logs are recorded above. The base full run was green; the leaf full runs were red, so the brief's green full-run after evidence remains outstanding. No merge check gate or push was attempted, and no code was committed during this pass.

## Re-check after check.fix, 2026-10-24

Verdict: ready.
Prior reviewed base and handed-off base: 448d255fe1a0069d19fccc562582b290376f595e.
Prior reviewed head, rejected merge head and handed-off head: 18851dace479ad5593374f8c88bd412ec0975ae8.

`check review-b-recheck-diff: 0 implementation/check-review-b-recheck-diff-1792872292377-2141114.log`, read back with akrogon log, confirms a clean worktree, the unchanged head, no repair diff and no new commits. No branch refresh is reported, so there is no rebase range-diff to review. The original reviewed implementation and Test-Change judgments remain unchanged. No new Test-Change trailers, AREA changes, documentation changes or reusable Nits arise in this pass.

The implementation report now records the rejected merge command, failing output, rejected base/head, the narrower reproducing runner and four failing files, and its red and green results on the same head. Read back `implementation/check-repro-hooks-1792869207437-929427.log`: the targeted command reproduces the injected-browser status 11, capture cleanup timeout and unnamed hook timeout. Read back `implementation/check-repro-hooks-green-1792872241789-2010421.log`: the unchanged targeted runner passes all 15 tests across those four files in 57.99s, including all phase-capture cases, replay cases, capture-failure-mode cases and the injected-browser parity case. This is evidence of inconsistent outcomes on unchanged code, not a product repair. No expectation correction or proof-command correction is claimed, and no new test or fixture was added.

The previous known-red comparison remains failed. A green base alone neither establishes a deterministic leaf regression nor clears the red merge receipt. The report attributes the inconsistent failures to host contention, which is consistent with the timing evidence but is not a proven exclusive cause. The narrower green run demonstrates those failing units can pass unchanged; it does not replace the configured full merge check.

There is no introduced repair defect and no product change requiring another criterion-proof run. The existing green cheap receipt and original criterion proofs still apply to this unchanged head. Return to merge for its serialized full verification, as the report records the operator requested. Full `framework:verify` and the brief's full-run after evidence remain mandatory merge work. This verdict does not accept the prior red full runs as passing or authorize bypassing merge verification.
