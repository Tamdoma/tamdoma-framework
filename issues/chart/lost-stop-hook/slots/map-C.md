# Territory Map: lost-stop-hook (Slot C)

## Root cause

Two coupled faults deadlock walks when load pushes `SubagentStop` past 8 s:

1. **Producer timeout before stop write:** `.claude/settings.json:244-254` caps `SubagentStop` at `timeout: 8`. `.claude/hooks/posttool/subagentstop-skill.ts:87` (`recordAgentStop`) is the sole ledger `stop` writer, behind eager completion-engine imports (`:28`), `refreshLease` (`:59`, 5 s `LEASE_LOCK_TIMEOUT_MS`, `session-lease.ts:33`), full-transcript `resolveHandbackOffer` (`:75`), conditional `waitForForkComplete` (`:76-83`, 5 s `FORK_WAIT_MS`, `effort-evidence.ts:910`), and in legacy mode a 5 s `.hook-state.json` lock (`hook-state-core.ts:773`) plus `/proc` scan (`agent-ledger.ts:348-388`). After `:87`, it still runs another 5 s `waitForForkComplete` (`:171`) and `completeDispatch` (`:179`: 5+ locked writes, unit hashing, `git commit`). Under load (~80 in #865), 8 s cancellation precedes `:87`, leaving a start-only ledger and a `hook_cancelled` transcript attachment.
2. **Consumer cliff:** `.claude/hooks/scripts/recheck-completion.ts:585-602` (`replayForkAttempt`), `:650-668` (`replayForkCompletion`), and `:457-490` (`replayDeferred`) branch on ledger *presence*. Zero events use `legacyTerminalEvidence` (`:400-438`); start-only enters `rejudgeLatestWorkerStop` (`:305-358`), refusing at `:311-312` (`no recorded stop for agent`). Past `:312`, `bindAndClaimDispatchAttempt` (`hook-state-tracking.ts:912-915`) rejects `judged_latest_stop_index === -1` if any `start` exists. `stop-excluded-worker.ts:498-501,576-595` cannot close a live session's worker without marking it killed.

**Loop:** Lost stop -> open `skill_dispatches` -> `advance-phase` refuses -> rerun under new handoff id (double spend) -> `advance-phase` still refuses attempt 1 -> walk stalls until a dummy resume triggers another `SubagentStop`.

## Material forks

### F1. What proves a start-only worker (`start`, no `stop`) is terminal in `recheck-completion.ts`?
- **1a. Unified transcript terminal proof (pick):** On no `stop`, run `legacyTerminalEvidence` (no open launches, `SubagentHandback` or not-offered `end_turn` reply, skipping `hook_` trailers), require no ledger `start` after the terminal timestamp, and guard `bindAndClaimDispatchAttempt` on unchanged latest ledger event position. *Reason:* Transcript is worker-owned content (`1a`); live workers end on `tool_use`/`tool_result`/open launches. Removes the 0-event vs 1-`start` cliff and deletes `taskStopWithoutLedgerStop`. *Later risk:* A worker paused on `end_turn` before a follow-up could close if recheck runs mid-pause.
- **1b. Require a `SubagentStop` `hook_cancelled`/`hook_non_blocking_error` trailer after the terminal entry:** Separates cancelled hooks from live workers. *Later risk:* Couples to undocumented attachment schema; breaks if Claude Code omits/renames it or drops stops silently (`TaskStop`, SIGKILL).
- **1c. Synthesize a ledger `stop` or close via `stop-excluded-worker`:** *Later risk:* Second writer breaks `1a`; `killed run` wastes outputs.

### F2. Producer fix on `SubagentStop` (no timeout raise, `5a`)?
- **2a. Replay-only:** Leave `subagentstop-skill.ts` untouched. *Later risk:* Violates producer-first (`Q3=3a`); loaded runs keep timing out and burning duplicate batches.
- **2b. Slim and reorder `SubagentStop` (pick):** Drop/defer `refreshLease` before `recordAgentStop`, stop blocking `recordAgentStop` on 5 s `waitForForkComplete`, and lazy-import `skill-completion.ts` only for bound terminal dispatches. *Reason:* Cuts pre-stop path to ms while keeping live auto-completion and proportional scope. *Later risk:* `completeDispatch` (`git commit`, locked writes) stays inside 8 s, so post-stop timeouts stay possible (recoverable via replay).
- **2c. Delete `completeDispatch` from `SubagentStop` (`4a` in full):** Hook only records stops (or is deleted); `advance-phase`/step-close owns forked completion like `inline-dispatch-finish` (`posttool-skill.ts:302-313`). *Later risk:* Broad blast radius across auto-advancing phases, early-stop drain, and live suites; separate epic unless `4a` is cashed now.

### F3. Scope across replay routes and ledger launches?
- **3a. One shared no-stop helper across `replayForkAttempt`, `replayForkCompletion`, and `replayDeferred` (pick):** Deletes `taskStopWithoutLedgerStop` (`recheck-completion.ts:461-468`), keeps deferred handback-only, refuses non-empty `entry.launched_agents` or unclosed transcript launches. *Reason:* Single contract (`3a`); refuses unsafe child recovery without a `background_tasks` snapshot. *Later risk:* Start-only workers that spawned sub-agents still need resume/rerun.
- **3b. Also run `proveAbsentChildTerminal` on `launched_agents` without a stop:** *Later risk:* Lacks `workerStopAt` and `background_tasks`, leaving live child shells unprovable.
- **3c. Patch only `replayForkAttempt`:** *Later risk:* Leaves post-claim timeouts (`replayForkCompletion`) and `replayDeferred` inconsistent.

## Practitioner questions

1. If `SubagentStop` times out between `claimDispatch` (`skill-completion.ts:205`) and `finalizeDispatchRecord` (`:474`), does the 5-min `RECHECK_CLAIM_LIVE_MS` lockout (`recheck-completion.ts:103,709`) block immediate recovery?
2. After a duplicate rerun overwrote `site-1..site-10`, does replaying attempt 1 via `evaluateAttempt` (`skill-completion.ts:285`) keep `unit-outcomes.json` current or regress attempt 2's hashes?
3. Do real host `<task-notification>` shell completions always match `entry.launched_shells` ids?
4. Was consumer `cddfcc1` still in legacy ledger mode (`/proc` scan + 5 s lock in `recordAgentStop`)?

## Lifetime pitfalls & removals

- **`bindAndClaimDispatchAttempt` rejecting start-only records** (`hook-state-tracking.ts:912-915`): guard on unchanged latest event position instead of rejecting all `start` events for `-1`.
- **Equal-ms resume race** (`LESSONS.md:25`): reject `start` with `at > terminalAt` and check unchanged event count under lock; a resumed `user` prompt also nulls `inspection.terminal`.
- **Half-claimed timeout in `completeDispatch`:** slim `SubagentStop` (2b) and test stale-claim recovery.
- **Post-rerun outcome collision:** test replaying attempt 1 after attempt 2 passed.

## Earlier decisions touched

- `issues/chart/lost-completion-replay/forks/lost-receipt.md` (Q1.3, line 43) & `.claude/hooks/tests/lost-receipt-replay.test.ts:767-778`: rejected start-only transcript fallback ("widens the terminal rule"). **New evidence:** #865 loses stops after `start`; re-decide (`2a`).
- `issues/chart/satellite-walk-unblock/forks/dispatch-close.md`: higher `LOCK_TIMEOUT` rejected (**stands**, `5a`); dropped stop retry assuming replay closes lost stops (**new evidence against** for start-only).
- `issues/chart/stale-dispatch-close/forks/forked-final-reply.md` & `dead-session-close.md`: no synthesized stops; no superseding unfinished records (**stand**).
- `issues/chart/hook-budget/forks/hook-work.md` (Q3) & `issues/chart/hook-state-writes/forks/shape.md` (1a): kept `completeDispatch` in `SubagentStop` (**new evidence** pre-stop waits/imports bust 8 s).
- `issues/open/walk-stop-truth/EPIC.md` (`shell-stall/ISSUE.md`): running-shell notices; orthogonal.
- `learnings/LESSONS.md:25,29,90` (`2026-10-17-held-stop-event-order.md`, `2026-10-18-outcome-store-attempt-idempotent.md`, `2026-09-18-forked-receipt-background-optional-taskstop-no-subagentstop.md`): position order and outcome idempotency **stand**; TaskStop's missing-stop fix is **new evidence** that missing-stop recovery is one class.

## Smallest free observations

1. **Real `hook_cancelled` shape:** grep one line in `~/.claude/projects/` transcripts to confirm `isHookTrailer` (`effort-evidence.ts:227`) and `lastEntryClosesRun` (`:424`).
2. **Pre-stop latency:** time cold import of `subagentstop-skill.ts` vs `agent-ledger.ts` and check legacy `/proc` scan (`agent-ledger.ts:260`).
3. **Refusal test:** verify `lost-receipt-replay.test.ts:767` seeds no worker transcript (live workers still refuse).
4. **Post-rerun replay:** run `evaluateAttempt` in a scratch test with attempt 2 complete, then replay attempt 1.
