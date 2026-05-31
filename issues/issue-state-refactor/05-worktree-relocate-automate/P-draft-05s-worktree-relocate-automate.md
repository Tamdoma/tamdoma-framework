# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `05-worktree-relocate-automate`

## User Intent Snapshot

Move the managed-worktree home from .claude/worktrees/ to the tool-neutral issues/worktrees/, relocate the worktree plumbing into the project-local issues/.scripts/ so both Claude and Codex invoke one copy, and automate the worktree lifecycle - auto-create one worktree per issue/leaf when it enters implementation (I-ready) and auto-prune it at merge (D-merge).

## Observed Symptom

Worktrees live under the Claude-namespaced .claude/worktrees/, their plumbing is duplicated across both skill trees, and create and teardown are manual.

## Expected Behavior

Worktrees live under tool-neutral issues/worktrees/<slug>/, created automatically at I-ready and pruned at D-merge by one project-local script set both tools call; no .claude/worktrees/ path and no duplicated worktree plumbing remain.

## Scope Of The Leaf

gitignore swaps .claude/worktrees/ for issues/worktrees/; the worktree-resolution and auto-commit plumbing relocates from the skill folders into issues/.scripts/ (joining the lifecycle module) and its path filter flips to issues/worktrees/; a new create script (git worktree add issues/worktrees/<slug>) wires into the implement entry at I-ready and records the branch in state.yaml; a prune step (git worktree remove) wires into the unified merge skill at D-merge; any live .claude/worktrees/ worktrees are relocated once.

## Recommended Direction

Relocate the worktree home and plumbing into issues/, flip the resolver filter, add automated create-at-I-ready and prune-at-D-merge, and migrate any live worktrees once.

## Acceptance Criteria

No .claude/worktrees/ reference remains in either tree or the scripts; worktree plumbing exists once under issues/.scripts/ and is invoked by both Claude and Codex; entering implementation auto-creates issues/worktrees/<slug>/ on the issue's branch; a completed merge auto-removes it; state.yaml records the worktree branch.

## Constraints And Exclusions

Depends on the unified merge skill from leaf 03 and slug-only paths from leaf 04; changes worktree location and lifecycle automation only, not isolation semantics; the init-issues skill and the status board are out of scope here.
