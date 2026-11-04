# Brief: suspended-stop-supersede

## What

`recheck-completion.ts` replay for a dispatch holding `suspended_stop` checks the worker's lifecycle first. When the last stop event by position in the entry's `events` array has outcome `terminal` and no `start` event follows it, replay completes the dispatch from that terminal stop. It no longer re-judges the frozen `suspended_stop.background_tasks` snapshot, and no timestamp cut decides which stop counts.

## Why

#514: a worker launched two background shells, stopped while they ran (recorded suspended with both shells `running`), resumed after they exited and handed back DONE with a terminal stop. Replay kept re-judging the old snapshot (`recheck-completion.ts:348-352`), so `advance-phase` and `recheck-completion` refused forever and no supported command cleared it. A stop is recorded terminal only after `evaluateAgentStopBefore` judged that stop's own live tasks and children and found none running (`hook-state-tracking.ts:1553-1574`, `recordAgentStop`), so the later terminal stop already proves the shells ended.

## Done-criteria

1. A seeded hook state reproducing #514 (dispatch `suspended_stop` listing two shells `running`; lifecycle events: start, suspended stop, terminal stop with handback, no later start) makes `recheck-completion.ts` complete the dispatch, and `advance-phase.ts --from <phase>` no longer reports the worker running. Before the change, recheck reports `background shell ... still running`.
2. The same state with a `start` event after the terminal stop still refuses replay.
3. A lifecycle whose last stop is suspended, with shells running in the snapshot and no later terminal stop, still refuses replay with the shell condition, as before.
4. A terminal stop that follows the suspended stop in the events array but carries an equal `at` timestamp still supersedes it.
