# Migration merged notes, 2026-10-10

Sources: slots/migration-{A,B,C}.md.

## Stock (A,B,C)
- 13 worktrees under issues/worktrees, 31 GB (C du). 7 live leaves, 2 merged leaves held open by siblings (page-measure-full-id, formspark-integration), 3 registered with no leaf anywhere (emdash-health-run-v0, emdash-offer-join-u7, update-replay-u5), 1 unregistered directory (emdash-conversion-ufix-b, C). Plus /tmp/akrogon-1000/base3-WyLx (base rerun, 16:08, still registered) and a scratchpad chart worktree.
- selected-check/.temp holds 21 GB of gitignored size-fit outputs (C). Root `.temp/proof-34b` 6.5 GB (C).
- The detached HEAD C saw on dist-capture-disk and spawn-deadlines at 19:03 was A's manual rebase onto 4584cf7cb (operator-visible repair), not a seat.

## Flows
- Inflows: dispatch creates leaf worktrees (next.ts:276-306), buildStack temp (batch.ts:96), base reruns built by seats from skill text (check-issue SKILL.md:63, merge-issue:73) (C), probes and hand-made worktrees (A,B,C), outputs inside worktrees (C).
- Outflows: cleanupMerged only after the whole issue moves to closed (next.ts:746-755, phase.ts:191-226) (A,B,C). buildStack finally (A,B,C). Base reruns removed by skill text only, base3-WyLx shows it failing (C). Nothing for failed leaves, merged leaves with open siblings, no-leaf worktrees, unregistered directories or .temp outputs (A,B,C).
- Class (A,C, B S1-S4): every outflow is keyed to a past leaf event, while inflow needs none. A worktree whose leaf never reaches that event, or has no leaf, never leaves.

## Q1 options
- **Remove clean worktree, dispatch recreates at the store from the branch (A,C).** Refuse when dirty, mid-rebase or merge, live pane or tab inside, or any leaf has `state.batch`. ensureWorktree already creates from an existing branch (next.ts:293-304), links .env and setup gives the fresh copyfile install 1a requires. No path-rewrite code. Seats stop per leaf for seconds. C: one command, same primitive as the Q2 reconciler. A: as an ensureWorktree branch for the old path.
- **F5a git worktree move with durable operation record (B).** Preserves dirty work, index and ignored outputs, rewrites state, recreates installs, stops dispatch repo-wide until every leaf agrees. Cost: new command, crash-recovery record, moves 31 GB of ignored state including the hardlinked installs 1a recreates (C).
- **F5b drain (rejected A? no: A picked a drain variant; rejected B,C).** The mismatch refusal (next.ts:278-281) and the 2a guard refuse old-root leaves, so drain needs an exemption. A's variant is in fact recreate-on-dispatch, same as the first option.
- Rejected (A,B,C): hand moves, compatibility symlink, force-remove dirty trees.

## Q2 options
- **Reconciler each pass (C, A partly, B D3).** List `git worktree list --porcelain`, store directories and the leafTemp root. Keep an entry while its leaf is active or a live pane is inside. Otherwise remove when clean and not mid-rebase, delete branch only with `git branch -d`, report the rest by name and reason. Existence is derived from current state, so no entry stays stale longer than one pass.
- **Remove on leaf merge, independent of epic completion (A,B,C).** Subsumed by the reconciler.
- Where slots differ:
  1. Failed leaves: C removes the worktree and keeps the branch, the manual resume recreates it. B keeps it until a deliberate release (recoverable work). A silent.
  2. No-leaf entries: C auto-removes clean ones. B never auto-deletes unknown ownership, attended disposition only. A removes clean merged, reports the rest.
  3. Store ownership: A relies on the store being akrogon-only, so a foreign entry is an anomaly. B wants a durable owner record per temp root.
- Rejected (A,B,C): age-based prune, prune alone, status warning only.

## Pitfalls (A,B,C)
- Removing under a working seat: live pane and tab refusal (C, B R1).
- Lost uncommitted work: never `--force` outside merged leaves, dirty is reported (B R2, C P2).
- Mid-rebase looks clean: check rebase-merge, rebase-apply, MERGE_HEAD (C P3). Seen today.
- Batch members: refuse while any `state.batch` (B Q4, C P4).
- Unmerged branch deletion: `-d` only (C P6, B R7).
- Unique commits on detached no-leaf worktrees (B R7): `git branch -d` does not apply to detached HEADs; a detached entry needs its HEAD reachable from a branch or remote before removal.
- `~` in worktree_root is not home-expanded at config.ts:232-233 (B E3).
- Old live leaves lack the new bunfig in their commit until rebased (B Q5).
- Free space on home before moving (C P8).

## Questions surfaced (new forks candidates)
- Q-a Who owns check outputs inside a worktree (21 GB .temp) (C).
- Q-b Base rerun as an akrogon verb at the store with finally cleanup instead of skill text (C P7, Q-b). Same mechanism would make base reruns use current main (framework addendum: dist-capture-disk and spawn-deadlines failed again on an old base today).
- Q-d How four leaf folders vanished while their worktrees stayed (C).
