# Position

The planning brief identifies the right system boundary: this is a merge-time residue problem, not a lifecycle-state problem. The fix should keep lifecycle authority in `state.yaml`, keep `SERIES.md` as a stateless locator table, and make the residue sweep honor those two contracts instead of adding state back into the series index (`.claude/docs/llm-context.md`).

I recommend treating merge evidence as primary and deliverable-path presence as diagnostic only. The current classifier proves the false negative directly: `classifyIssueRoot` returns `pending` when `deliverablesPresentInHead` is false, even if the issue branch is gone or already an ancestor of `HEAD` and no live worktree is ahead. That means a legitimate relocate, rename, or retire issue can merge cleanly and still become unsweepable residue.

The series-container issue should be handled as its own root shape. A top-level `issues/<series>/` directory with both `state.yaml` and `SERIES.md` is not a leaf root and not a seed file; it is a container whose removable status depends on the phases recorded in series state plus the absence of live leaf folders or ahead worktrees. That matches the documented split where issue skills own prompt-native phase semantics while `issues/.scripts/lifecycle.ts` owns parser/writer law and local configuration (`.claude/docs/reference-index.md`).

# Recommended Direction

Implement the plan with two explicit classifier concepts:

1. Keep `classifyIssueRoot` focused on issue roots. A root is `merged` when its branch is gone or ancestor-of-`HEAD` and no live worktree is ahead. A root is `pending` when a live worktree is ahead. A root is `unknown` when the branch is still present, not an ancestor, and no live ahead worktree explains the state. Deliverable-path presence should stay in the signals, but should not downgrade a merge-proven root.
2. Add a dedicated series-container classification path for `series-candidate` directories. It should classify `issues/<series>/` by parsing its `state.yaml`, confirming all leaves are terminal `D-merge`, confirming no leaf folders remain under the container, and confirming no leaf worktree is ahead. If any leaf is non-terminal, any leaf folder remains, or any live leaf worktree is ahead, return `pending`.

I would not stretch `RootSeedSignals` into owning series-container classification. Root seeds and series containers have different evidence: a root seed asks whether its referenced work is present and its paired folder is gone; a series container asks whether all leaf lifecycle records are terminal and whether the locator container is physically empty enough to retire. Keeping those as separate signal types makes the illegal mixed state easier to see in tests.

One implementation detail matters: `findSeriesLeavesByPhase` is the wrong primitive for the container verdict after leaf folders are removed, because it calls `assertSeriesMatchesPhysical` and resolves physical artifacts. That is correct for live leaf discovery, but a finished container-retirement check needs to tolerate the intended absence of leaf artifacts. The container path should parse series state directly with the lifecycle parser and then separately inspect the container for remaining directories. If the implementation needs shared discovery, export a narrow lifecycle helper rather than duplicating state parsing rules; do not change the transition law.

For the merge skill text, edit both global `merge-issue` skill files in place. The SWEEP step should stop saying that every declared deliverable must exist in `HEAD`, because that is the false-negative contract. It should instead say that branch-gone/ancestor plus no ahead worktree is the merge proof, while deliverable paths are retained as explanatory signals. Add the terminal series-container retirement commit after the classifier reports the container `merged`, using the existing conservative stop-and-report guard.

# Risks

- **False positive risk:** If deliverables become non-fatal without preserving branch and worktree checks, an unfinished issue could be swept. The safe rule is branch gone or ancestor-of-`HEAD`, no live ahead worktree, then merged.
- **Finished-container discovery risk:** Reusing `findSeriesLeavesByPhase` for the container check would keep failing exactly when leaf folders have already been removed. The container verdict needs series-state parsing that does not require physical leaf artifacts to exist.
- **Seed/container coupling risk:** If the fix only extends parent seed handling, a series with no remaining name-matched seed can still leave `issues/<series>/` behind. The container must be enumerated directly.
- **Skill drift risk:** The `.claude` and `.codex` global `merge-issue` skills are currently aligned on the affected text, but they must be edited in place so agent-name-specific divergence is not accidentally overwritten.
- **Documentation drift risk:** The reference index currently describes HEAD-tree deliverable presence as part of classifier behavior. If the classifier changes as recommended, that row should be reconciled so the docs do not keep teaching the old false-negative rule (`.claude/docs/reference-index.md`).

# Simpler Alternative

The tempting smaller patch is to special-case missing deliverables when the plan includes words like "relocate", "rename", or "retire", then keep the rest of the classifier intact. I do not recommend it. It adds brittle prose interpretation while preserving the wrong hierarchy of evidence.

The smallest sound alternative is narrower: change `classifyIssueRoot` so missing deliverables cannot downgrade branch-proven merge evidence, then add the series-container enumerator with a dedicated verdict. That is still small, but it fixes the root cause instead of adding a plan-text exception list.

# Checklist

- [ ] In `.claude/workflow/scripts/classify-merged-issue-roots.ts`, revise `classifyIssueRoot` so branch-gone or branch-ancestor plus no live ahead worktree returns `merged` regardless of deliverable-path presence.
- [ ] Preserve `pending` for live ahead worktrees.
- [ ] Preserve `unknown` for branch-present, not ancestor-of-`HEAD`, no live ahead worktree.
- [ ] Remove or narrow the `deliverables.paths.length === 0 -> unknown` early return so unparseable deliverables do not strand merge-proven roots.
- [ ] Keep deliverable-path labels as diagnostic signals, not gating evidence.
- [ ] Act on `series-candidate` entries in `collectIssueRootSignals`.
- [ ] Add a dedicated series-container signal/classifier shape instead of overloading root-seed signals.
- [ ] Parse series `state.yaml` through lifecycle parser law; do not duplicate transition semantics.
- [ ] Classify the container `merged` only when all leaves are `D-merge`, no leaf folders remain, and no live leaf worktree is ahead.
- [ ] Classify the container `pending` when any leaf is non-terminal, any leaf folder remains, or any live leaf worktree is ahead.
- [ ] Avoid using `findSeriesLeavesByPhase` as the finished-container detector because it requires physical leaf artifacts.
- [ ] Extend classifier self-tests for the relocate/retire false negative, finished series container, in-flight series container, live-ahead pending case, and branch-present unknown case.
- [ ] Update both `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` in place so SWEEP no longer treats missing declared deliverables as `pending`.
- [ ] Add the terminal series-container retirement step to the merge workflow under the existing stop-and-report guard.
- [ ] Reconcile `.claude/docs/reference-index.md` only if its classifier row would otherwise keep stating the old behavior.
- [ ] Verify with `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's independent position usefully tightens the host-codebase fit. I agree with its main hierarchy of evidence: branch-gone or branch-ancestor plus no live ahead worktree is the merge proof, and declared deliverable paths should remain explanatory signals instead of a downgrade gate. That matches the documented classifier purpose of deleting only provably merged residue while avoiding the live false negative caused by the current SWEEP prose and `classifyIssueRoot` gate (`.claude/docs/reference-index.md`).

I also agree that the series container needs a dedicated pure classifier shape. Claude is right that the current file already separates pure verdict functions from gatherers, so `classifySeriesContainer(signals)` plus `gatherSeriesContainer(...)` is a better host fit than forcing container evidence through `RootSeedSignals`. A container verdict is not the same question as a seed verdict: the container depends on series leaf phases in `state.yaml`, residual leaf folders, and live worktrees, while a standalone seed depends on whether its work landed and whether its paired folder remains. Keeping those signal types separate makes the tests clearer and keeps `SERIES.md` in its documented role as a stateless locator table (`.claude/docs/llm-context.md`).

The one place I would keep the planning recommendation slightly narrower than Claude's default is retiring the existing `classifyRootSeed` series-parent branch. I agree with Claude's DRY concern: two live series-verdict paths would be confusing. But the implementation plan should phrase removal as preferred when the self-tests and call graph show it is safe, not as a required first move. The issue's root cause is fixed by adding direct `series-candidate` enumeration and making that path phase-based and seed-independent; deleting the seed-coupled branch is valuable cleanup only if it stays inside that same diff and preserves standalone root-seed behavior. If removing it expands the patch, the simpler alternative should keep it dormant for this issue and leave a follow-up only if real duplication remains.

Claude's warning about ordering is also worth carrying into synthesis. The `merge-issue` SWEEP text currently repeats the exact bad contract: missing declared deliverables make a root `PENDING`. If the skill prose changes before the classifier does, the new series-retirement step still cannot retire the reported completed series. Workstream A should land with or before Workstream B, and both global skill trees should be edited in place so the old hard deliverable gate disappears from the operator-facing merge contract.

So my revised synthesis preference is: adopt Claude's first, second, and fourth fork answers outright; adopt the third as "add a third pure series-container classifier and remove the old seed-coupled series branch only if that remains a contained, covered cleanup." That keeps the planning path root-cause-first, DRY where safe, and still conservative about unrelated shipped behavior.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal confirms the main technical correction from my first rebuttal: `findSeriesLeavesByPhase` is not the right finished-container primitive because it calls `assertSeriesMatchesPhysical`, which requires physical leaf artifacts to match the leaves recorded in series `state.yaml`. A completed container is precisely the state where the leaf folders are intentionally gone, so the container verdict must parse series state and inspect the remaining container contents separately. That keeps lifecycle phase authoritative in `state.yaml` while keeping `SERIES.md` as a stateless locator table (`.claude/docs/llm-context.md`).

I also agree with Claude's retraction on `collectPhysicalArtifacts`. A residual leaf folder inside a series container is not an exceptional "stray prefixed migration artifact" for this classifier; it is evidence that the container should remain `pending`. Reusing a helper that throws there would turn a conservative verdict into a hard failure, so the implementation plan should require a plain container directory check for remaining leaf folders, distinct from state parsing.

The remaining disagreement is now smaller and should be framed as an implementation-scope guard, not a design split. I still would not make removal of the old `classifyRootSeed` series-parent branch an unconditional planning requirement. Claude's DRY end-state is right if the call graph and self-tests prove the branch is redundant after direct `series-candidate` enumeration. But the acceptance-critical behavior is the new phase-based, seed-independent container path; deleting the old seed-coupled branch should be required only when it is covered and contained in the same diff. If it expands risk or touches unrelated standalone seed behavior, synthesis should keep it as dormant legacy code and record cleanup only if actual duplication remains.

That gives synthesis a clean answer: no new lifecycle state, no deliverable-path exception parser, no `findSeriesLeavesByPhase` or `collectPhysicalArtifacts` in the finished-container verdict, and no second parser for series `state.yaml`. The only conditional is the cleanup of the old seed-coupled series branch. Everything else is settled by repo evidence and the documented issue lifecycle vocabulary (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`).

## Addendum Log

- Initial independent planning position written from `issues/merge-residue-sweep/planning/plan.md` and live framework surfaces without reading the peer consultant file.
- Rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum was not read.
- Rebuttal-of-rebuttal addendum written after reading Claude's rebuttal addendum at the operator's explicit request for a deeper debate.
