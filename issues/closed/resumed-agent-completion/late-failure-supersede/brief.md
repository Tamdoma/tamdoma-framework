# Brief: late-failure-supersede

## What

On the units path of `advance-phase.ts`, a failed record is superseded by a clean completion of the same worker (matched by the handoffs' `skill`, same blueprint and phase) that opened after the failed record opened, when every unit of the failed record is proven complete at the current revision. Gate records without units keep the opened-after-closed rule.

## Why

#314: round-1 slot workers resumed after round 2 completed their units closed after every clean round-2 run, so `recordSuperseded` never found a later-opened clean run and `content-writing` could not close. The rule also compared slot names, so reruns through other slots never matched.

## Done-criteria

1. A failed units-path record that closed after a clean same-worker rerun opened, with all its units complete at the current revision, no longer blocks `advance-phase.ts`; the same state is refused on the base commit.
2. The rerun matches by worker skill even when it ran through a different `meta-batch-slot-N` than the failed record.
3. When a unit of the failed record is not complete at the current revision, the failure still blocks.
4. A failed gate record without units is still superseded only by a clean run opened after it closed.
