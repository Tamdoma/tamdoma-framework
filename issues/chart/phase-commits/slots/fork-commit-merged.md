# Commit fork merged (A, B, C)

## Today (both, A agrees)
Signals queue in .hook-state.json on phase advance and every direct skill. A later hook drains them. The first signal creates a branch off the current branch (so main is left), commits stage every changed file outside the blocklist, subjects carry commit-count "N/N" and a co-author, and the last phase merges back with no-ff and deletes the branch. Failures stay queued and fire on a later unrelated hook.

## Root cause of #93 (C, B agrees on class)
The label is fixed when queued, the files are picked when drained later. Lag plus all-files staging puts one phase's work under another's name.

## Proposed operator round (A)
1. Design: 1a (C, A) commit synchronously in code where a phase closes (advance-phase.ts:553, hook-state-checkpoint.ts:269, and the posttool advance), on whatever branch is checked out including main, subject "<blueprint>: <phase> done (i/total)" from the manifest, no co-author. Delete git-signals queue, git-executor, posttool-git-executor, git_state, branch and merge automation, co_author field. 1b (B) the coordinator agent commits each finished unit by instruction, no code. 1c repair the queue.
2. Contents: 2a (A) everything changed since the last commit outside the blocklist (.spec, .env, tokens). No lag means it is this phase's work. 2b (B, C) only the phase's own files from handoff outputs. Phases with no outputs commit nothing.
