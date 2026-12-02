# Case: git stash across detached worker worktrees (2026-10-16)

## What happened

During `headers-single-writer` implement, two leaf workers ran in detached
worktrees (`headers-single-writer-u1`, `headers-single-writer-u2`) of the same
repo. `refs/stash` is a single ref shared by every worktree of a repository.
One worker's `git stash pop` applied another unit's stash and vice versa:
u2's three-file edit briefly sat in a sibling leaf's worktree and the
sibling's change sat in u2's. Both recovered by reverting the foreign files
and re-applying their own; a second worker (`bring-up-source-proof-u1`) was
verified clean and committed correctly.

## Evidence

u2 worker report + transcript
(`.../2026-10-16T06-37-21-237Z_01a1436d-f1d5-773c-893b-ff5489e6d8d2.jsonl`),
leaf `implementation/` logs.

## Abstract learning

`git stash` is unsafe in parallel worker worktrees: the stash ref is global to
the repo, so any `pop` can lift a sibling's stash. Workers and A should stage
in-progress state as a WIP commit on the detached HEAD (or `git commit
--no-verify` + reset soft) instead of `git stash`, and briefs should say so.

Report: https://github.com/Tamdoma/akrogon/issues/181
