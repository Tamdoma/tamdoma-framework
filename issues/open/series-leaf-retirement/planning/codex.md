# Position

I agree with the brief's core framing: this is not a cleanup preference, it is an ownership bug in the issue lifecycle contract. A series leaf merge should advance the durable ledger, but physical leaf artifacts should stay present until the series container itself is terminal. The existing lifecycle audit already expects physical series leaves and ledger leaves to match, so mid-series leaf-folder deletion is fighting live lifecycle law rather than merely disagreeing with operator preference. `issues/.scripts/lifecycle.ts`

The strongest plan is to make lifecycle state the single executable authority for series container retirement, then route the classifier and merge prose through that authority. The current classifier has the opposite shape in two places: `collectIssueRootSignals` gathers every `D-merge` leaf as an independently classifiable issue root, while `classifySeriesContainer` treats residual leaf folders as a reason the container cannot be merged. Under the desired contract, retained leaf folders are normal until the final leaf, so both behaviors need to move together. `issues/.scripts/classify-merged-issue-roots.ts`

I would keep this as one standalone issue. The requested change spans multiple files, but the contract is single and coupled: lifecycle eligibility, sweep classification, merge prose, and prune behavior all describe one merge-time invariant. Splitting it into leaves would create the exact problem this issue is trying to remove: multiple authorities deciding when artifacts disappear. `issues/config.yaml`

# Recommended Direction

Use Option 2 from the brief for Fork A: add a pure lifecycle predicate and a thin exported assertion/guard. The predicate should answer only "is this series container retirement-eligible?", with eligibility meaning every leaf phase is `D-merge`. The guard should fail loudly when code attempts premature leaf retirement and include the series name, target leaf, and non-terminal leaves in the error message. That gives implementation one reusable boolean for composition and one explicit refusal point for accidental destructive behavior. `issues/.scripts/lifecycle.ts`

Then change the classifier to stop emitting per-leaf `merged` residue for terminal leaves in a live series. `collectIssueRootSignals` should gather root seeds and series containers, but not promote a `D-merge` leaf folder into the standalone issue-root path while its series container is still present. Container classification should no longer treat residual leaf folders as a pending signal, because leaf folders are expected physical state until container retirement. It should instead compose lifecycle terminality with git safety: no live leaf worktree, no unmerged leaf branch, and all leaf branches gone or ancestors of `HEAD`. `issues/.scripts/classify-merged-issue-roots.ts`

For Fork C, keep the prune fix narrow but make the boundary slightly stricter than a plain `issues/open/**` allowlist. The safe dirt is the superseded issue-artifact snapshot for the merged worktree, not arbitrary issue lifecycle data. The implementation should force-remove only when every dirty status entry is under the merged issue's own root or, for a series leaf, under the owning series container path needed by that merge. If any dirty path falls outside that owned issue-artifact boundary, the script should raise with worktree name, path, branch, and offending paths. `issues/.scripts/prune-worktree.ts`

For Fork D, follow the operator-locked decision exactly: edit both global `merge-issue` skill mirrors in the implementation and verify they remain aligned except for role swaps. The repo cannot carry those files in the normal branch diff, so the implementation plan should require explicit inspection in the final verification record. `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`

The documentation/index edit should be small and factual. The reference index should stop describing the classifier as deleting "all provably merged residue" in a way that includes mid-series leaves, and instead state the retained-leaf series contract: standalone roots can be swept independently, while series leaves are retained until the series container is terminal. `.claude/docs/reference-index.md`

# Risks

The main regression risk is accidentally preserving leaf folders forever by removing `residualLeafFolderPresent` without adding a replacement container-retirement path. The implementation must prove the all-terminal series container becomes `merged` even while leaf folders are still physically present. `issues/.scripts/classify-merged-issue-roots.ts`

The second risk is over-forcing worktree prune. A broad `--force` would hide real unmerged work; the safe version must inspect porcelain status and force only owned, inert issue-artifact drift. Anything outside the owned issue-artifact boundary should remain a hard failure with path context. `issues/.scripts/prune-worktree.ts`

The third risk is a partial prose fix. FINALIZE and SWEEP currently contain enough contradictory language that changing only one sentence would leave another path for a future merge agent to delete a leaf folder mid-series. Both global mirrors and both sections need to agree with the lifecycle predicate. `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

The fourth risk is naming the lifecycle predicate too broadly. It should not imply that code deliverables are merged or that git branches are safe. Lifecycle can decide terminal state; the classifier must still decide git safety. Keeping those responsibilities separate preserves the reference-index split between lifecycle law and merge-time residue classification. `.claude/docs/reference-index.md`

# Simpler Alternative

The minimal fix would be to remove the `D-merge` leaf gather from `collectIssueRootSignals`, change `classifySeriesContainer` to ignore residual leaf folders, and update the merge prose. That likely stops the observed deletion.

I do not recommend stopping there. Without a lifecycle predicate and guard, the "all leaves terminal" rule remains duplicated and future code can reintroduce a third decision site. The brief's user intent is specifically one deterministic authority with loud refusal, so the predicate-plus-guard is the smallest change that satisfies the actual contract rather than only the latest symptom. `issues/.scripts/lifecycle.ts`

# Checklist

- [ ] Add a lifecycle predicate that returns true only when every series leaf phase is `D-merge`.
- [ ] Add a narrow lifecycle guard that raises on premature leaf retirement and includes series, target leaf, and non-terminal leaves in the error context.
- [ ] Replace inline all-terminal checks in classifier paths with the lifecycle predicate.
- [ ] Stop classifying terminal series leaf folders as independently merged residue while the series container remains live.
- [ ] Change series-container classification so retained leaf folders are expected until container retirement, not a pending blocker.
- [ ] Preserve git-safety checks for container retirement: live worktrees, leaf branches, ancestry, and unknown states still block deletion.
- [ ] Tighten prune handling so only owned inert issue-artifact dirt is force-pruned; unrelated dirt still raises.
- [ ] Rewrite FINALIZE and SWEEP prose in both global merge-issue skill mirrors so they state the same retain-until-series-terminal rule.
- [ ] Update the reference-index row for the classifier and the lifecycle row only if the new predicate/guard becomes part of the documented contract.
- [ ] Verify with focused self-tests for lifecycle predicate/guard, live-series leaf retention, all-terminal container retirement, unknown branch safety, prune success on owned issue artifacts, and prune refusal on foreign dirt.

## Rebuttal Addendum

Claude's independent position lands on the same core architecture I recommended: lifecycle owns the terminality predicate, the classifier composes that predicate with git safety, the merge prose becomes descriptive instead of decisive, and `residualLeafFolderPresent` must stop blocking a final all-terminal container. I would carry that shared direction into synthesis without reopening it. `issues/.scripts/lifecycle.ts` `issues/.scripts/classify-merged-issue-roots.ts`

The useful sharpening from Claude is the atomicity risk. If final container retirement removes folders, `SERIES.md`, and `state.yaml` in separate steps, any interleaved live-series audit can observe physical/state drift. The implementation plan should say that whole-container retirement is one deletion decision and one resulting cleanup commit, not a series of independent leaf removals. That follows directly from the current physical-vs-ledger audit contract. `issues/.scripts/lifecycle.ts`

I do not fully accept Claude's prune boundary as written. "All dirt under `issues/open/**`" is safer than blanket `--force`, but it is still broader than the issue's own inert snapshot. A managed worktree may contain unrelated issue artifacts under `issues/open/**`; force-removing those because the current merge worktree is ready would violate the same cross-issue artifact caution the framework docs describe for managed worktrees. The prune fix should force only when every dirty path is under the merged issue root, or for a series leaf under the owning series container path being reconciled by that merge. Foreign `issues/open/**` dirt should still raise with the offending paths. `.claude/docs/framework-overview.md` `issues/.scripts/prune-worktree.ts`

I also think the raising guard should stay in scope even if the current deletion authorization is classifier-shaped. Claude's simpler alternative treats the guard as optional if no single code chokepoint exists, but the issue's acceptance criteria ask for deterministic refusal, and a thin lifecycle assertion is the cheapest way to make that refusal reusable when the cleanup code grows. The classifier can still enforce by non-emission today; the guard documents and tests the destructive boundary for tomorrow without creating a second authority, because it wraps the same predicate. `issues/.scripts/lifecycle.ts`

So my synthesis recommendation is: accept Claude's main path and atomicity addition, keep the lifecycle guard, and tighten the prune allowlist from `issues/open/**` to the owned issue-artifact boundary. That preserves the operator-locked intent while keeping the implementation narrow. `issues/config.yaml`

## Addendum Log

- 2026-06-18 - Scaffold created at issue import.
- 2026-06-18 - Codex independent planning position written from `planning/plan.md` and configured grounding; peer position intentionally not read during this pass.
- 2026-06-18 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum intentionally not read.
