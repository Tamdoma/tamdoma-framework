# Review B: kit-fixture-dispose

2026-11-11, slot B, initial `check.review`. Verdict: **fix**.

Base: `a791482f0230999cb8e8fc7bb5c58f66a4a96173`.
Reviewed head: `f5404adbaa84cd0a10dbc88b4ffbb6cca9424f7a`.
Worktree was clean before and after review. No code changes or commits. Reviewed blind without reading A's review or contacting A.

## Fixes

### F1: The third local-dev test can bypass its fixture cleanup

Location: `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:129-135`.

The real `test:emdash-kit` case `startLocalEmDash listens on the requested origin when the project already has a server` allocates its installed fixture, then awaits `freePort()` and its initial `startLocalEmDash()` before entering the `try` that owns `root.dispose()`. A rejection at that first start exits the test without entering its cleanup. Previously the shared `roots`/`afterAll` still owned this fixture; deleting it makes this path leak the installed folder. The unchanged fixture library's process-exit handler does not provide cleanup under `bun test`, as established by readiness B-P2 and the committed deliberate-break witness.

This is the startup-rejection outcome explicitly required by brief criterion 1 and the per-creating-test ownership required by criterion 2 and the brief's What. The source trace is sufficient: the rejecting await at lines 130-134 precedes the only enclosing cleanup at lines 135-150. The new generic child witness and source pins pass despite this real caller's gap, so they do not catch this required failure path.

Repair: put the fixture's outer `try/finally` immediately after successful `fixture()` creation, with server acquisition and its narrower stop-finally inside it. Cover rejection of this first start, keeping successful starts stopped before disposal and preserving all existing expectations.

### F2: The new witness leaves its deliberate-break fixture behind on every successful run

Location: `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts:80-106`.

The real `test:emdash-kit` runner now executes this new test on every owning-suite run. It creates `scratch`, writes four child files, and deliberately leaves `d-no-dispose`'s `site-*` directory so the parent can observe it. After making those assertions, the parent never removes `scratch`. This leaves the deliberate fixture and generated files on disk even when all three new tests pass, and also leaks scratch data on an assertion failure. The deliberate break needs to survive the child process, not the parent test.

Confirmed against the unchanged reviewed file with the planned witness command under a fresh private `TMPDIR`, followed by a filesystem listing. All three tests passed, but the listing reported `surviving_fixture_count: 1`, `surviving_scratch_count: 1`, and `fixture-dispose-T86pru/tmp/site-SaBhXa`. The diagnostic parent then removed its own private root and confirmed absence. Kept evidence:

`check review-b-witness-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-review-b-witness-cleanup-1794415014715-1756530.log`

This contradicts the brief's no-leftover outcome and the shared fixture-install contract described in `.claude/skills/AREA.md`. Repair: remove the witness's scratch root in its own `finally`, after all child-exit and leftover assertions, including on assertion failure. Keep the deliberate-break assertion intact.

## Verification and proof audit

Read the brief, design, plan including its red records, implementation report, readiness record, reference index, skills area, testing guide, fixture helper, local launcher, unchanged teardown guard, and installed Astro background/stop implementation. The `--force` path stops the first daemon before launching the replacement, so retaining one explicit stop for the replacement is supported. No documented behavior changed. No `AREA.md`, lesson, runner, package, lockfile, or excluded-file changes appear in the diff.

The saved current-content witness run is green: `check fixture-dispose-postedit: 0 implementation/check-fixture-dispose-postedit-1794414755670-1401760.log` (3 pass). Its final planning run shows the same witness passing and the two source pins failing before the local-dev edit. The saved strip-c2 run reports the intended rejection-path leftover failure. The report also identifies separate pass/body-failure deliberate breaks. No changed test, helper, fixture, or runner was edited after the cited current-content green runs.

The planned criterion-4 command ran the real `local-dev.test.ts` under private `TMPDIR`, with 9 pass and empty fixture/lockfile/process listings: `check local-dev-privroot: 0 implementation/check-local-dev-privroot-1794414849391-1409185.log`. This proves its recorded successful run, not F1's rejection path. Proof commands retain the planned runner semantics and no tests were filtered, skipped, or disabled.

The configured leaf verify receipt in `issues/verify-runs.jsonl`, run `a601735a-2c8a-495b-945b-a05da510852b`, records the exact reviewed head, setup exit 0, and the configured cheap command exit 0. Its kept log is `implementation/check-cheap-1794414883125-1564271.log`, read through `akrogon log`. No full-check rerun was needed. No merge checks were launched.

The additional review diagnostic ran only the unchanged witness using `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`, after locked `bun install --frozen-lockfile --backend=copyfile`, to investigate F2. It completed normally, produced its `check` line, and its kept log was read back with `akrogon log`. Its private resources were removed and its Herdr terminal was removed. No covered operation, paid activity, grant consumption, abandoned capture, or operator action is involved. `readiness.yaml` has empty grants and retained lists.

## Test-Change trailers

The installed command's `src/test-files.ts` rule matches both paths through their `test` segment and `.test.ts` basename. The complete `<base>..HEAD` trailer list is:

- `0063d9e566693b17ecf3965064fa39bd11c49884`: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts added — criterion 1 witness (children a-d with private TMPDIR leftover check) and criterion 2/3 source pins for local-dev.test.ts`
- `f5404adbaa84cd0a10dbc88b4ffbb6cca9424f7a`: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts brief: per-test folder removal replaces the timed-out afterAll; no expectation changed`

The first file is new and requires no source for changing an old expectation. The existing-file trailer cites the brief's explicit replacement of aggregate teardown with per-test disposal. Existing assertions are preserved. Both trailers are supported, although F1/F2 still block acceptance.

## Disposition

Two doable Fixes, no Nits or operator actions. Request `check.repair` with verdict `fix`.

## check.repair B, 2026-11-11

Repair base: reviewed head `f5404adbaa84cd0a10dbc88b4ffbb6cca9424f7a`.
Repaired head: `3e57f92c2d88e6755829d7093e59a406328bbc5c`.
Read both initial reviews. A recorded no Fixes. A's N2 is the same leak repaired as B's F2. No test expectation, locked decision, live action, or proof command needed correction, so nothing is handed to A. No reusable Nit remains held by B.

### F1 repaired

Reproduction commit `df05ff4dbce01d88ecb040848af5c6472112557c` runs the real existing-server test block in a generated child, using the real fixture library with no installs and the real launcher with `bunx` unavailable. It checks the child fails at the launcher and leaves no fixture folder. This tests cleanup in the actual caller rather than another handwritten lifecycle. The port helper is fixed because no launcher can reach a listening stage.

Before repair, the new assertion failed with leftover `site-YL6mQX`:

`check repair-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-f1-red-1794415270360-2146198.log`

Fix commit `5b07b094e299ed9e832245b82d336e017f960109` puts initial server acquisition inside the fixture's outer `try/finally`, with server stop in its own inner `finally`. All existing local-dev expectations are unchanged. The same regression then passed:

`check repair-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-f1-green-1794415299037-2199472.log`

### F2 repaired

Reproduction commit `48b982d942fdfa99b86629c9a8c8270c5374c903` runs the original witness in a child with private `TMPDIR`, then asserts that the witness removed its own scratch. It failed before repair with leftover `fixture-dispose-LfjiTY`:

`check repair-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-f2-red-1794415327348-2233647.log`

Fix commit `3e57f92c2d88e6755829d7093e59a406328bbc5c` encloses the original witness's work and observations in a scratch-owning `try/finally`. The deliberate fixture survives until the existing leftover assertion, then the parent removes scratch on success or failure. No original assertion changed.

### Current proof evidence

The unchanged planned witness command, `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`, passed all five tests after both repairs, including the original three planned tests B did not write and both regressions:

`check repair-witness-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-witness-green-1794415359206-2276365.log`

The planned real local-dev command was rerun on the repaired content under a private `TMPDIR`: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`. All 9 tests passed in 88.80 seconds. After the test process ended, the driver listed `fixture_folders: []`, `dev_lockfiles: []`, and `processes_under_root: []`. The only other root entry was `node-compile-cache`; the driver removed the entire private root and read back `private_root_absent: True`.

`check repair-local-dev-privroot: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-local-dev-privroot-1794415493945-2337554.log`

`akrogon verify` passed the configured checks on committed head `3e57f92c2d88e6755829d7093e59a406328bbc5c`, receipt `76b67111-100d-4446-9f96-38705ac65a91`, setup exit 0 and cheap exit 0:

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-cheap-1794415431338-2337913.log`

Every cited kept log was read back through `akrogon log`. Reproduction runs used a name filter only for the newly added regression. The planned witness and real local-dev acceptance runs used no filters. Each dependency-using proof ran locked setup first. All temporary child files and roots created by the repairs are removed in `finally` or an outer trap, including the deliberately red runs. No paid or covered live operation occurred, no grants were consumed, and no run was abandoned. No merge checks were run.

Each of the four repair commits ends in a single-line `Test-Change` trailer for its changed existing test file, citing F1 or F2 and the real `test:emdash-kit` source or brief outcome. The plan has one dated implementation note for the cleanup steps already required by the brief. The implementation remains limited to the original two files, and no documented behavior or excluded surface changed.

The design's owning-suite requirement was also run on the repaired head as `bun run test:emdash-kit`, after locked setup and under a private temp root removed by the command's exit trap. All 140 tests passed across 16 files in 110.36 seconds, including all five fixture-disposal tests and both unchanged teardown guards. The kept log was read back:

`check repair-emdash-kit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repair-emdash-kit-1794415598402-2454188.log`

Final disposition: F1/F2 repaired, all affected planned proofs and configured checks green, no handoff or operator action outstanding. Worktree clean at repaired head. Move to `merge`.

## Merge B, 2026-11-11: rejected top

Attempt: `1e07b24d-e993-4050-8dcc-baad24740230`.
Rebase target: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`.
Prior reviewed/repaired head: `3e57f92c2d88e6755829d7093e59a406328bbc5c`.
Applied and tested top: `3b528192a07a347945a1a6d94d8252311ccfa7d1`.
Rejected merge receipt: `956f6139-1206-4f86-b5c2-90a642d0c28d`.

The command already applied the rebase and verified this top before handing it to B with `wake=red`. HEAD matches that top and the worktree is clean. No fetch, rebase, code edit, commit, push, or additional merge verification was performed by B in this pass.

The failed receipt's exact command was `bun run framework:verify`, exit 1, after setup exit 0. Its kept output is `implementation/check-verify-1794416349344-3218121.log`, read through `akrogon log`. The only failing named test in that output is:

`owned surfaces spawn no test files, lanes or self-test runs > no banned literal inside any spawn call`

It runs from `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` through `test:satellite-content` in `framework:verify:rest-d`. The failure at line 126 reports three identical entries:

```text
.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts :: Bun.spawnSync -> test
```

### F3: The required fixture witness conflicts with the existing no-test-respawn guard

The real aggregate merge suite scans test files under `.claude/skills` and rejects literal `test` arguments to `bun` or `process.execPath` inside spawn calls. Its allowlist is empty. The leaf's new witness contains three such calls: its original four-child process witness and the F1/F2 regression children. The aggregate reports `test:satellite-content` exit 1, then `framework:verify:core` and `framework:verify` exit 1. This prevents merge today.

This has a direct cause in the leaf's diff, which adds `fixture-dispose.test.ts`; the guard itself is unchanged between the recorded target and this top. It is not a nameless failure, an incomplete run, or an unrelated baseline red. Therefore the retry/known-red rule for a failure with no leaf cause does not apply, and no whole-suite retry was launched.

The brief's criterion 1 and binding design explicitly require isolated real `bun test` children to observe fixture survival after process exit. Removing those observations would discard required proof. Altering the existing guard's accepted cases is a test-expectation correction, excluded from B's merge repairs. B must not conceal the spawn literals to evade the guard.

Handed to A through `check.fix`: resolve F3 while preserving the required real process-exit witness and existing cleanup observations, following the design's authority for changes to blocking checks. The narrow reproducing command is `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`, run through `akrogon run-check` after configured locked setup. It exercises the actual failing guard, without rerunning the whole merge suite.

Disposition: merge remains red. Request `check.fix` under the same attempt. No operator action, paid/live operation, or grant consumption occurred in this merge pass.

## Re-check B after check.fix, 2026-11-11

Verdict: **fix**. Prior rejected/reviewed base `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`, head `3b528192a07a347945a1a6d94d8252311ccfa7d1`. Handed-off base `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`, reviewed head `9fd3e19aacc0f27f292ec670844d6757c3e84432`. Worktree clean; no code edits or commits in this review.

B computed `git range-diff 8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc..3b528192a07a347945a1a6d94d8252311ccfa7d1 46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57..9fd3e19aacc0f27f292ec670844d6757c3e84432`. All six prior commits compare equal. Only `9fd3e19aac` is added; it changes `fixture-dispose.test.ts`. Main's intervening commits are not reviewed as repair.

`check recheck-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-recheck-b-range-diff-1794418318203-2593112.log`

### F4: The repair replaces the required runner witness contrary to the recorded operator decision

Location: `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts:96-122,139-142`.

The actual `test:emdash-kit` witness now runs `bun <script>` children instead of registered tests under `bun test --isolate`, and explicitly calls `process.off("exit", f.dispose)` in each child. Consequently its green cleanup observations are about scripts with a manually altered library lifecycle. It no longer observes fixture cleanup after a real child test process exits, the boundary that motivated the leaf. Readiness B-P2 already established that script mode and test mode behave differently. Explicitly disabling the hook assumes the behavior the required real-runner witness was meant to observe.

This replacement is introduced by the repair and violates the design's binding child-test witness. More directly, `implementation/report.md`'s `Operator decision on F3` authorizes adding this exact fixture-dispose file to the existing guard's `EXCLUDED` set with an ownership comment, and explicitly says to keep the locked witness design unchanged. The repair instead leaves that exclusion absent and replaces the witness. The live guard still has only the playback-launch-failure exclusion. The recorded decision already supplies authorization for the intended narrow guard correction; no new operator approval is missing.

The consequence today is a false acceptance path: the guard and altered script witness pass, while the required real `bun test` pass/body-failure/start-rejection/deliberate-break observations have been removed. Criterion 1's planned proof and the approved F3 resolution are therefore unfulfilled. This is a blocking required-outcome gap, not an extra coverage case.

Restore the real child-test witness and its F1/F2 regressions from the pre-repair version (`812877c25b5224148e8bf23fde7ffe2b9d385118`), implement the already authorized file exclusion in `no-test-respawn.test.ts`, and rerun the narrow guard plus the original witness. This needs a test-expectation correction, which belongs to A under the repair split. The source-pin replacement of F2's runtime regression and the runner rewrite are unnecessary once the approved exclusion is applied.

### Evidence and proof-command judgment

The report records the rejected aggregate command `bun run framework:verify`, its failing test/output, rejected base/head, and the narrow reproduction `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`. B read its kept red log `check-repro-no-test-respawn-1794416655446-4119901.log`: 6 pass, 1 fail, with the three expected spawn hits. B also read `check-repro-respawn-postrebase-1794418244885-2435022.log`: the guard and altered witness pass 11 tests across two files on the handed-off content. The pre-rebase script-witness log `check-witness-script-children2-1794418192753-2359280.log` passes 4 tests. These runs are complete, but they prove the substituted witness rather than the locked runner boundary.

The plan's appended implementation notes describe the switch to scripts. Under plan.synthesis's proof-command equivalence rule, it is not an acceptable correction: the actual child tests no longer run, exit cleanup is manually disabled, and the operator explicitly selected keeping the original witness. Passing the script's deliberate no-dispose case does not establish equivalence of the two runtimes.

The current configured leaf receipt `712eee35-b207-4939-a125-a509dbb05488` records setup 0 and cheap 0 for exact head `9fd3e19aacc0f27f292ec670844d6757c3e84432`; its log `check-cheap-1794418268716-2438645.log` was read through `akrogon log`. No configured check is being reported red. The failing verdict is F4's required proof/decision violation despite those green commands.

F1/F2's actual cleanup fixes are unchanged by the rebase/repair and remain present. The retained criterion-4 run is still applicable: no local-dev test, fixture library, kit, site fixture, package, or lockfile changed between the recorded rejected base and the new base. F3's guard is green only because of the rejected substitution, so the approved F3 resolution remains outstanding.

### Repair Test-Change trailer

Only this trailer is new relative to the rebased prior commits:

`Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts merge-reject F3: children switched from bun test spawns to bun script children honoring the no-test-respawn guard; F1 replay and F2 pin kept`

The path matches `src/test-files.ts`. It accurately describes the changed file and cites a real failed suite, but that failure does not justify contradicting the explicit operator-selected repair or substituting the required runtime proof. This is covered by F4, not a separate finding.

Read the current brief, design, plan, implementation report and relevant fixture/guard documentation. No documented behavior changed outside the rejected proof substitution; no `AREA.md` or excluded surface changed. All cited logs were read through `akrogon log`. No additional test rerun was needed to establish this source/decision mismatch, and no covered launch, grant use, paid activity, abandoned capture, or operator-only blocker occurred.

Disposition: one Fix introduced by the repair (F4), no Nits. Request `check.repair` with verdict `fix`.

## check.repair B handoff, 2026-11-11

Head remains `9fd3e19aacc0f27f292ec670844d6757c3e84432`, base `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. Re-read the current skill/references, brief, design, plan, implementation report, and latest B re-check. Its only open Fix is F4. The live witness still runs plain scripts and removes exit listeners; the approved file exclusion is still absent. Worktree clean.

### Handed to A

- F4: correcting the no-test-respawn guard's accepted cases is a test-expectation correction, and restoring the required runner from the rejected script substitution is a proof-command correction. Both are explicit check.repair exceptions. No portion of this Fix is repaired by B, and no new operator approval is needed: the report's `Operator decision on F3` already authorizes the exact file exclusion while preserving the locked witness.

A's concrete repair is to restore `fixture-dispose.test.ts` from `812877c25b5224148e8bf23fde7ffe2b9d385118`, retaining the F1/F2 runtime regressions and real `bun test --isolate` children, and add only `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` to the existing guard's `EXCLUDED` set with the approved ownership comment. Supersede the rejected plain-script implementation notes and update the report to describe the resulting proof.

Acceptance: after configured locked setup, keep output through `akrogon run-check` for the narrow guard command `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` and original witness command `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`. Preserve the existing deliberate-break and post-child leftover observations. The existing rejected-run and red guard logs remain recorded above. A must rerun affected proofs after its final edits and obtain the configured leaf verify receipt before returning for review.

No B-doable Fix, operator-only action, or reusable Nit remains. B changed no code, plan, or design and made no commits. No tests, verify, merge checks, covered operations, or paid calls were run in this handoff pass because the head is unchanged and the correction belongs to A. No temporary resources were created. Move to `check.fix`.

## Re-check B after F4 repair, 2026-11-11

Verdict: **ready**. Base remains `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. Prior reviewed head `9fd3e19aacc0f27f292ec670844d6757c3e84432`; reviewed repair head `41fe0f9da6aa8641343a7ab7a4760666fa748870`. Worktree clean. No code edits or commits by B.

B computed `git range-diff 46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57..9fd3e19aacc0f27f292ec670844d6757c3e84432 46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57..41fe0f9da6aa8641343a7ab7a4760666fa748870`. All seven prior commits compare equal; only `41fe0f9da6` is added. The repair changes exactly the witness and no-test-respawn guard.

`check recheck-b-f4-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-recheck-b-f4-range-diff-1794418579495-3032386.log`

F4 is resolved. The witness blob is byte-identical to the previously reviewed pre-substitution version at `812877c25b5224148e8bf23fde7ffe2b9d385118` (both blobs `22b76992a78149882b0981d863efc6b18ebc66ac`). Real `bun test --isolate` children, pass/body-failure/start-rejection/no-dispose observations, and both F1/F2 runtime regressions are restored. There is no manual exit-hook removal. The guard adds only the exact file exclusion and ownership comment selected in the report's recorded operator decision. Its scanning logic and all other accepted/rejected cases are unchanged. This also resolves F3 while retaining the F1/F2 fixes.

The plan explicitly supersedes its rejected script-runner notes and restores D1. The implementation report records the rejected merge command, base/head and failure, the earlier red narrow guard reproduction, and this repair's green rerun. Restoring the original runner removes the rejected proof-command substitution; no equivalence claim for scripts is being accepted.

The current-content rerun is `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`: 12 pass, 0 fail, with all seven guard tests and five original witness/regression tests executed, without filters. The saved run is after the final code edits and before the commit; the committed witness exactly matches the reviewed restored bytes.

`check repro-f4-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-flake-repairs/kit-fixture-dispose/implementation/check-repro-f4-guard-1794418512443-2918352.log`

The configured leaf receipt `a1af8a59-9f0c-4de7-aa52-0c053cea64f0` is green on exact head `41fe0f9da6aa8641343a7ab7a4760666fa748870`, setup 0, configured cheap command 0, log `implementation/check-cheap-1794418542271-2932539.log`. This is the leaf check set; aggregate merge verification remains with the merge turn. The prior criterion-4 proof and owning-suite evidence remain applicable because their test/product inputs are unchanged and the witness is restored verbatim. No repeat test run was needed in review.

All three cited current logs were read through `akrogon log`. No configured check was skipped or disabled. No covered operation, paid call, grant consumption, abandoned capture, or operator action occurred during this re-check.

The new commit's complete `Test-Change` trailer block is:

```text
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts operator decision on F3 (report.md): restore real bun test child witness; script-mode substitution removed
Test-Change: .claude/skills/write-satellite-content/test/no-test-respawn.test.ts operator decision on F3 (report.md): add approved ownership exclusion for fixture-dispose.test.ts
```

Both paths match the existing test-file rule. Both citations are supported by the explicit recorded operator decision and F4. The witness restoration preserves its previously approved expectations; the guard correction is confined to the authorized file.

Re-read the current skill/references, brief, design, plan and report, and followed the guard's documented scanning/exclusion mechanism and testing guide. No documented product behavior changed, no `AREA.md` changed, and the brief's excluded files remain untouched. No new defects or Nits found. No reusable Nit remains to record. F1-F4 are resolved. Request `merge` with verdict `ready`.

## Merge B, 2026-11-11: attempt 76a26bb6

Attempt `76a26bb6-160d-4551-9078-ae87275f3a45`; applied rebase target `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`; prior reviewed head `41fe0f9da6aa8641343a7ab7a4760666fa748870`; applied/tested top `5d2862efd665b4ce6c8f6e542f7236dcdeff616d`. HEAD matches the recorded top and the worktree is clean. No fetch, rebase or repair by B.

The command's initial merge receipt `0ca86762-0fc1-443f-b7b6-5bf8ffdbde8f` records setup 0 and `bun run framework:verify` exit 1. Its kept log `implementation/check-verify-1794420522745-1384351.log` was read through `akrogon log`. The only failing named cases are from `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` in `test:satellite-network`:

- `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`: expected `Andada Pro`, received `send: Target page, context or browser has been closed`.
- `font gate at the browser boundary > a valid font the pages use passes the gate`: `CHAIN_FONT_REFUSED site-2: browser launch failed`, with `browser_already_running`, headless browser, two pages, port 42697.

The leaf diff touches only its fixture-disposal witness, local-dev test cleanup, and approved no-test-respawn file exclusion. It changes no browser/font implementation, browser ownership helper, font fixture, runner configuration, dependency or lockfile. These failures have no plausible cause in that diff. Under the lifecycle rule, B is running one retry on this unchanged head as `akrogon verify --attempt 76a26bb6-160d-4551-9078-ae87275f3a45`. Its result will determine the next step; the initial red is not being treated as green.

B checked the applied rebase with `git range-diff 46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57..41fe0f9da6aa8641343a7ab7a4760666fa748870 c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6..5d2862efd665b4ce6c8f6e542f7236dcdeff616d`: all eight reviewed commits compare equal. Kept output, read through `akrogon log`: `check merge-b-76a26bb6-range-diff: 0 implementation/check-merge-b-76a26bb6-range-diff-1794420721162-2254829.log`.

The one unchanged-head retry completed green: receipt `95e9c80c-ee7e-41a9-bd7d-cb0f922ef508`, tested head `5d2862efd665b4ce6c8f6e542f7236dcdeff616d`, setup 0, exact command `bun run framework:verify` exit 0. Kept output: `verify verify: 0 implementation/check-verify-1794420898205-1992754.log`, read through `akrogon log`. Both initially failing font cases pass on this retry, and all 140 emdash-kit tests pass. Classification: **inconsistent**, with the initial red and green retry logs both preserved. No code change or test adjustment was needed. No known-red/base run or base-red filing applies to a green retry.

The unchanged font-gate source uses unscoped blepsis quit/launch, the same failure mechanism described in the completion owner's sibling `font-check-private-browser` brief. This leaf makes no repair to that separate surface. B gathered `verify-flake-repairs/ISSUE.md` and all three leaf briefs for completion context. No paid or covered live operation, grant consumption, abandoned run, or operator blocker occurred in this pass.

`akrogon phase kit-fixture-dispose merged --slot B --check --attempt 76a26bb6-160d-4551-9078-ae87275f3a45` returned `ok`, accepting the green merge receipt and trailers and recording this tested top. B is submitting that tested top through the command-owned `merged` push under the same attempt.

The command-owned push completed with exit 0: `moved merged`, `deployed c4c0a819c9e8..5d2862efd665`. The tested top is merged. No `issue complete` or `epic complete` line was printed, so no completion broadcast is due from this pass.
