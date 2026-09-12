# 2026-09-12 handoff-contract-slim: test runs real hook against live worktree

## Case

`.claude/hooks/tests/test-checkpoint-gate-integration.ts` executes the real `posttool-agent` hook with `cwd` set to the live worktree. Each run created branch `feature/arch-create-wireframe`, committed all uncommitted work as `feat: test`, merged it into the leaf branch, deleted the branch, and reset the tree.

## Evidence

Three phantom merge commits appeared mid-implementation (72d072d63, ceea6c3bd, c76d72ad0), swallowing 51 files of in-flight worker edits. The worker then ran `git stash`/`checkout`/`stash pop` trying to reconcile and lost track of state. Nothing was lost — the edits were inside the merge commits — but recovery cost a revert commit and a respawned worker.

## Learning

Before delegating test work in a leaf worktree, check whether any test executes hooks with `cwd` = the live tree rather than a temp project root. Such tests must be excluded from worker commands and the full-suite run; the fix belongs on main (sandbox the hook cwd), not in the leaf.
