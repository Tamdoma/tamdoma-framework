# Review-B: session-lease (check.review)

Base: `5202335b888f64b2f481ba7cead9dfc56327d0aa`
Reviewed head: `500ee4e321a14dae906f1ed933fdf76a10693bb2` (tree clean)
Scope: 29 files — new `session-lease.ts`, `release-session-lease.ts`, `activate-pretool.json`, `session-lease-replay.test.ts`, `session-lease-held.test.ts`; edited pretool/posttool/progression/CLI/approval/refresh/harness/tests/checksums. No AREA.md in diff. Blind review; peer review not read. `debate: no`, so missing debate artifacts expected.

## Against plan and design

- D1: lease at `rootSpecPath('orchestrator','session-lease.json')` with own `.lock`, O_EXCL 5s/50ms/10s plus PID check, `LEASE_IDLE_MS` 31m, throttle 60s, lock-order header, no cache, unparsable-as-absent with WARN, temp+rename writes. Workspace state unmoved.
- D2: `isLeaseScoped` pure per spec (slot, handoff+hasHandoff via cached registry, activate-workspace). Admission uses `invocation.handoff!==null`, receipt uses `argsPath!==''`, progression uses `record.handoff_path!==''`. Nothing stored, no record field added.
- D3/D4: pretool refreshes after parse, wraps scoped admission before reconcile through declared-output, body returns `AdmissionOutcome`, exits after release, refusal names owner/ISO/script, `held` threaded reconcile→completion→progression, outermost-only create/invalidate in `finally`. Non-scoped and non-Skill skip. Refusal changes no slot/window/dispatch/cohort/progression (verified byte-identical in R5).
- D5: `withLeaseOwner`/`withLeaseLock` with `held:null` outermost vs validate-without-locking, `owned-by-other` vs `unowned`, absent/expired runs zero callbacks and never takes/renews, owner check never takes, `leaseNow` test-clock override, INFO on takeover naming previous owner.
- D6: refresh in all 12 covered entries (pretool/posttool skill plus 10 fan-out), guarded non-null, try/catch never-throwing, unlocked skip under 60s, locked re-read owner-only write, never creates. Executor untouched by design.
- D7: scoped receipt binds inside `withLeaseOwner` with no held-stop completion on refusal; non-scoped binds directly under foreign lease. `completeDispatch` gates only blueprint `withProgression` for non-null scoped dispatches; effort recorded before the gate; null and direct ungated per design.
- D8: `approveCheckpoint`, `advance-phase`, `enter-blueprint` wrap `withProgression` in `withLeaseLock`, no owner check, usages unchanged. Satellites covered via shared approval, no edits.
- D9: release takes no args (exit 2 on stray), reads no session, under lock deletes and prints previous owner+ISO or `no lease held`, exit 0 both ways.
- D10/AC12: R5 10 tests map group by group (refusal+byte-identical, idle 31m+1s and instant-after-release, fork not refused, late receipt/stop/nested, reads/non-scoped never refuse/never take, positional binds leaseless+foreign, activate refused/takes, switch keeps owner, second-root worktree separate, delayed refresh inert, 59s holds 30m frees past 31m, races vs admission/binding/completion/advance/approval with no lock left, release-waits-during-enforcement, in-admission reconcile advances p1→p2, post-release unowned creates nothing, expired runs zero callbacks, async contender via `Bun.spawn`). Real entries spawned, no mocks of the unit under test, session-B derivation noted in-file.
- D11/AC13: held tests prove nested reuse without second acquire, unrelated contender waits then runs (separate process, Promise gate ordering), rejected/throwing leave no active context and no lock with next call acquiring, absent+expired return `unowned` with zero runs and unchanged bytes.
- AC14: report shows typecheck exit 0, selftest 1862/0, verify exit 0, contracts ok, parity 17/0.
- Design exclusions hold: no stored eligibility, no CLI session identity, no session env (only `TAMDOMA_TEST_NOW_MS`), no takeover naming a session, no lease at session start, no lease for non-workflow, no record/gate/state.md scoping (hook-state-core untouched), no SubagentStart hook.

## Docs and fixture

- No documented behavior changed: no existing page promises second-session dispatch, and the refusal message itself names the release script.
- Fixture verified independently: 10 top-level keys, identical set to `run-a-pretool.json`, Skill PreToolUse for `admin-activate-workspace` with positional `args` string.
- Checksums surgical: 16 implementation + 3 new + `run-hook` + 5 repaired test entries rehashed via `generateChecksum`; the only same-hash line is the comma shift on `validate-progression-tuple.ts` from appended keys. No unrelated widening.

## Verification (reviewer reruns at head)

- `bun test ././.claude/hooks/tests/session-lease-replay.test.ts ././.claude/hooks/tests/session-lease-held.test.ts`: 14 pass, 0 fail.
- `bun run hooks:typecheck`: exit 0.
- `bun run hooks:parity`: 17 pass, 0 fail.
- Full suite not rerun; report evidence is complete (selftest 1862/0, verify exit 0) and the tree is unchanged since it.

## Findings

No Fix. Two nits:

- N1: `posttool-skill.ts` scoped receipt with null `session_id` skips bind silently (no emit), while every other lease refusal emits `session-lease-refused` INFO. Reason: a dropped receipt with no log line hides diagnosis; prod always carries `session_id`, so unreachable there, but one INFO would match the other paths. Optional one-line emit.
- N2: `leaseNow()` returns `0` for `TAMDOMA_TEST_NOW_MS=""` (`Number("")` is finite). Reason: test-only env never set empty by the harness, but an empty export would silently force epoch 0 and confuse expiry into always-expired; a `trim()===''` guard returning `Date.now()` removes the footgun. Optional one-line guard.

## Verdict

`nits`
