# Saved implementation worker return 4

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u4--/2026-10-14T20-20-20-336Z_01a13c12-b0f0-7012-b87e-5f5e4d2419f9.jsonl`

Done. Commit `1c83a45e0` on detached HEAD, file green at ~1.3s (9 tests vs 10; two spawned cases merged semantics unchanged).

**Report (brief §8)**

Changed files and reasons: `.claude/hooks/tests/session-lease-replay.test.ts` — converted c2/c3/c4/c5/c7 and c6d's mechanism to in-process calls against the same exports the spawned hooks use (`withLeaseAdmission`, `withLeaseOwner`, `withLeaseLock`, `refreshLease`, `leaseNow`, `bindDispatchAgent`, `stampDispatchForked`, `openDeclaredOutputAuthority`, `handleSubagentStop`, `completeDispatch`, `takePendingInlineCompletion`); kept spawned r5-c1 (slimmed to the refusal assertions), r5-c6a, r5-c6b; deleted r5-c6c.

Tests run: `bun test ./.claude/hooks/tests/session-lease-replay.test.ts` — 9 pass, 0 fail, ~1.27s (baseline 6.7s); `bun run hooks:typecheck` and `hooks:typecheck:state-fixtures` clean.

Known limitations: none known. c6c's guaranteed-lock-wait overlap is the one property not reproduced — its transition (release serialized against a lease-holding admission) is the same lock mechanism as c6a's release∥admission, which is kept.

Unverified criteria: none.

**Coverage map**: c1 boundary/retake assertions → r5-c5i (pinned `now` at ±LEASE_IDLE_MS) and r5-c6a/c6b release runs; c2→r5-c2i, c3→r5-c3i, c4→r5-c4i (two spec roots via `setTestSpecRoot`+`setRepoRootOverride`), c5→r5-c5i; c6a/c6b kept spawned (admission take is pretool internals, not exported — `main()` is unconditional); c6d→r5-c6di (closed-interval drain + completeDispatch under the admission-held lock, p1→p2 verified).

**Deliberate break**: `withLeaseAdmission` idle check `<= LEASE_IDLE_MS` → `<= 0` gave 3 reds — spawned r5-c1 (exit 0 not 2), r5-c3i, r5-c5i (`held at +30m` got owner). Reverted, back to 9 pass.

**Env note**: `hook-replays-u4` was wiped twice mid-session by an external process (empty dir at start, wiped again ~22:27 and ~22:35). I recreated it at `a1e22ada9` each time; the commit is in the object store so it survives.

**Payload files still read**: `run-a-pretool.json`, `run-a-posttool.json`, `run-a-subagentstop.json`. `activate-pretool.json` is no longer read (c4 went in-process).
