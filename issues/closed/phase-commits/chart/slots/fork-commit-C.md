# fork-commit C

## 1. How it works today
- A commit signal is enqueued when a phase advances (posttool-core.ts:127-146, advance-phase.ts:553-556, hook-state-checkpoint.ts:269-271) and on every direct skill (posttool-core.ts:148-159). The queue lives in .hook-state.json (git-signals.ts:56-128).
- The queue drains later, inline after a Skill tool (posttool-skill.ts:73) or in a spawned git-executor with a 30s timeout after Agent or Skill (posttool-git-executor.ts).
- The first signal branches from the current branch (git-executor.ts:79-144). On main or master the commit is skipped with a warning (git-executor.ts:156-162).
- It stages every tracked, cached and untracked change outside the blocklist (git-executor.ts:165-166, git-ops.ts:169-188). deliverable_paths scoping exists but no emitter sends it (git-signals.ts:137-156), so the all-files fallback always runs (git-executor.ts:168-179).
- Message is `<phase> complete (N/N)` where N is commit count plus one (git-executor.ts:198-208, git-messages.ts:108) plus the default co-author (git-config.ts:38).
- Merge is no-ff into the base when the last phase advances, then the branch is deleted. Conflict aborts and emits a notice. Any failure stops the drain and leaves the signal queued (git-executor.ts:255-339, 345-409).

## 2. Defects
- F1 #93 mislabel root cause. The signal carries the closed phase name but is drained on a later hook after other work changed the tree, and it stages everything (git-executor.ts:165-179). The label belongs to the old phase and the content to the new one. The 483-file status-report commits are the same fallback firing again.
- F2 The counter is commit count, not manifest index (git-executor.ts:200-204). `85/85` then `86/86` is guaranteed on every run.
- F3 Co-author is appended by default (git-config.ts:38, git-messages.ts:117-119, 143-145) against the operator rule.
- F4 On main or master nothing commits (git-executor.ts:156-162). A consumer run on main gets zero commits and the queue drains as skipped.
- F5 Direct skills emit branch, commit and merge on each call (posttool-core.ts:148-159), so every direct skill creates and merges a branch.
- F6 Failures are logged only to git-log.md (git-executor.ts:55-73) and leave stale signals queued, which then fire on the next unrelated Skill.
- F7 Two drainers can run in one PostToolUse, the inline drain (posttool-skill.ts:73) and the spawned executor (posttool-git-executor.ts).

## 3. Options
- O1 Remove the queue. Commit synchronously where the phase closes, at advance-phase.ts:553 and hook-state-checkpoint.ts:269, staging only the phase's deliverable paths from the manifest, with the manifest phase index in the subject, no co-author, on whatever branch is checked out. Removes git-signals.ts, git-executor.ts, posttool-git-executor.ts, the drain in posttool-skill.ts, git_state and the all-files fallback. Adds one git add plus commit call at two sites. Cost: branch and merge move to the operator, and a phase with no deliverable paths commits nothing.
- O2 Keep the queue. Make every emitter send deliverable_paths and the manifest index, delete the all-files fallback, the main skip and the co-author. Adds fields at three emitters. Cost: the enqueue-to-drain lag stays, so a later phase touching the same paths still lands under the old label.
- O3 Set git_automation enabled false in consumer git-config.yaml and commit by hand at checkpoints. Removes nothing from code. Cost: no fast and often, and F1 to F7 remain live for anyone who turns it back on.

Recommend O1. The lag between enqueue and drain is the mislabel, and no guard removes lag. A synchronous scoped commit at phase close removes the lag, the fallback, the fake counter and the branch dance together, and it commits at every phase, which is what fast and often asks for.

## 4. Pitfalls
- Hook budget. posttool-skill runs under an 8s timeout (settings.json:127). A synchronous commit must be scoped to the phase's paths or a large tree will hit the timeout.
- Manual and checkpoint phases (satellite-network-v2.md:61-64) have no deliverables. Commit nothing and log it, never fall back to the whole tree.
- Parallel slots share one working tree. An index.lock collision needs a bounded retry with a warning, not a swallowed error.
- The blocklist keeps .spec/ out (git-executor.ts:34-44). Keep that, so state files never leak into consumer history.
- Delete the co_author field rather than default it to empty, or the next config copy brings it back.
- Framework development commits through akrogon implement and merge and must stay untouched by this change.
