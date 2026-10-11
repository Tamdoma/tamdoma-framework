# Slot B review: recording-consumers

Date: 2026-10-10
Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Reviewed head: `83c3750ec1daf401e80537bbe80a4065b07d5e21`
Verdict: **fix**

## Scope and evidence

Read brief.md, design.md, plan.md and implementation/report.md, then reviewed the entire 33-file diff, following the builder, all converted drivers and the guard's real entry points. Debate is disabled, so no positions-B.md or rebuttal-B.md exists. Peer review was not read. Worktree clean before and after review. No code edits or commits.

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` completed with exit 0.
- Specific-concern rerun: `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts ./.claude/hooks/tests/recording-driver-inputs.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` completed with exit 0, **36 pass, 0 fail**, 138 assertions. These tests cover builder cleanup, issues exclusion, trust, same-lane serialization, sweep locking, and stage-10 staging. They do not exercise converted driver failure cleanup, surviving success paths, or simultaneous builds on different lanes.
- Existing check evidence retained: implementation report records parity, contracts, test, test_changed, selftest and typecheck green at the reviewed head. Read the terminal result in `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/selftest2.log`: **3512 pass, 0 fail**, 234 files, `EXIT: 0`. No code changes or unrelated check concern warrants repeating the full suite. No merge_checks ran.
- Followed docs/reference-index.md to .claude/workflow/AREA.md, .claude/hooks/AREA.md, .claude/hooks/README.md and .claude/docs/architecture.md's Verification section. No documented behavior changed outside the edited driver/builder headers and usage text. No AREA.md or LESSONS.md is changed in the diff.
- Live model sessions were not required by this plan and were not run. Findings below are traced from real driver entry points or explicit done-criteria, not fabricated malformed inputs.

## Fixes

### F1: Fixture failure exits bypass cleanup

Criterion: brief criterion 1 and plan D8 require an empty consumer after both success and failure.

All nine converted fixture drivers retain a `fail()` that calls `process.exit(1)`: csp-spine, declared-surfaces, finished-site-review, gate-route-binding, image-slot-assignment, motion-probe-judgment, schema-spine, video-intake and writer-proof. The new stage/main `finally` does not run on process.exit. The exit fd backstop releases the flock but never empties the consumer.

Real source and trace: `csp-spine/scripts/capture.ts --stage 1` builds at line 157, launches arch-create-analytics-config, then at lines 205-206 calls fail if the session did not produce analytics-config.yaml. fail at lines 42-44 exits, skipping dispose at line 222. The same source is reachable through each driver's actual dispatch/tier/output validation failures, including video-intake's ffmpeg failure and gate-route-binding's fixture build failure. These are normal proof failure outcomes, explicitly covered by criterion 1. Current consequence: a failed capture retains the full installed consumer until a future sweep instead of cleaning at run end.

Repair all post-acquisition exit paths so errors unwind through dispose. Add a driver-boundary failure proof. The passing builder disposer test cannot catch process.exit in a caller. The report's claim that every failure path was verified is incorrect until this is fixed.

### F2: Post-build work runs before any cleanup scope

Criterion: brief criterion 1 and plan D6 require cleanup on driver failure.

`record-mockup-bundle.ts:803-805` and `record-mockup-video.ts:1151-1153` acquire a consumer, then await rematerializeConsumer before returning it. Main only enters its cleanup try after awaiting buildConsumer. A thrown seed error therefore leaves no caller with the consumer handle, and no dispose runs.

Real source and trace: record-mockup-video's normal recording command invokes materializeSeeds, which invokes encodeMp4. encodeMp4 throws via fail when ffmpeg returns a nonzero status. This happens while buildConsumer owns a fully built consumer and before main's try. Bundle similarly performs real filesystem reads/writes and sharp conversion outside cleanup. `run-internal-gate-function-proof.ts:872-879` also writes its consumer-build manifest after acquisition but before its cleanup try. The nine fixture syncConsumer helpers likewise perform post-build filesystem cleanup before returning their handle to the stage's try.

Current consequence: any failure in those operations leaves installed lane files behind even though the driver ends. Move the cleanup scope to immediately after acquisition, including initialization. `record-composition-spine.ts` already shows the needed ownership transfer pattern with dispose on initialization failure. Add a failed-seed proof, especially the external ffmpeg command failure in video.

### F3: Successful captures report paths that disposal deletes

Criterion: brief criterion 1 requires evidence at the path the driver reports.

Real source: successful composition-spine `--stage 2` or `--stage 10`, csp-spine `--stage 1`, declared-surfaces stages, and image-slot-assignment repair invocations.

Trace: composition-spine copies its stage-2 template to `recDir/output/templates/service.json`, then line 249 prints `produced`, a path inside CONSUMER. Its finally empties that path. Stage 10 does the same at line 409. csp-spine line 220 prints its selected production path (normally the consumer). Declared-surfaces lines 235, 304 and 361 print consumer tokens/composition/component paths. Image-slot-assignment line 538 prints the consumer repair output. Their newly added disposers make these previously surviving paths disappear before the command returns.

Current consequence: an operator following the successful capture's reported output path gets a missing artifact, although copies exist elsewhere. Report the saved recordings paths and verify those paths still exist after disposal. This is functional path behavior, not an output-wording preference.

### F4: Guard misses the shared lane parent in worktree sessions

Criterion: brief criterion 7 and plan D5 require the next root-state guard run to reclaim abandoned proof-34b lanes, including the fixed main-checkout lanes.

Real source: a guarded verification command run with CLAUDE_PROJECT_DIR set to a leaf worktree. This is a supported production root override in `.claude/skills/_shared/libraries/repo-paths/index.ts:44-46`, and the guard explicitly supports it. Several converted recording drivers continue using fixed main-checkout consumer paths, including composition-spine's consumer-action.

Trace: guard lines 12-14 sweep `<CLAUDE_PROJECT_DIR>/.temp/proof-34b` whenever that variable exists. With this leaf's worktree as project root, the sweep cannot see the abandoned consumer-action under `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b`. The child then runs without reclaiming it. This changes D5's explicitly selected main-checkout sweep target without updating the acceptance outcome. The new sandbox test proves only the override target.

Current consequence: the next guarded run in a worktree leaves the killed recording's large shared consumer untouched. Preserve test containment while making real guarded worktree invocations sweep the actual shared parent. Add a boundary proof for a worktree project root and a separate shared lane parent, plus the held-lock skip.

### F5: Different lanes share and delete the same archive file

Contract: design's standing rule allows drivers on different lanes to run side by side, with each lane's flock as the only named shared resource.

Real source: run composition-spine capture and csp-spine capture concurrently from the same clean committed checkout. This leaf converts both from rsync to createAcceptanceConsumer, using different consumerRoot values. Both compute the same source revision and use the same os.tmpdir.

Trace: builder line 249 names the archive only by `revision.slice(0, 12)`. Different lane locks at line 244 do not serialize access to that file. Both git archive processes can truncate/write it, and either builder's finally at line 254 can unlink it before the other's tar opens it. A builder can therefore extract a partial archive or fail with a missing archive even though its lane is isolated. The shared pathname existed before this leaf, but the newly converted fixture drivers introduce this real concurrent caller pair into that implementation.

Current consequence: unrelated lane builds interfere under the explicitly supported side-by-side execution contract. Give each build a unique temporary archive and clean it on all outcomes. Add a simultaneous different-lane builder proof. Existing concurrency tests cover only the same consumerRoot, so their blocking lock masks this race.

## Nits and operator actions

None. Trust approval on a genuinely new lane and committing before capturing are deliberate design requirements, not review findings. No operator permission or live mutation is needed to repair these Fixes.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches the tests/fixtures paths below. All trailers cite plan D7/D8/D10 or the guard import/sweep integration. Changes add fixture setup/assertions or convert recording infrastructure. No existing assertion, recorded output or regression expectation is deleted or changed. Sources support these changes, with correctness gaps recorded above.

- `83c3750ec` Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts added module copy into the fake root and a guard-sweeps-free-lane case; existing expectations unchanged (U2 sweep call needed a resolvable import).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer + dispose per stage; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer + dispose per stage; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts switched buildConsumer to createAcceptanceConsumer + dispose (shared proof-34b/consumer lane kept); no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/video-intake/scripts/record.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
- `0c29cdf3a` Test-Change: .claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts switched syncConsumer to createAcceptanceConsumer + dispose per stage; no existing expectation changed (plan D8).
- `d52c57f0d` Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer and added stage-10 consumer seed copy; existing stage flow unchanged (plan D7).
- `c63e03afc` Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts added disposer/sweep/issues-exclusion cases and committed an issues/ dir in the fixture source; existing expectations unchanged (plan D10 tests).

## Phase result

`akrogon phase recording-consumers check.repair --slot B --verdict fix` returned `recorded`. B's fix verdict is saved, awaiting the other initial verdict. This result does not establish movement to check.repair.

## check.repair — 2026-10-11, slot B

Repair start: `83c3750ec1daf401e80537bbe80a4065b07d5e21`
Repair head: `1d7ff81696d0aabc1b6be67c0c4947b407319666`
Disposition: all Fixes in both initial reviews repaired. No Handed to A items or open operator actions. No plan/design changes. A's non-gating first-use trust note remains the deliberate operator setup described in the design. B retains no reusable Nit requiring a lesson entry.

### Repairs and fail-before/pass-after evidence

| Fix | Test commit | Fix commit | Repair and proof |
| --- | --- | --- | --- |
| F1 (A and B) | `2ae20db06` | `a2adda212` | Ten real fail helpers, including A's run-shape-inline-trace finding, now throw so caller finally blocks run. Cleanup proof: **0 pass, 10 fail** before, **10 pass, 0 fail** after. |
| F2 (B) | `a67854e86` | `bbc2b4aba` | Mockup initialization and eight fixture sync helpers dispose on initialization error before transferring ownership. Internal-gate manifest write moved inside cleanup scope. Failed-seed proof: **10 pass, 2 fail** before, **12 pass, 0 fail** after. |
| F3 (B) | `9b005b96a` | `6b422bcb1` | Seven success messages in four fixture drivers now point to saved recordings artifacts. Actual stage-2 function runs with a session producer stub, disposes its consumer, and the reported file remains readable. **12 pass, 1 fail** before, **13 pass, 0 fail** after. |
| F4 (B) | `b17e61ff6` | `3c8b01634` | Guard sweeps both fixed shared parent and current checkout parent, deduplicated. Tests inject a scratch fixed path in a copied module, preserving test containment. Worktree-root guard removes free shared lane, leaves held lane, then removes it after holder termination. **27 pass, 1 fail** before, **28 pass, 0 fail** after. |
| F5 (B) | `208466a39` | `1d7ff8169` | Each build gets a unique mkdtemp archive directory. Archive creation and extraction share a finally that removes it on all outcomes. Deterministic two-lane test delays one tar until the other's install, reproducing the unlink race with the real builder/git/tar. **7 pass, 1 fail** before (lane A exit 1), **8 pass, 0 fail** after (both lanes exit 0 and empty). |

Each test commit precedes its own Fix commit. Existing tests/fixture scripts changed by repair commits carry Test-Change trailers citing the corresponding review finding and criterion. No old assertions or recordings were removed or changed. F1/F2/F3 unit proofs execute the driver's actual function source, with external seed/session/build dependencies stubbed where needed. They do not launch model sessions or substitute the function being tested. Caller ownership and evidence-copy placement were also checked across every affected driver.

Fail-before and pass-after commands and output files:

- F1: `bun test ./.claude/hooks/tests/recording-driver-cleanup.test.ts`. Before: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f1-before.log`, exit 1. After: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f1-after.log`, exit 0.
- F2: `bun test ./.claude/hooks/tests/recording-driver-cleanup.test.ts`. Before: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f2-before.log`, exit 1. After: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f2-after.log`, exit 0.
- F3: `bun test ./.claude/hooks/tests/recording-driver-cleanup.test.ts`. Before: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f3-before.log`, exit 1. After: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f3-after.log`, exit 0.
- F4: `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Before: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f4-before.log`, exit 1. After: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f4-after.log`, exit 0.
- F5: `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`. Before: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f5-before.log`, exit 1. After: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/f5-after.log`, exit 0.

### Done-criteria

| Criterion | Final evidence |
| --- | --- |
| 1: cleanup and saved evidence | Disposer test, ten failure-helper cases, two failed-seed cases and surviving reported artifact case. Reviewed all driver finally scopes and ownership transfer. |
| 2: no issues tree | Builder exclusion test and `git archive HEAD ':!issues'` piped through tar listing: **issues entries: 0**, pipeline exit 0. |
| 3: stage inputs from recordings | Both recording-driver-inputs tests pass. Multi-stage reads remain rooted in recordings outside the disposed consumer. |
| 4: removal under lane flock | Same-lane serialization, killed-holder successor, held-lane sweep, and guard held-shared-lane cases pass. |
| 5: same-path trust | Before-build/after-dispose scratch trust check passes. Production consumer paths unchanged. |
| 6: failed build cleanup | Failed-install test proves empty directory and successor lock acquisition. Archive temp cleanup now also covers archive command failure. |
| 7: crash sweep | Builder free/held sweep and guard worktree/shared-parent proof pass, including cleanup after holder kill. |
| 8: leaf checks | All five configured checks below completed with exit 0. |

Final focused proof: **51 pass, 0 fail**, 176 assertions across four files. Extra `bun run hooks:typecheck` completed with exit 0 (`/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-typecheck.log`). `git diff --check 83c3750ec..HEAD` clean.

### Configured checks at repair head

AKROGON_BASE for test_changed: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`.

- criteria: `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts ./.claude/hooks/tests/recording-driver-inputs.test.ts ./.claude/hooks/tests/recording-driver-cleanup.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-criteria.log`.
- parity: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-parity.log`.
- contracts: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-contracts.log`.
- test: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-test.log`.
- test_changed: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-test_changed.log`.
- selftest: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'` → exit 0. Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/repair-selftest.log`.

Full selftest terminal result: **3527 pass, 0 fail**, 23051 assertions, 235 files, 180.81 seconds. Configured checks were not red, so no detached-base comparison was needed. No merge_checks ran.

The full suite again deleted `.claude/skills/test-bsf-scripts-batch/SKILL.md`, matching the implementation report's known side effect. Restored that test-created deletion after the run. Final worktree is clean. Test scratch directories, runners, archive directories and temporary commit-body files were removed. Evidence logs remain in the leaf TMPDIR. No production consumer or trust mutation was used for proof.

### Repair phase result

`akrogon phase recording-consumers merge --slot B` returned **moved merge**. Next: merge-issue recording-consumers slot=B phase=merge.

## merge — 2026-10-11, slot B: verification red on base

Attempt: `45faa16c-c6e2-4edd-aacf-50a88f54c741`
Refreshed AKROGON_BASE / origin/main: `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`
Applied and tested stack top: `1b4139ac1934cdb7245bd744a4ecacabd015ac48`
Saved holder head before stack application: `1d7ff81696d0aabc1b6be67c0c4947b407319666`
Carried members: none. HEAD equals the prompted top. No fetch, rebase, code edit or commit was performed in this applied-top pass. All checks are named in merge_covers, so the only required runner is merge_checks.verify.

Exact command on both top and detached base:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'
```

### Top result

Completed with exit **1**. Full log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-verify.log`. Terminal exit recorded independently in `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-verify.exit`.

Failure: `.claude/hooks/tests/playback-probe.test.ts`, test `real recorded background controls must be reachable to prove visitor pause`. The unchanged real fixture `regressions/variant-01-hidden-toggle.html` returned `paused_persists: "unknown"` instead of false.

```text
Expected: false
Received: "unknown"
3526 pass
1 fail
Ran 3527 tests across 235 files. [179.08s]
verify-stage framework:verify:fast wall_time=188.6s exit_code=1
verify-stage framework:verify:core not_run
error: script "framework:verify" exited with code 1
```

No plausible source in the leaf diff: inspected `git diff caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7...HEAD`; the playback test, mockup-video recorded HTML/assets, playback-probe module, static server and browser runtime library are unchanged. Converted recording drivers do not execute in this playback test. The added guard sweep removes free proof-34b lanes, whereas this test serves a fresh os.tmpdir fixture. The failure is not attributed to a carried member or a leaf edit.

### Detached-base comparison

Allocated the checkout with `mktemp -d`, then `git worktree add --detach <allocated-path> caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`. Used the same full command, arguments and repository scope, including the configured flock installation step and the longest configured verification run. The wrapper `bun --env-file=<leaf>/.env -e <Bun.spawnSync wrapper>` supplied the leaf check environment without opening or printing its values, then ran the exact command in the detached checkout with the same TMPDIR and host dependencies. No env file was opened, copied or written by the seat.

Completed with exit **1**. Full log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-base-verify.log`. Terminal exit recorded independently in `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-base-verify.exit`. The base run was not killed, interrupted or truncated. The temporary worktree was removed with `git worktree remove --force` before this disposition, and its directory is absent.

The playback test passed on base. Base verification nevertheless failed its outer root-state guard after the fast and core child checks completed:

```text
(pass) real recorded background controls must be reachable to prove visitor pause [19832.29ms]
verify-stage framework:verify:core wall_time=327.0s exit_code=0
[root-state-guard] Root activation sentinel preservation violation at "<detached-base>/.spec/orchestrator/state.md": was absent and was materialized; child exited successfully
error: script "framework:verify" exited with code 1
```

Judgment: default-branch verification is independently broken, because its child verification creates the root activation sentinel when the guard's live preservation contract requires it to remain absent. This is a real execution of the configured default-branch command, not a wrong test expectation. The comparison establishes that the same required command cannot pass on unchanged main. It does **not** establish that the playback failure has the same cause as the base sentinel violation. The base's latent core failure also blocks a top run that reaches that core. Under the base-red merge rule, this attempt takes the repo hold rather than claiming the leaf caused either failure.

The top selftest's known deletion of `.claude/skills/test-bsf-scripts-batch/SKILL.md` was restored after its run. The leaf worktree is clean. No merged --check or push was attempted. Completion context was gathered from worktree-isolation/ISSUE.md and all four leaf briefs. Other leaves remain open, so no issue/epic completion or broadcast is due.

### Merge phase result

Command exit: 0. Output:

```text
held framework on caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7: flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'
held framework on caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7: flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'
```

## merge — 2026-10-11, slot B: solo attempt 7d0af76f

Attempt: `7d0af76f-56e0-4f2b-9e5c-8e9f7168ac9d`. Actual registered worktree: `/home/ivan/.akrogon/worktrees/framework/recording-consumers`. Prior reviewed head: `1d7ff81696d0aabc1b6be67c0c4947b407319666`. Prior base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Fetched origin/main and rebased all 19 commits without conflicts onto `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`. Rebased head: `1517be2b2d7fa0c03c00e7e12730a28c80fd0c26`. Refreshed AKROGON_BASE equals that target. Retired-lessons helper returned `none`, requiring no commit. Clean worktree before verification. No carried members. All five checks are covered by merge_checks.verify.

Exact verification command (equivalent to configured shell quoting):

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7d0af76f-verify.log`. Exit retained separately in matching `.exit` file. No env file was opened or printed.

### Completed verification and base comparison

Leaf command exited **3**. The unchanged `.claude/hooks/tests/playback-probe.test.ts` launched the unchanged page-measure browser helper, which emitted `BROWSER_UNAVAILABLE` and exited 3 before assertions. Fast verification exited 3 and core did not run. The playback test, browser helper, playback probe and recorded playback fixtures have no change in `git diff origin/main...HEAD`. No leaf cause attributed.

Allocated detached base under the exported leaf TMPDIR at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`. Ran the same checked shell command, installation, guards, arguments and full verification scope through the same run-check environment constructor. The additional runner `--leaf` option selects the original leaf artifact destination because the detached checkout is not a registered leaf worktree. It does not change checked child arguments or environment construction. Exact base invocation:

```sh
akrogon run-check --name verify --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/recording-consumers -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Base log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7d0af76f-base-verify.log`. Base terminal exit **1**, retained in `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7d0af76f-base-verify.exit`. Run completed without interruption. Detached worktree removed with `git worktree remove --force`, and directory absence confirmed.

```text
.claude/hooks/tests/playback-probe.test.ts:
BROWSER_UNAVAILABLE
Exited with code 3
error: script "framework:verify:fast" exited with code 3
[root-state-guard] Root activation sentinel preservation violation at "<base>/.spec/orchestrator/state.md": was absent and was materialized; child exited with code 3
error: script "framework:verify" exited with code 1
```

Judgment: the base reproduces the same browser availability failure, proving this required check cannot pass on unchanged main under the configured constructed environment. Base additionally hits the previously observed sentinel preservation failure. Neither failure is attributed to this leaf. Base-red hold applies. No merged --check or push attempted. Restored the known selftest-generated deletion of `.claude/skills/test-bsf-scripts-batch/SKILL.md`; leaf worktree clean. Sibling leaves remain open, so no completion broadcast is due.

### Solo attempt disposition

Command exit: 0.

```text
held framework on caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7: akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
held framework on caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7: akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

## merge — 2026-10-11, slot B: solo attempt 7a18301d

Attempt: `7a18301d-cb6f-468d-8834-5bb16783ca82`. Prior reviewed head `1517be2b2d7fa0c03c00e7e12730a28c80fd0c26`, prior base `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`. Fetched origin/main and rebased all 19 commits without conflicts onto `d78282a7167ab5c9af26836539fd2cf1be0d3b94`. Rebased head `7d0bd516fc7b4c714afd6cc946857df44f24a169`. Refreshed AKROGON_BASE equals target. Retired-lessons helper returned `none`. No outstanding code changes or carried members. All checks covered by merge_checks.verify.

Exact command:

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7a18301d-verify.log`, with terminal status in matching `.exit` file.

### Leaf terminal result

Configured verification exited **1**. Fast stage completed in 180.4 seconds with exit 0. Core completed in 307.0 seconds with exit 1. Failure: `test:mpa-navigation` (`node .claude/skills/dev-build-astro/test/mpa-navigation/run.js`), real browser launch failed before announcing DevTools:

```text
SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: browser_launch_failed: Error: Browser launch failed: process exited before announcing DevTools (code=1, signal=null)
{"name":"BrowserCoreError","code":"browser_launch_failed","retryable":true,"message":"Browser launch failed: process exited before announcing DevTools (code=1, signal=null)","context":{"binary":"/usr/bin/google-chrome-stable","profile":"/tmp/mpa-br-DImH9e/browser-profile","reason":"process exited before announcing DevTools (code=1, signal=null)"}}
mpa-navigation: gate failed: script-execution
mpa-navigation: FAILED
Exited with code 1
```

No failure in the changed leaf test cases. Inspected diff names against origin/main: mpa-navigation test, browser runtime, navigation and rendering modules are unchanged. Leaf changes affect recording/proof consumer lanes, and this browser uses a separate OS-temp profile. No plausible attributed leaf cause. Full detached-base comparison launched at `d78282a7167ab5c9af26836539fd2cf1be0d3b94`, same configured check command, args and scope, with runner `--leaf` metadata to route artifacts from unregistered detached checkout. No env file opened or printed. Restored only the verification-generated change in `.claude/hooks/tests/context-loading-coverage.md` after the run.

### Completed detached-base comparison

Base `d78282a7167ab5c9af26836539fd2cf1be0d3b94`, terminal exit **1**. Fast exit 0 in 197.1 seconds. Core exit 1 in 295.7 seconds. Same `test:mpa-navigation` browser launch failure as leaf. Full run completed without interruption. Detached checkout removed with `git worktree remove --force`, directory absence confirmed.

Exact base command, with artifact-routing metadata only:

```sh
akrogon run-check --name verify -- --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/recording-consumers sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7a18301d-base-verify.log`. Terminal status: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-7a18301d-base-verify.exit`.

```text
framework:verify:rest-b      | test:mpa-navigation                   | mpa-navigation: skipping negative phase (main gates failed)
framework:verify:rest-b      | test:mpa-navigation                   | SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: browser_launch_failed: Error: Browser launch failed: process exited before announcing DevTools (code=1, signal=null)
framework:verify:rest-b      | test:mpa-navigation                   | {"name":"BrowserCoreError","code":"browser_launch_failed","retryable":true,"message":"Browser launch failed: process exited before announcing DevTools (code=1, signal=null)","context":{"binary":"/usr/bin/google-chrome-stable","profile":"/tmp/mpa-br-0nsbeK/browser-profile","reason":"process exited before announcing DevTools (code=1, signal=null)"}}
framework:verify:rest-b      | test:mpa-navigation                   | mpa-navigation: gate failed: script-execution
framework:verify:rest-b      | test:mpa-navigation                   | mpa-navigation: FAILED
framework:verify:rest-b      | test:mpa-navigation                   | Exited with code 1
```

Judgment: unchanged main reproduces the same browser launch failure on the same test and command. Neither browser runtime nor mpa-navigation code is changed by this leaf. This required check is red on base, so the attempt takes the base-red hold. No merged --check or push attempted. Completion context remains worktree-isolation/ISSUE.md and its four leaves. Siblings remain open, so no completion or broadcast is due. Removed the test-generated Python cache from the leaf after verification.

### Attempt disposition

Command exit 0.

```text
held framework on d78282a7167ab5c9af26836539fd2cf1be0d3b94: akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
held framework on d78282a7167ab5c9af26836539fd2cf1be0d3b94: akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

## merge — 2026-10-11, slot B: solo attempt 8eed6f81

Attempt `8eed6f81-1607-42c3-bc36-6d71e5b101e5`. Clean worktree, prior head `7d0bd516fc7b4c714afd6cc946857df44f24a169`, prior base `d78282a7167ab5c9af26836539fd2cf1be0d3b94`. Fetched and rebased 19 commits without conflict onto `36da94713f93fba18555956a3b8628181ef005af`. Resolved head `b98039b3297d32b4b8b9b097b529e8ff11814d9c`. Refreshed AKROGON_BASE equals target. Retired-lessons helper returned `none`. Config now passes DISPLAY, WAYLAND_DISPLAY and XDG_RUNTIME_DIR into check environment. No env files opened or printed. No carried members. All five checks covered by verify.

Exact command:

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Log: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/solo-8eed6f81-verify.log`; terminal status saved in matching `.exit` file.

### Green verification

Full configured merge verification exited **0** at `b98039b3297d32b4b8b9b097b529e8ff11814d9c`. Fast stage exit 0 in 249.7 seconds. Core stage exit 0 in 303.6 seconds. Prior browser-launch failure no longer reproduced with the updated constructed check environment. The outer root-state guard also passed. Terminal exit and full logs retained. Restored the verification-generated coverage report change and removed its generated Python cache, if present. No source changes or new commits in this merge pass. Sibling leaves remain open, so this solo attempt closes no completion owner.

`akrogon phase recording-consumers merged --slot B --check --attempt 8eed6f81-1607-42c3-bc36-6d71e5b101e5` exited 0 and returned `ok`. Trailer gate accepted; tested head recorded. Completion owner checked against worktree-isolation/ISSUE.md and current sibling states: all three siblings remain open.

Final `akrogon phase recording-consumers merged --slot B --attempt 8eed6f81-1607-42c3-bc36-6d71e5b101e5` exited **0**, returned `moved merged`, and emitted no issue/epic completion line. No broadcast due. Akrogon owned the push and state transition.
