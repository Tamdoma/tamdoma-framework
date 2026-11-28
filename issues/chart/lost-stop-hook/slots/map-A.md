# Map A: lost-stop-hook (#865)

Written before reading map-B.md or map-C.md.

## Root

The SubagentStop hook is the only writer of a worker's ledger `stop` event, and its own waits can exceed the 8 s limit the harness enforces before that write happens. `.claude/settings.json` SubagentStop `timeout: 8`. `subagentstop-skill.ts` `handleSubagentStop`: when the handback offer reads unknown it calls `waitForForkComplete` (up to `FORK_WAIT_MS = 5000`, effort-evidence.ts:910), then `recordAgentStop`, which takes the hook-state lock (`LOCK_TIMEOUT = 5000`, hook-state-core.ts:773). 5 s + 5 s plus bun start under load can pass 8 s, so the harness cancels the hook (#865: `hook_cancelled`, durationMs 8831, timeoutMs 8000, load about 80) and the ledger keeps only `start`. `recheck-completion.ts` `rejudgeLatestWorkerStop` then refuses `no recorded stop for agent` (recheck-completion.ts, the `stopOffset === -1` branch), so nothing can close the attempt. The rerun under a new handoff id passed, but `advance-phase` still refused on the first attempt's unfinished record.

## Forks

F1. How does a finished worker whose stop hook was lost get closed?
- (a) recheck-completion judges a ledger start with no stop from the worker transcript, with the rule already used for pre-ledger records (a transcript with no async Agent or background Bash launch that ends on its own successful handback, or on its own end_turn when no handback was offered), plus no recorded child start after it. Re-decides the 2026-11-02 rejection in issues/chart/lost-completion-replay/forks/lost-receipt.md ("widens the terminal rule"). New evidence: the hook can be lost by its own timing, so the ledger cannot be the only stop record; the transcript is written by the worker itself and only grows (signposts 1a, 3a). Risk: a worker still running whose transcript happens to end on a handback; removed by requiring the harness's own `hook_cancelled` SubagentStop line or by the existing still-running checks.
- (b) Producer only: the hook writes the stop before any wait, so a cancelled hook still leaves a stop. Risk: the stop needs the offer judgment; writing it unknown first means a second write and a re-judge path.
- (c) Both.
Pick: (c) narrowed: (b) as "the waits fit inside the limit by construction" plus (a). Signpost 4a: fix at the producer first, but the producer cannot prevent a harness cancel under load (bun start alone), so the replay needs a route that does not depend on the hook.

F2. Does the hook's own wait budget change?
- (a) One shared deadline: the fork wait and the lock wait draw from one budget below the hook limit, and the stop write comes first when the budget runs low.
- (b) Drop the fork wait from the hook; the re-judge reads the transcript later (it only grows).
- (c) Nothing; F1a alone.
Pick: (b). Removing over adding: the fork wait exists only to get the offer right at stop time, and the replay already re-resolves the transcript. Needs a check of which live paths depend on the offer at stop time (the suspended-notice path).

F3. After a rerun under a new handoff id passes, does the stuck first attempt still hold the phase?
- (a) A passed attempt covering the same units supersedes an earlier unfinished attempt for advance-phase.
- (b) No change: once F1 closes the first attempt, advance-phase passes.
- Pick: (b). One cause, one fix; a supersede rule adds a second truth about which attempt counts.

## Practitioner questions

- How often does the harness cancel hooks under load, and does it cancel at start or mid-write (a torn write)? Hook-state writes are rename-atomic, so a cancel mid-write leaves the old file.
- Is the 8 s limit the harness default or ours? Ours (settings.json); 5a forbids raising it as a fix.

## Pitfalls

- Closing a worker that is still running: the transcript rule must keep the "no later start" and launched-shell checks the ledger route has.
- Two terminal judges drifting: the transcript rule must be the same function the pre-ledger route uses (signposts 3a one contract).
- Tests that sleep to force a timeout: prove with a recorded transcript and a ledger fixture holding start only, no timing.

## Earlier decisions touched

- lost-completion-replay/forks/lost-receipt.md Taken: "A ledger start with no stop stays unresolved naming the missing stop" and the rejected transcript fallback. Reopened under signpost 3a.
- satellite-walk-unblock/forks/dispatch-close.md: raising LOCK_TIMEOUT rejected.
- open epic issues/open/walk-stop-truth: overlap to check (running shells, missing logs).

## Free observations needed

- A worker transcript with a `hook_cancelled` SubagentStop record: find one on this host (grep claude project transcripts for `hook_cancelled`) to see its exact shape.
- The pre-ledger transcript rule's function name and its tests in recheck-completion.ts.
