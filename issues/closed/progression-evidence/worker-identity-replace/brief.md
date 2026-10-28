# Brief: worker-identity-replace

## What

`hardBreakReplaced` (residue-triage.ts) and `recordSuperseded` (advance-phase.ts) compare the worker skill named in the fact's or failed record's handoff with the candidate's handoff, not the stored launcher name, and `factDispatchSkill` is deleted. A candidate completed with `completion_outcome: blocked` and no failure evidence never replaces a break or supersedes a failed record. A blocked candidate whose attributed residue is all accepted and current still replaces, as today.

## Why

An execution hard-break recorded under pooled slot `meta-batch-slot-1` is never replaced by a later clean `test-rendered-satellite-batch` run of the same phase, blueprint and units, because the reader compares the launcher name (#444). The network cannot close `network-rendered-review`. `recordSuperseded` has the same launcher-name comparison, while `recordSupersededByRerun` already compares handoff skill. Separately, a blocked completion without failure evidence counts as clean today.

## Done-criteria

1. `advance-phase.ts --from <phase>` stops refusing on a hard break whose dispatch ran through `meta-batch-slot-N` once a later run, whose handoff names the same worker skill, blueprint and phase and covers every unit of the break's handoff, completed clean. It still refuses when the later run's handoff names another worker skill, blueprint or phase, covers only part of the units, or is unfinished.
2. A candidate completed with `completion_outcome: blocked` and no failure evidence replaces no break, in the same window or another. A blocked candidate whose attributed residue is all accepted and current still replaces the break.
3. `advance-phase.ts` treats a failed record of a pooled-slot dispatch as superseded by a later clean completion whose handoff names the same worker skill, blueprint and phase, and a blocked completion without failure evidence supersedes nothing.
