# Fork notes: migration, slot A, 2026-10-10

## Stock and flows (worktrees, framework)
- Stock today: 13 under issues/worktrees, plus /tmp/akrogon-1000/base3-WyLx and a scratchpad wt-spine (`git worktree list`, 2026-10-10).
- Inflow: `ensureWorktree` (next.ts:277-306) for leaves. `buildStack` (batch.ts:96) and base runs make temp worktrees, removed in finally (batch.ts:132). Hand-made worktrees (emdash-health-run-v0, emdash-offer-join-u7, update-replay-u5: no leaf record, detached or unmerged) also land in the same folder.
- Outflow: `cleanupMerged` (next.ts:747-756) removes a leaf worktree only after `completeOwner` (phase.ts:191-226) moved the whole owner to issues/closed. So a merged leaf keeps its worktree until every sibling in its epic merges. Live case: page-measure-full-id merged 16:50 (4584cf7cb on main) and formspark-integration, both clean, branch in main, still on disk under issues/open.
- Nothing ever removes a worktree with no leaf record. The 3 hand-made ones have no outflow at all.
- Systems read: the outflow is coupled to the wrong event (epic complete) and is blind to anything akrogon did not create. Stale stock grows with epic size and with every hand-made worktree.

## Q1: how live worktrees move
### Pick: F5b, drain. New leaves get the store path. Live leaves finish where they are.
Reason: `next.ts:277-281` already refuses a recorded path that differs from the expected path, so a store change with live leaves fails loudly per leaf instead of corrupting. With a fresh install needed anyway (install-sharing 1a), a move saves nothing over a recreate. Each in-flight leaf is a branch; recreating its worktree at the store from the branch is `git worktree add <store>/<slug> <slug>` (next.ts:300 path), so drain needs no move code: when a live leaf's worktree is absent, ensureWorktree recreates it at the store from its branch.
- Concretely: accept a recorded old path only when it equals the old root's path for that slug, and in that case remove the clean old worktree and recreate at the store. Dirty old worktree: refuse with the path named (requireClean exists, phase.ts:325).
Cost: one branch in ensureWorktree. Seats must be stopped for the leaf being recreated (the same lock allocation already gives).
### Rejected
- F5a move command with state rewrite: new command, `git worktree move` keeps hardlinked node_modules (install-sharing says recreate), and duplicates what recreate-from-branch does.
- Big-bang drain (wait for zero live leaves): the merge queue never empties in practice.

## Q2: outflow
### Pick: remove a leaf worktree when the leaf merges, and sweep the store for orphans.
1. On `merged`, remove that leaf's worktree and branch if clean and the branch is in the default branch, independent of epic completion. Records move to closed later as today.
2. The store is akrogon-owned (`~/.akrogon/worktrees/<repo>`). Every `next` sweep lists store entries with no open leaf: clean and merged are removed, anything else is printed in `akrogon status` with path and reason. Hand-made worktrees go elsewhere because only akrogon writes the store (boundary 2a guard already refuses foreign layouts).
3. Migration one-off: old issues/worktrees entries are listed for the operator with merged/dirty/no-record status. Clean merged ones are removed by the same rule. The rest are the operator's call.
Reason: ties outflow to the event that ends the worktree's value (merge) and gives the store one owner, so orphans are visible by construction.
### Rejected
- Age-based prune: removes dirty work by clock.
- Status warning only: a sensor without an outflow; stock still grows.

## Pitfalls
- A merged leaf reopened by a follow-up: the branch is gone, ensureWorktree creates it from the tracking ref (next.ts:301). Fine.
- Batch members: cleanupMerged skips them (next.ts:748). Keep that.
- Orphan cache and `.temp/proof-34b` (install-sharing carries): `.temp` lives inside a worktree, so it leaves with it. The orphan ~/.bun cache is outside-inputs.
