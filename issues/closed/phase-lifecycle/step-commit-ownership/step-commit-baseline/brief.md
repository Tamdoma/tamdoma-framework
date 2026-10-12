# Brief: step-commit-baseline

## What
Step commits take ownership from a dispatch-start baseline instead of the whole declared output folder. At admission the hook records the state and content identity of every path under the step's declared outputs. At verified completion it freezes the files new or changed since that baseline, with hashes, in the dispatch record. Completion, checkpoint approval and `advance-phase` commit only that frozen list. Anything that cannot be proven the step's own is held: not committed, reported with reason and paths, worktree and index untouched, phase progression unchanged.

## Why
#224: a phase whose `deliverable_dir` was a directory committed 461 pre-existing untracked files the skill never wrote, because `resolveStepOutputs` falls back to the whole `deliverable_dir` and the commit stages every changed descendant (`step-commit.ts:66-88,157-180`). Narrower declared folders (audit-dispatch-contracts) remove the `/seo/` trigger but not the defect.

## Done-criteria
1. With git automation enabled, a step whose declared output folder already holds untracked and modified files at dispatch start, and which writes two new files there and edits one previously clean tracked file, produces a step commit holding exactly those three files; the earlier untracked and modified files stay uncommitted with unchanged bytes. On the base commit the same scenario commits the earlier untracked files.
2. A file that was untracked or had uncommitted changes at dispatch start and is changed by the step is not committed; the commit result is a hold naming that file and the reason, the file's bytes and index entry are unchanged, the step's other proven files are committed, and the phase still progresses.
3. When the commit runs at checkpoint approval or through `advance-phase` after the step completed, a file edited after completion is held as drift and a file created under the declared folder after completion is not committed; only the completion-frozen list is considered.
4. When another registered dispatch with an intersecting declared root (same, ancestor or descendant) was open at any time during this step's admission-to-completion interval, files under the intersection are held, including when that other dispatch completed or expired before this step's commit runs.
5. A hold is reported as a result distinct from disabled automation, duplicate commit key, nothing changed and git failure, and a held attempt does not mark its commit key as committed, so a later commit attempt with the same key is not refused as a duplicate.
6. When the baseline cannot be captured or read for a step, its commit holds with that reason; it never falls back to scanning the declared folder.
