# Migration

## Question
Q1. How do live worktrees move: akrogon move command with refusal, dirty-work preservation and state rewrite while seats are stopped (F5a), or drain old leaves and use the new store for new leaves only (F5b)?

Q2. What removes stale worktrees (outflow), for example the two detached since 2026-10-02/03 in framework?

### Carries
- boundary Taken 2a (store, guard, same store for stack and base runs).
- install-sharing Taken 1a: moved worktrees get a fresh copyfile install; root reinstalls once. Orphan `~/.bun/install/cache` (1.3 GB) and 17 `.temp/proof-34b/*` installs are stale stock for Q2.
- akrogon docs/guide/setup.md:77, next.ts:356 recorded paths, slots/map-merged.md F5.

## Findings
Sources: slots/migration-{A,B,C}.md, migration-merged.md, migration-rebuttal-{B,C}.md (2026-10-10).
- Stock (C du, A,B): 13 worktrees in issues/worktrees, 31 GB. 7 live, 2 merged but held by open siblings, 3 registered with no leaf, 1 unregistered dir. Leftover base rerun /tmp/akrogon-1000/base3-WyLx. selected-check/.temp 21 GB ignored outputs. Root .temp/proof-34b 6.5 GB.
- Outflow is keyed to past leaf events: cleanupMerged only after the whole issue closes (next.ts:746-755, phase.ts:191-226). No outflow for failed leaves, merged leaves with open siblings, no-leaf worktrees, base reruns (skill text only, check-issue SKILL.md:63) or outputs (A,B,C).
- Detached no-leaf worktrees hold unreachable commits: emdash-health-run-v0 7, emdash-offer-join-u7 15 (C rebuttal R1).
- Recreate-from-branch keeps committed work only. Ignored local files go (B rebuttal R1). Same-filesystem move is a rename, not a byte copy (B rebuttal R2).
- Old-path removal inside ensureWorktree must run only with no live tab or cwd match (next.ts:356-369) (C rebuttal R4).
- `setup` is read from the registered root's issues/config.yaml, not the leaf tree (config.ts:184-190, :219-220), so `--backend=copyfile` belongs on `setup` too, or recreated unrebased leaves get hardlinks (C rebuttal R5).
- Temp roots (buildStack under leafTemp) have no leaf slug and can be clean mid-run; a collector must know the running attempt (B rebuttal R4, batch.ts:95-132).
- `~` in worktree_root is not home-expanded (config.ts:232-233) (B E3).
- Surfaced: output ownership inside worktrees (C Q-a), base rerun as an akrogon verb with the baseline chosen explicitly by the caller (C Q-b, B rebuttal R6), vanished leaf folders (C Q-d).

## Taken
- 1a: remove the old clean worktree and let dispatch recreate it at the store from the branch. Refuse on uncommitted work, rebase/merge in progress, live tab or cwd inside (removal only when next.ts:356-367 finds no match), or any leaf with `state.batch`. Ignored files in the old tree are discarded. `setup` in issues/config.yaml carries `--backend=copyfile` alongside the repo bunfig. `~` in worktree_root is home-expanded. Each is a done-criterion. Operator, 2026-10-10.
- 2a: a reconciler in every pass compares `git worktree list --porcelain`, store directories and the leafTemp root with leaf state. Keep while the leaf is active (not merged or failed) or a live pane is inside, and skip temp roots of a running attempt. Otherwise remove when clean, not mid-rebase and HEAD reachable from a branch or remote. Branches deleted only with `git branch -d`. Everything else is reported in `akrogon status` with path and reason (dirty, unreachable commits with count, unknown directory). Failed leaves lose the worktree, keep the branch, and recreate on recovery. Operator, 2026-10-10.
- Foreclosed: 1b move with operation record, F5b drain with exemption, 2b keep failed worktrees, age-based prune.
- Q-d answered (A, 2026-10-10): the no-leaf worktrees were not orphaned by deleted folders. emdash-health-run and update-replay closed normally (issues/closed/emdash-cms, issues/closed/satellite-update-loop). The worktrees are seat-made variant checkouts (`-v0`, `-u7`, `-u5`, matching brief-V0..V2 in emdash-health-run) created outside akrogon (no akrogon source names them). 2a reports or removes them; no separate fork.
