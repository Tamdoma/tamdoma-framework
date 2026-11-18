# Brief: crashed-child-stop

## What

1. The live stop path judges a launched child that has no terminal stop on the ledger with the same transcript proof `recheck-completion.ts` uses today (`proveAbsentChildTerminal`), moved to shared hook infrastructure. It runs in `subagentstop-skill.ts` and in the receipt path of `posttool-skill.ts` once the worker's handback and shell obligations are met, in both orders (stop before receipt, and receipt before stop). Recovered child proofs reach completion as `recovered_children`.
2. When a bound, handed-back worker's stop still ends suspended only because a child cannot be proven ended, one notice reaches the orchestrator naming the child, the condition and the attempt's `replayCommand`. The notice is queued without finishing the dispatch, and it is shown before a `<task-notification>` prompt reports the batch.

## Why

#685: a forked network-research worker finished DONE, but 8 of its 13 background children crashed without a SubagentStop. Every parent stop was recorded `suspended`, nothing was printed, and the phase stalled until a manual `recheck-completion.ts` closed it at once. The live rule passes no child judge (`evaluateAgentStop`, `recordAgentStop` in `hook-state-tracking.ts`). The judge that proves crashed children ended exists only in recheck, so the live path refuses what recovery accepts.

## Done-criteria

1. A bound, handed-back worker whose launched child has a harness-ended transcript (terminal entry stamped before the worker stop, no open launch) and no ledger stop completes at its live stop with no recheck, and its completion record carries the recovered child proof. Shown for both receipt orders. Fails before the change (suspended), passes after.
2. A worker whose child transcript has no terminal entry, or a terminal entry at or after the worker stop, stays suspended, and the next orchestrator-visible hook output carries one notice naming the child, the condition and the replay command, including when that output answers a `<task-notification>`. A repeated stop with the same conditions adds no second notice. The dispatch stays open, and a later stop that completes still publishes its completion.
3. A worker still owing its handback, with a running shell, or with a child listed in the stop's task snapshot or holding an unresolved Agent launch stays suspended with no notice.
4. A child launched after the worker stop and before the receipt makes the earlier proof void: the dispatch stays suspended and no completion or notice is emitted from the old proof.
5. `recheck-completion.ts` keeps its current results on its existing cases and calls the shared proof. No second copy of the proof remains.
