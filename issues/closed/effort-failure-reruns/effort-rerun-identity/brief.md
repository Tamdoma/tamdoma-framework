# Brief: effort-rerun-identity

## What

Change effort-failure recovery so that the rerun each block message asks for can run and clears its failure:

- the effort-failure rule admits a Skill spawn that reruns at least one open pinned mismatch failure, instead of requiring it to match every open failure;
- admission and clearing use one rerun identity, keyed on the skill's argument kind;
- every place that resolves effort on verified evidence clears its own dispatch's failure plus every failure that identity matches, including the record-less completion paths used by positional skills and by handoff dispatches whose record is pruned or already claimed.

Observable outcome: with two or more mismatch failures on different handoffs (or skills), each failure's rerun is admitted, its verified completion clears only that failure, unrelated spawns stay blocked while any remains, and the phase advances once all are cleared.

## Why

Tamdoma/tamdoma-framework#324: nine `write-satellite-batch` mismatch failures on different handoffs blocked every rerun, because `verification-gate-failure.ts` admits a spawn only when it matches every open failure and a spawn carries one handoff. The only clear path is that blocked rerun, so the phase could not close without a hand edit of `.hook-state.json`. Charting also found admitted reruns that can never clear: a differently spelled handoff path, every positional pinned skill (14 `admin-*` skills), and verified completions that run without a dispatch record.

## Done-criteria

1. With two pinned mismatch failures for the same skill and phase on different handoffs, a Skill rerun of either handoff is admitted, while an unrelated skill, the same skill on a third handoff, and the same skill in another phase are blocked with every open failure listed.
2. With pinned mismatch failures on two different skills, a rerun of one failure is admitted.
3. A verified rerun of one of two same-skill failures, under a new dispatch id and a different spelling of the same handoff path, clears only that failure; a mismatch rerun leaves it open.
4. For a positional pinned skill whose failure stored raw args, a rerun of the same skill and phase is admitted, and its verified completion through the record-less inline path clears the failure.
5. A verified handoff rerun whose dispatch record is already claimed clears the matching older failure, both through the pretool record-less path and through `effort-evidence-reconcile.ts` (pending entry and deferred progression).
6. In the #324 sequence (two mismatches on different handoffs in one phase), phase advance refuses naming the remaining failure after the first verified rerun, and succeeds after the second.
7. A handoff skill's failure with a recorded path is not matched by a rerun carrying no handoff path, at admission or at clearing.
