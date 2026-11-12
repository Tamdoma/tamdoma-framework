# Final-shape check: hold-report option a, slot C

## Verdict

Accept a with one correction, K1. The writers, exit test and reader sites are all buildable as taken.

## Second writer in the sweeping mutations

- K1 Liveness must delete the stored entry, not filter it at print. The sweeping writer puts every commitFile into the list before the commit runs, so most entries are files that commit seconds later. If a reader only hides tracked-and-clean entries, a later edit to that committed file resurrects it as a live hold with a stale reason, and every file advance or checkpoint ever commits becomes a future false hold. Taken's "shown once, then dropped" flag already makes readers mutate, so pruning on drop is the same mechanism; it needs one pitfall test beside remover (4): commit through advance, read, edit the file, read again, not listed. Practitioner, .claude/hooks/infrastructure/hook-state-checkpoint.ts GateTransitionOutcome (commitFiles, commitUnproven computed before the delete) and Taken's liveness text, read 2026-11-12.
- None on the writer mechanics otherwise. tryMarkStepCommitted in hook-state-tracking.ts already runs mutateHookStateStrict from inside commitStepOutputs, so a writer helper in the funnel follows an existing pattern, and both sweeping callbacks hold their sources before the delete line.

## Exit test

- None. Tracked-in-HEAD-and-clean needs one new git helper since no ls-files or check-ignore exists in the hooks today, and remover (4) names the cases that pin it, staged-only and changed bytes included. An ignored path staying listed is correct under this test: it has a remedy (unignore or force-add), unlike the remedy-less reasons. My porcelain-only dissent is already recorded standing in Taken and I add nothing new. Practitioner, .claude/hooks/infrastructure/git-ops.ts gitStatusPorcelain and step-baseline.ts classifiers, read 2026-11-12.

## Reader sites

- None. advance-phase stdout, the completion notice and the checkpoint result already run in processes that mutate hook state, and a script mutating strict state has precedent in record-residue-acceptance.ts, so admin-project-status can read and prune the same way. Practitioner, .claude/hooks/scripts/record-residue-acceptance.ts and admin-project-status skill, read 2026-11-12.
