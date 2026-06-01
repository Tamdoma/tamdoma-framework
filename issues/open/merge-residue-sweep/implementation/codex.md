# Position

The implementation should treat the synthesized planning decision as ready for a narrow, classifier-first execution plan. The main risk is not the amount of code; it is accidentally leaving two partially-overlapping residue classifiers alive. The clean path is to reshape the existing `classify-merged-issue-roots.ts` primitives in place, export the existing lifecycle series discovery helper, then update the merge skill prose and reference index to describe the corrected contract.

The current framework contract says issue lifecycle phase is authoritative in `state.yaml` and `SERIES.md` is only a stateless locator table (`.claude/docs/llm-context.md`). The classifier contract says the merge residue sweep deletes only provably merged residue (`.claude/docs/reference-index.md`). The implementation should therefore prove series-container cleanup from lifecycle state plus merge/worktree evidence, not from whether old deliverable path strings still exist in `HEAD`.

# Recommended Direction

Start with `.claude/workflow/scripts/classify-merged-issue-roots.ts` and keep the existing shape: small pure verdict functions, impure gatherers, and one CLI/self-test lane.

1. Demote deliverable presence inside `classifyIssueRoot`. `branchMergedOrGone && !liveAheadWorktree` should be sufficient for `merged`; `liveAheadWorktree` should be the genuine `pending` trigger; present-but-not-ancestor with no ahead worktree should stay `unknown`. Keep deliverable labels as diagnostics only, because the current `merge-issue` SWEEP prose makes deliverable presence a hard gate that is now known stale (`~/.codex/skills/merge-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`).
2. Remove the `deliverables.paths.length === 0 -> unknown` early return from `gatherIssueRoot`. An issue with prose-only or stale deliverables can still be provably merged by branch/worktree evidence; leaving that early return would preserve the false-negative under a different name.
3. Export the existing `discoverSeriesStates` helper from `issues/.scripts/lifecycle.ts` instead of adding a second series-state reader. It already reads top-level series `state.yaml` through `parseSeriesState`, and lifecycle phase remains the authoritative state surface (`.claude/docs/llm-context.md`).
4. Add `SeriesContainerSignals`, `seriesContainerSignalLabels`, `classifySeriesContainer`, and `gatherSeriesContainer` in `classify-merged-issue-roots.ts`. The container verdict should be:
   - `merged` when every leaf phase is `D-merge`, no residual leaf folder is present, and no managed leaf worktree branch is ahead of `HEAD`;
   - `pending` when any leaf is non-terminal, any residual leaf folder remains, or any managed leaf worktree is ahead;
   - `unknown` only if branch evidence for a leaf is present-but-not-ancestor without an ahead worktree and the state is otherwise not enough to prove terminal cleanup.
5. Detect residual leaf folders with a direct directory scan under the series container. Do not call `findSeriesLeavesByPhase` or `collectPhysicalArtifacts`; those helpers intentionally assert physical leaf artifacts match series state, which is the wrong invariant for a finished container whose leaf folders have already been removed.
6. In `collectIssueRootSignals`, act on `series-candidate` directories by gathering and classifying the series container directly. Keep `findSeriesLeavesByPhase(..., 'D-merge')` for existing terminal leaf-root residue classification, because that path still concerns physical leaf roots.
7. Retire the seed-coupled series branch in `classifyRootSeed` in the same diff if the call graph stays as inspected: remove `seriesParent`, `anyLeafNonTerminal`, the `if (input.seriesParent)` verdict branch, the `gatherRootSeed` series-dir scan, and the old `seriesKeep` test. This avoids classifying the same live series through both a parent seed and the new container path.
8. Extend `runSelfTest` around verdict primitives first, then add gatherer-level fixture coverage only where it materially proves enumeration: removed deliverable still `merged`, live ahead worktree still `pending`, present unmerged branch still `unknown`, finished series container `merged`, in-flight series container `pending`, and residual leaf folder `pending`.
9. Update both global `merge-issue` skill files in place. The SWEEP step should say the classifier handles leftover issue roots, root seeds, and finished series containers; it should no longer say declared deliverables missing from `HEAD` makes a root `PENDING`. The terminal series-container cleanup should be its own attributed `chore(<series>): retire merged series container` commit under the existing stop-and-report guard.
10. Update `.claude/docs/reference-index.md` only for the classifier row wording. The row should describe branch ancestry, live-worktree/ahead status, and series-container lifecycle state; deliverable presence should read as diagnostic evidence, not a hard verdict input.

# Risks

The false-positive risk is concentrated in `classifyIssueRoot`. The implementation must not turn a live ahead worktree into `merged`; the `pendingAhead` self-test should remain a hard guard.

The completeness risk is in enumeration. Returning `series-candidate` today does nothing, so the new container path must be wired into `collectIssueRootSignals` and not merely tested as a pure function.

The duplication risk is the old series-parent seed path. Leaving it active after container enumeration would make live series classification depend on whichever artifact is encountered, which conflicts with the plan's single source of truth for series state in `state.yaml` (`.claude/docs/llm-context.md`).

The documentation risk is both-tree drift. Edit `~/.codex/skills/merge-issue/SKILL.md` and `~/.claude/skills/merge-issue/SKILL.md` separately, then compare the edited SWEEP blocks rather than copying one tree over the other.

# Simpler Alternative

The tempting smaller patch is to change only `classifyIssueRoot` and the SWEEP prose. That would fix the relocate/retire false negatives, but it would leave the orphaned series container untouched because `series-candidate` directories are still dropped. It is not sufficient for this issue.

A second tempting patch is to keep the seed-coupled `classifyRootSeed` series branch as a fallback. I would only keep it if implementation reveals a caller outside `collectIssueRootSignals`; otherwise it creates parallel series verdict paths for the same concept.

# Checklist

- [ ] Export `discoverSeriesStates` from `issues/.scripts/lifecycle.ts` without changing its behavior.
- [ ] Update the classifier import list to use `discoverSeriesStates` alongside the existing lifecycle helpers.
- [ ] Change `classifyIssueRoot` so deliverable presence cannot downgrade a provably merged root.
- [ ] Remove or fold the `deliverables-unparseable` early return so merge evidence can still decide a root with no parsed deliverable paths.
- [ ] Add a pure series-container verdict function and a gatherer that reads series state, checks residual leaf folders, and evaluates leaf worktree/branch evidence.
- [ ] Wire `series-candidate` enumeration into `collectIssueRootSignals`.
- [ ] Remove the seed-coupled series-parent branch if no standalone caller exists after the new container path lands.
- [ ] Extend `runSelfTest` for the false-negative regression, genuine pending, genuine unknown, finished container, in-flight container, and residual leaf folder cases.
- [ ] Run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Edit both global `merge-issue` skill files in place to remove the stale deliverable hard gate and add the terminal container retirement commit.
- [ ] Reconcile the `.claude/docs/reference-index.md` classifier row only where the wording is stale.
- [ ] Use `git --no-pager diff` to verify the implementation stays limited to the planned classifier, lifecycle export, skill prose, and optional reference-index row.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in two important ways, and both should be carried into synthesis.

First, I accept the correction that `series-candidate` is not a usable discriminator by itself. In the live classifier, `classifyIssueRootEntry` returns `series-candidate` for any directory that is not handled as a root seed or stranded prefixed root. That includes ordinary slug-only issue roots with standalone `state.yaml`, so routing every `series-candidate` through `parseSeriesState` would be too broad. The implementation plan should replace my earlier "act on `series-candidate`" wording with a direct `discoverSeriesStates(execRoot, config)` loop, because that helper already filters to top-level directories whose `state.yaml` carries a `series:` key. This keeps the series-container path tied to the lifecycle parser rather than re-implementing the discriminator.

Second, I accept the test correction. The current `pendingDeliverablesAbsent` self-test encodes the bug and must be inverted, not merely supplemented. A branch-gone root with `deliverablesPresentInHead: false`, no live worktree, and zero ahead commits is the false-negative regression case; the expected verdict becomes `merged`. The hook-level classifier tests that assert the old deliverable downgrade should be updated in the same implementation pass as well.

I also agree that exporting `discoverSeriesStates` is the right lifecycle edit. It is a narrow visibility change to a read-only discovery helper, not a transition-law change. The framework vocabulary makes lifecycle phase authoritative in `state.yaml`, and `SERIES.md` remains a stateless locator table, so reusing the existing parser/discovery path is the lowest-complexity fit (`.claude/docs/llm-context.md`).

The one place I would not fully adopt Claude's simplification is the proposed series-container verdict with no `unknown` branch. Presence of a live managed leaf worktree can conservatively mean `pending`; we do not need per-leaf ahead counts for that case. But a surviving managed leaf branch that is present and not an ancestor of `HEAD` while no live worktree exists is not the same evidence. `D-merge` says the leaf reached the merge/cleanup lane; it does not, by itself, prove the branch's commits landed on `HEAD`. The classifier contract is to delete only provably merged residue (`.claude/docs/reference-index.md`), so that branch state should be `unknown`, not `merged` and not ordinary `pending`.

The merged direction I would carry forward is:

- enumerate series containers from exported `discoverSeriesStates`, not from `classifyIssueRootEntry`;
- compute leaf worktree presence from the existing managed worktree slug convention, where series leaf worktree names are leaf keys;
- classify the container `pending` when any leaf is non-terminal, any residual marker leaf folder remains, or any leaf worktree is live;
- classify the container `unknown` when all local cleanup evidence looks terminal but a leaf branch still exists and is not an ancestor of `HEAD`;
- classify the container `merged` only when every leaf is `D-merge`, no residual leaf folder remains, no leaf worktree is live, and every present leaf branch is already an ancestor of `HEAD`.

That keeps Claude's lower-churn enumeration fix while preserving the stop-and-report behavior for the one branch-evidence state that is not actually proven safe.

## Addendum Log

- Placeholder file created during seed import of `issues/merge-residue-sweep.md`.
- Codex independent implementation position written from the synthesized planning brief, configured grounding docs, and live classifier/lifecycle/merge-skill surfaces; peer implementation position was not read.
- Codex rebuttal addendum written against Claude's independent implementation position only; Claude's pending rebuttal placeholder was not treated as debate input.
