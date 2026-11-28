# Rebuttal B: lost-stop-hook merged map

Paths are under `.claude/hooks/` unless they start with `issues/`. I agree with every leaning (1a, reject 1b and 1c, 2a). Four points.

- R1. Correction to my own map, in the merged notes' favor. B V1 and K1 said the recheck gate is the only blocker. That is wrong. C is right: `infrastructure/hook-state-tracking.ts:912-915` rejects `judged_latest_stop_index === -1` when any start exists, so `replayForkAttempt` would still refuse after the gate change. Drop B V1.

- R2. Disagreement on the shape of that guard in 1a. "Guards on an unchanged latest ledger event position instead of rejecting -1" should replace both branches at `:912-918`, and must not become a third branch. Ledger events are only `start` or `stop` (`infrastructure/hook-state-core.ts:611`). One comparison therefore covers all three cases: the position of the ledger's last event at write time equals the judged position, with -1 for no entry. For a judged stop this equals today's check (same stop, no start after). The field then names the judged latest event, not the stop. Net removal.

- R3. Dropped: B E2. `issues/chart/satellite-walk-unblock/forks/dispatch-close.md:26` dropped a retry for a lost SubagentStop "because the repaired replay closes the record without it". #865 shows that premise false for start-only entries. The retry stays dropped, but the chart should record that 1a is what makes the reason true. Otherwise the next reader sees two charts that contradict each other.

- R4. Dropped: B E6, a landing contact. `issues/open/walk-stop-truth/step-halts/halt-record` is `ready-for-solve` (`state.yaml:2`) and its `brief.md:19` adds a `NO_LOG` record that "replays through `recheck-completion.ts`". Both leaves edit the replay routes of the same file. This is merge order only, with no blocked-by.
