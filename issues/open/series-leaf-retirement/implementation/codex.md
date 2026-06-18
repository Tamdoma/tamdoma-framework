# Position

Implement this as a narrow executable-contract repair, not as a merge-skill prose cleanup with code following along. The load-bearing change should be a lifecycle-owned terminality predicate over `SeriesState`, with the classifier using that predicate to decide whether a series container can retire and with the prose mirrors describing that same rule. `issues/.scripts/lifecycle.ts`

The implementation should also treat the current `implementation/plan.md` status line as stale phase text during synthesis: the control-root lifecycle now reports `I-draft`, while the implementation brief still says "Awaiting planning approval." The code work can still be planned from the synthesized planning decision, but the implementation synthesis should make the brief read as the current execution-planning contract before it is approved. `issues/.scripts/lifecycle.ts`

# Recommended Direction

Use four small slices, in this order.

First, add `isSeriesContainerRetirementEligible(seriesState: SeriesState): boolean` to `issues/.scripts/lifecycle.ts`, returning true only when every leaf phase is `D-merge`. Add one exported assertion that wraps the predicate and throws with `series`, `leaf`, and the non-terminal leaf list when premature per-leaf retirement is attempted. This keeps phase terminality in the lifecycle module, matching the documented split where lifecycle.ts owns executable lifecycle law and skills own prompt-native workflow semantics. `.claude/docs/reference-index.md` `issues/.scripts/lifecycle.ts`

Second, route `issues/.scripts/classify-merged-issue-roots.ts` through that predicate. Replace the two inline `leafState.phase !== 'D-merge'` computations in root-seed and container gathering, remove `residualLeafFolderPresent` as a pending trigger, and stop adding each `D-merge` series leaf as an independent issue-root signal. The classifier should only return `merged` for the whole series container when the lifecycle predicate is true, no leaf worktree is live, and every leaf branch is gone or an ancestor of `HEAD`. `issues/.scripts/classify-merged-issue-roots.ts`

Third, make `prune-worktree.ts` inspect dirt before removal and force only when every dirty path belongs to the merged issue's owned artifact boundary. For standalone names, that is `issues/open/<name>/`. For a series leaf name, resolve the owning series through the live lifecycle structures and use `issues/open/<series>/`, because the inert snapshot may include `SERIES.md`, master `state.yaml`, and sibling series metadata. Foreign dirty paths, including another issue under `issues/open/**`, should still fail with the worktree name, branch, path, and offending paths. `.claude/docs/framework-overview.md` `issues/.scripts/prune-worktree.ts`

Fourth, edit both global merge-issue mirrors in the same pass. FINALIZE should say a series-leaf merge advances the ledger and retains leaf artifacts; SWEEP should say only final all-terminal container retirement removes the series folder, rows, state, and parent seed. The current prose still contains both "remove this root" and "never delete a leaf folder while its series row survives," so the implementation must remove the contradiction from both mirrors. `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

# Risks

- The main risk is naming the lifecycle predicate as though it proves git cleanup safety. It should name phase terminality / container-retirement eligibility only; branch ancestry and live-worktree checks remain classifier responsibilities. `.claude/docs/reference-index.md` `issues/.scripts/classify-merged-issue-roots.ts`
- The prune fix can become too broad if it treats all `issues/open/**` dirt as disposable. The framework docs say managed-worktree issue copies are inert snapshots, but merge reconciliation stops on cross-issue artifact deltas; prune should mirror that ownership boundary. `.claude/docs/framework-overview.md`
- Removing `residualLeafFolderPresent` as a pending trigger is correct only if container retirement removes the whole series root in one decision. Leaving partial container-retirement behavior in prose or tests would reintroduce physical/state drift against `assertSeriesMatchesPhysical`. `issues/.scripts/lifecycle.ts`
- Out-of-repo skill edits will not be protected by the issue branch merge. The implementer must explicitly verify both global mirrors, because repository tests alone cannot prove those files moved. `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

# Simpler Alternative

A smaller patch could change only `classifySeriesContainer` and the merge prose, leaving the lifecycle module without an exported guard and leaving prune as a manual cleanup wart. I do not recommend that version: it would fix the visible over-delete path, but it would leave no reusable refusal for premature leaf retirement and would not address the reproduced happy-path prune failure. `issues/.scripts/classify-merged-issue-roots.ts` `issues/.scripts/prune-worktree.ts`

# Checklist

- [ ] Add the lifecycle predicate and guard in `issues/.scripts/lifecycle.ts`, plus self-test coverage for all-terminal, non-terminal, guard-pass, and guard-throw cases.
- [ ] Import the lifecycle predicate into `issues/.scripts/classify-merged-issue-roots.ts`; remove inline all-leaves-terminal checks from root-seed and container gathering.
- [ ] Change series-container classification so retained leaf folders do not block final container eligibility, while live leaf worktrees and non-ancestor leaf branches still do.
- [ ] Stop collecting `D-merge` series leaves as independent merged issue roots while their series container is still the retirement unit.
- [ ] Add classifier self-tests for one terminal leaf in a live series, all-terminal container retirement, and terminal container with an unmerged leaf branch.
- [ ] Update `issues/.scripts/prune-worktree.ts` to read porcelain status, resolve owned artifact boundary, force only owned inert snapshot dirt, and throw on foreign dirty paths.
- [ ] Add prune coverage for owned snapshot dirt and foreign `issues/open/<other>/` dirt.
- [ ] Edit both global merge-issue mirrors and verify they contain one non-contradictory series-retirement rule.
- [ ] Update `.claude/docs/reference-index.md` rows for the classifier and lifecycle predicate if the implementation names the new contract there.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` and `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`; run any new prune self-test or fixture command added by the implementation.

## Rebuttal Addendum

Claude's implementation position improves my independent pass by making the current deletion mechanics sharper, and I would carry most of it into synthesis.

I agree with Claude's first correction: the duplicated "all leaves terminal" checks are not currently in `lifecycle.ts`; they are in `gatherRootSeed` and `gatherSeriesContainer`, so implementation should add the lifecycle predicate and then import it into `issues/.scripts/classify-merged-issue-roots.ts` to replace both classifier-local checks. That is the right DRY move and it preserves the documented split where `lifecycle.ts` owns executable lifecycle law while the classifier composes that law with git/worktree evidence. `.claude/docs/reference-index.md` `issues/.scripts/classify-merged-issue-roots.ts`

I also agree that the per-leaf gather loop in `collectIssueRootSignals` is the load-bearing over-delete path. Dropping `residualLeafFolderPresent` from `classifySeriesContainer` is still required, but it mainly lets the final all-terminal container become eligible while retained folders still exist. It does not by itself stop the mid-series deletion verdict. The implementation plan should state both edits separately so an implementer cannot satisfy the visible container predicate and leave the actual per-leaf `merged` emission alive. `issues/.scripts/classify-merged-issue-roots.ts`

Claude is right that the guard has no production caller today. The classifier enforces the fix now by not emitting per-leaf merged residue; the lifecycle guard is a tested refusal primitive for future cleanup code or future skill/script hardening. Synthesis should name that honestly instead of inventing a fake call site or weakening the guard into an optional nice-to-have. `issues/.scripts/lifecycle.ts`

On prune, I agree with the owned-boundary shape and with using `git status --porcelain -z` plus segment-aware path matching. One synthesis detail I would tighten: the boundary resolver should reuse exported lifecycle helpers such as `discoverSeriesStates`, `seriesDir`, `issueDir`, and `normalizeRepoPath` rather than introducing an independent path vocabulary. The framework docs already define managed worktree issue copies as inert snapshots, but also say merge reconciliation stops on cross-issue artifact deltas, so the force lane must remain exactly "own issue root" or "owning series container," not `issues/open/**`. `.claude/docs/framework-overview.md` `issues/.scripts/prune-worktree.ts`

The only place I would be slightly more conservative than Claude is helper removal. Removing `seriesLeafArtifactsByPhase`, `collectSeriesLeafArtifacts`, `SeriesLeafArtifact`, and `residualLeafFolderPresent` is correct if `rg` proves they become unreferenced after the classifier change, but the implementation plan should phrase that as "remove after proving unreferenced" rather than as an unconditional pre-commit task. There is a similarly named exported `findSeriesLeavesByPhase` in `lifecycle.ts` that must remain untouched. `issues/.scripts/lifecycle.ts` `issues/.scripts/classify-merged-issue-roots.ts`

I accept Claude's added `bun run hooks:typecheck` verification because `package.json` defines that script. The final verification set should still lead with the issue-specific self-tests from the planning brief, then add typecheck as the cross-cutting TypeScript safety pass. `package.json`

## Addendum Log

- 2026-06-18 - Scaffold created at issue import.
- 2026-06-18 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live grounding surfaces; peer implementation position intentionally not read.
- 2026-06-18 - Codex rebuttal addendum written against Claude's independent implementation position; peer rebuttal addendum intentionally not read.
