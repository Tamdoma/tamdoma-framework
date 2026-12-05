# Brief: deferral-unit-supersede

## What

`advance-phase.ts --from <phase>` stops listing a `deferred_progressions` entry once every unit of its handoff is proven complete and current by a later clear dispatch of the same skill, whether one rewrite or several supplied the proof. Phase advance deletes the closing phase's deferred progressions, as it already does for its effort failures.

## Why

#1010: a batch worker handed back DONE with its own shell running, so its progression was deferred (EFFORT_UNVERIFIED). A round-2 rewrite of the same six units completed verified, yet `advance-phase` still refused. The only retire rule matches an equal handoff path, and a rewrite writes a new handoff. The phase closed only after a hand edit of `.hook-state.json`.

## Done-criteria

1. After a deferred batch's units are all rewritten and proven complete by one later same-skill dispatch with a new handoff path, `advance-phase.ts --from <phase>` advances with no edit to hook state.
2. The same holds when the units are rewritten across two later dispatches.
3. A deferral keeps blocking when any of its units is unproven, when the only later completion covers other units, when the only proof is the deferred dispatch's own outcome, and when its handoff yields no units, and when the deferral has no recorded opening time. (A,B)
4. After a non-final phase advances, (A,C) hook state holds no `deferred_progressions` entry whose handoff belongs to the advanced phase, and a later walk's close of the same phase is not refused by it.
