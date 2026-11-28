# Final-shape check: close-lost-stop (Slot C)

1. **Missed `events: []` ledger entry (refuses finished worker):** `recordHandback`, `recordShellLaunch`, or `recordAgentLaunch` (`hook-state-tracking.ts:1766-1825`) creates a ledger entry with `events: []`. If both `SubagentStart` and `SubagentStop` are lost, `events.at(-1)` is `undefined`, not `'start'`, so `1a` as written still hits `rejudgeLatestWorkerStop` (`recheck-completion.ts:311-312`) and refuses `no recorded stop`. Use `entry === undefined || entry.events.at(-1)?.kind !== 'stop'` (applying the `start`/timestamp/`launched_agents` guards whenever `entry !== undefined`; latest event position is `-1` for empty/absent).

2. **Timestamp guard breaks existing no-ledger and TaskStop tests:** `phase-advance-replays.test.ts:2473-2511` (`trailer-c4`), `lost-receipt-replay.test.ts:521-537`, and `effort-evidence-reconcile.test.ts:139-145,353-366` (`taskstop-start-only`, which calls `recordAgentStart` with untimed `handbackTailEntries`) omit `timestamp`. Gate the `timestamp` requirement on ledger `start` presence (so no-ledger fixtures stay green) and update `effort-evidence-reconcile.test.ts:353-366` to stamp its handback after `recordAgentStart`.

3. **Missed tests and direct caller:**
   - `phase-advance-replays.test.ts:1477-1498` and `:1769-1788` (plus `lost-receipt-replay.test.ts:767-790`) assert `still running` on `[stop, start]` with untimed transcripts; under `1a` they route to `legacyTerminalEvidence` and fail their regex unless they update (and the post-terminal-start refusal keeps `still running`).
   - `lost-receipt-replay.test.ts:1166-1233` calls `bindAndClaimDispatchAttempt` directly with `judged_latest_stop_index` (`:1176`) and must update with the rename.

4. **Equal-ms resume (`LESSONS.md:25`) and `2b` placement:** Reject `start.at >= terminalAt` (not only `>`) so equal-ms resumes fail closed. In `2b`, place `refreshLease` directly after `recordAgentStop` (`subagentstop-skill.ts:91`, before the `!dispatch` return at `:94`) so held and suspended stops still refresh.
