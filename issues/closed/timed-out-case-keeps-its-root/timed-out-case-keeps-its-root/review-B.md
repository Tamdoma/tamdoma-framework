# Slot B review

- Base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`
- Reviewed head `cd43e94d8f0f10050259f82757e14a43357ac85c`
- Verdict `fix`

## Fix

C1's `test:satellite-update-discard` proof can pass when the timed-out case fails to publish its snapshot or clean up. `late-case.fixture.ts:40–45` resolves `lateCaseDone` from `finally`, so case 2 treats a rejected `createFixture()` as completion. Case 2 only checks its own root, and the parent accepts the expected timeout, case 2 pass and exit 1. Using the existing child runner, I injected two deliberate breaks without changing the branch. Skipping the discard root's cleanup and throwing from its first `publishSnapshotIn` both produced `['TimeoutError', null]` and exit 1, with a discard root left behind in each run. Bun printed the late rejection outside the cases, so the parent's JUnit checks could not see it. The control left no discard root. This hits brief criterion 1, which requires the timed-out case to write and clean up before case 2 verifies its own state.

Use the existing child fixture and promise to carry the late outcome to case 2. Have case 2 verify that the late body produced a snapshot under its own root and removed that root, while preserving the current case's env and file checks. Show the same proof rejecting an interrupted publish and skipped cleanup. `check review-b-c1-late-completion: 0 implementation/check-review-b-c1-late-completion-1795065000426-324595.log` records the probe and its observations.

## Verification

- C1. The unmodified suite passed on the reviewed head with `CLAUDECODE=1`, 53 pass. The planned red run failed at case 2's initial env. The three deliberate breaks in `plan.md` show the checks catch missing baseline restore, stale env restoration and writes into the next root. They leave the late-completion gap above. `check review-b-c1: 0 implementation/check-review-b-c1-1795065045028-341275.log` and `implementation/check-c1-head-1795063913960-3789720.log`.
- C2 and C3. The exact isolated harness command passed on the reviewed head, 10 pass. Read the planned red and deliberate-break logs for missing cleanup, cache resets, owner checks and the plain Bun guard. `check review-b-c2: 0 implementation/check-review-b-c2-1795065032617-341274.log` and `implementation/check-c2-head-1795063906535-3788253.log`.
- Configured `cheap`. Review-head receipt `34e7d2ed` records exit 0. The D7 comparison shows 217 pass at base and nine cases failing on the pre-repair head. The repaired hooks suite shows 5,678 pass and zero failures. `implementation/check-cheap-1795064814868-192708.log`, `implementation/check-base-three-1795064525110-4050767.log`, `implementation/check-head-three-1795064537279-4061352.log` and `implementation/check-hooks-selftest-2-1795064775837-38230.log`.
- C4. Accepted the proof-command correction. `akrogon.yaml` assigns `bun run framework:verify` to `merge_checks`, and the runner selects those commands only in merge scope. Base receipt `9c22d192` executed that exact command in a clean verify worktree and exited 0. The proof keeps the same cases and failure behavior. The reviewed head still needs the merge receipt. The `cheap` receipt and `hooks:selftest` cover separate commands.
- The preload and snapshot changes follow D1–D5 and preserve the default snapshot caller's `rootSpecDir()` lookup. The hook area now documents the restored variables and cache reset. Its named source paths resolve in the checkout, including `scripts/recheck-completion.ts` and `tests/harness/run-hook.ts`. The named runtime ledger paths are generated state. The satellite runbook's existing control-root layout remains accurate. No covered operations or counts apply.
- The added Bun console lesson is supported by the recorded planning probe and the green rerun under `CLAUDECODE=1`. The C1 completion probe exposes a separate limitation of the per-case report, recorded in `learnings/history/2026-11-19-bun-timeout-report-omits-late-failure.md` in the registered checkout.

## Test-Change trailers

Checked `origin/main..HEAD` against Akrogon's `src/test-files.ts` path rule. Every edited existing test path has a trailer.

| Commit | Trailer path | Source judgment |
| --- | --- | --- |
| `08a250744` | `.claude/hooks/tests/temp-project-root.test.ts` | Adds cases for C2 and C3. Existing expectations are unchanged. The two new child-proof files need no trailer. |
| `7ce1d511f` | `.claude/hooks/tests/harness/spec-sandbox-preload.ts` | Design decision 1 requires the env and cache reset. |
| `7ce1d511f` | `.claude/hooks/tests/harness/temp-project-root.ts` | Design decisions 2 and 3 require owner checks and cache resets. |
| `53103c33f` | `.claude/skills/admin-satellite-discard/test/fixture.ts` | Design decision 4 requires the explicit fixture root. |
| `5a5059d5a` | `.claude/skills/admin-satellite-discard/test/fixture.ts` | Updates the comment to name the call required by design decision 4. |
| `bf3e6221c` | `.claude/hooks/tests/deliverable-verification.test.ts` | D7 base/head logs confirm that later cases depended on an earlier bind. The fix preserves the assertions. |
| `bf3e6221c` | `.claude/hooks/tests/context-paging-walk.test.ts` | D7 base/head logs confirm the extension case depended on a prior bind. The fix preserves the assertion. |
| `bf3e6221c` | `.claude/hooks/tests/client-voice-spine.test.ts` | D7 base/head logs confirm the four ecommerce read cases depended on a prior bind. The scoped setup preserves their assertions. |
| `cd43e94d8` | `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` | Locked C1 requires the child invocation that the original guard rejected in `check-hooks-selftest-1795064478100-3911826.log`. The single-file exception preserves the guard for other files and passes in `check-d7-four-1795064654251-4183900.log`. |

## 2026-11-19 check.repair

Repaired review A's F1 in `a2eabb42c6bee7782fec8879ec2dac616f3ce40e`. `editorial-identity-e2e.test.ts` binds its shared root in the suite's `beforeAll`, so the preload captures that root for both cases. The fix changes setup and preserves the assertions. The original repair sweep covered hooks and discard. Review A's additional sweeps covered 59 direct-binding files and 60 helper-using files outside hooks, and found this one failure (`check-a-c4-outside-hooks-1795065140873-282580.log` and `check-a-c4-helpers-1795065326782-386985.log`).

- Red on `cd43e94d8`. `check a-entity-head: 1 implementation/check-a-entity-head-1795065172585-383478.log` shows `INIT_CONTROL_ROOT_MISMATCH` in the second case.
- Green on `a2eabb42c`. The identical isolated file command passed both cases. `check repair-b-entity-file: 0 implementation/check-repair-b-entity-file-1795065427502-459701.log`.
- Green on `a2eabb42c`. The configured `bun run test:entity-identity` lane passed all 51 tests. `check repair-b-entity-suite: 0 implementation/check-repair-b-entity-suite-1795065427587-459700.log`.

C1–C3 retain their previous runs because their inputs did not change. C1 still needs the proof below. The full C4 clean-worktree run is pending at merge.

## Handed to A

- C1 is missing a proof assertion on the existing child `bun test` and fixture. Have case 2 observe that case 1 published a snapshot in its own root before cleanup and that cleanup removed that root. Preserve the checks on case 2's env and files. Use the deliberate snapshot failure and skipped cleanup from `implementation/check-review-b-c1-late-completion-1795065000426-324595.log` to show the added proof goes red.

## 2026-11-19 check.review after check.fix

- Reviewed base `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1` and head `dd72160c4d4414736087df2fa0084e4ae68c3e20`. Verdict `ready`.
- The range-diff from the previous review shows all seven original patches match after the refresh. It adds the rebased identity repair `4a0a894b2` and the C1 proof repair `dd72160c4`. `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1795065701044-738931.log`.
- C1 is resolved. Case 2 receives the timed-out body's outcome, checks that both `current.json` files existed under the late root before cleanup, and checks that cleanup removed that root. The assertions for case 2's own env and files still run. The parent test goes red on both deliberate breaks, with case 2 identifying either a failed publish or a root left behind. `check fix-c1-break-publish: 1 implementation/check-fix-c1-break-publish-1795065563238-609643.log` and `check fix-c1-break-cleanup: 1 implementation/check-fix-c1-break-cleanup-1795065561782-608127.log`.
- C1–C3 used the planned commands on the reviewed head. The discard suite passed 53 tests and the isolated harness passed 10, including the plain preload check. `check fix-c1: 0 implementation/check-fix-c1-1795065617581-669698.log` and `check fix-c2: 0 implementation/check-fix-c2-1795065617864-692208.log`.
- Review A's F1 remains resolved. The rebased patch matches B's original repair and all 51 editorial identity tests passed on the reviewed head. `check review-b-rebased-entity: 0 implementation/check-review-b-rebased-entity-1795065724733-744790.log`.
- The two added `Test-Change:` trailers cite their affected paths and sources. `4a0a894b2` cites D7 and the original identity test failure. `dd72160c4` cites brief criterion 1 and the reproduced proof gap. Both preserve existing expectations. No documented behavior changed in the repair.
- The reviewed head has a green configured `cheap` receipt `6d7394f8`, with exit 0 in `implementation/check-cheap-1795065647926-692747.log`. The full C4 `framework:verify` proof is pending at merge under the accepted command correction.
