# Position

The approved planning synthesis settles what to change. The execution risk is no longer *what*, it is *sequencing and blast radius*, and a grounding pass over `merge-branch.ts` turned up one consequence the planning phase did not have.

Four observations shape my execution recommendation.

**1. The `state.yaml` safety argument holds, and I can now state it as a hard invariant rather than an observation.** `runMerge` routes to `mergeOwnIssueArtifactDeltas` whenever `issueArtifactDeltas.own` is non-empty, and `restoreOwnIssueRoot` runs unconditionally at line 102 before the commit at line 103 (`issues/.scripts/merge-branch.ts` - `runMerge`, `mergeOwnIssueArtifactDeltas`, `restoreOwnIssueRoot`). Own deltas and the restore pass are therefore coupled by construction: there is no path where the finalize commit carries owned artifacts and the restore is skipped. That is the invariant the whole defect-B repair rests on, and it should be written into the implementation plan in exactly that form, because it is what makes "commit the whole owned folder" safe rather than merely convenient.

**2. That same routing change quietly alters conflict handling, and neither planning consultant caught it.** The two merge paths dispose of a conflict differently. The plain path throws `MergeConflictError` and leaves the merge in progress (`issues/.scripts/merge-branch.ts:136-137`). The owned-artifact path first checks `conflicts.every(isOwnedIssueArtifactPath)` and, when any conflicted path is unowned, calls `git merge --abort` before throwing (`issues/.scripts/merge-branch.ts:96-99`). Today own deltas are rare, so a deliverable conflict lands on the plain path and stays in progress, which is exactly what the `merge-issue` workflow's step 3 expects when it says to resolve each conflict by file class with the merge in progress (`merge-issue/SKILL.md` - `## Merge Workflow` step 3). After the repair, own deltas are routine, so a deliverable conflict gets auto-aborted instead. I rate this **low-to-medium**, not high, for one grounded reason: NORMALIZE rebases the branch onto `main` before MERGE (`merge-issue/SKILL.md` - `## Merge Workflow` step 1), so deliverable conflicts are normally resolved at rebase time and merge-time conflicts are the uncommon residue. It is real, it is caused by this issue, and it must be recorded - but it does not justify reopening `merge-branch.ts`, which planning locked as a non-goal.

**3. Workstream 4 edits files that git cannot see.** The three `merge-issue` `SKILL.md` copies live under `C:/Users/ijura/` - outside the repository, outside any managed worktree, and outside version control entirely. They will not appear in `git status`, will not enter the branch diff, will not be reviewed by `check-issue`, will not be carried by the merge commit, and cannot be reverted with git. That makes them categorically unlike Workstreams 1-3 and they must not be sequenced as if they were part of the worktree change set.

**4. The auto-commit fixture repo is shaped wrong for what the plan asks of it.** `createFixtureRepo` builds the repo *and* adds a worktree named `sample` in one call, returning `{root, worktreePath}` (`issues/.scripts/auto-commit-if-dirty.ts` - `createFixtureRepo`). A series-leaf fixture needs a worktree named `leaf`. Its sibling solves this by building repo contents only and letting each fixture add its own worktree (`issues/.scripts/prune-worktree.ts` - `createFixtureRepo`, `runSelfTest`). Adopting that shape wholesale would rewrite all five existing call sites for no acceptance gain.

# Recommended Direction

**Execution order: fixtures red first, then production, then out-of-repo prose.**

Stage 1 - write the fixture changes against unmodified production code and run both suites. The plan requires proof that each new or inverted fixture fails before the repair (`planning/plan.md` - `## Detailed Checklist`, Workstream 5); the only way to produce that proof cheaply is to make it the first thing that happens, not a retrospective claim. Capture the failure output.

Stage 2 - apply the two production edits. Both suites go green.

Stage 3 - edit the three skill copies, last, so the prose describes shipped behavior.

**Fixture repo reshaping - parameterize the name, not the shape.** Give `createFixtureRepo` a single `worktreeName: string` parameter and always build the full content shape: the existing `issues/open/sample/state.yaml`, plus `issues/open/other/state.yaml`, plus the series triple (`issues/open/series/state.yaml`, `issues/open/series/SERIES.md`, and both leaf roots). This is a parameter, not a flag - it selects a name, it does not switch logic - so it stays inside the host rule against multi-mode helpers, and it touches five call sites by adding one argument each rather than restructuring them. Copy the series content verbatim from the sibling fixture, including the `SERIES.md` row form `01-leaf/01p-leaf/` and `02-sibling/02p-sibling/`, because `resolveIssueArtifactOwnership` derives a leaf's `artifactRoot` from those physical rows through `resolveSeriesLeafArtifact` and a divergent row shape will fail ownership resolution rather than fail an assertion (`issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`; `issues/.scripts/prune-worktree.ts` - `createFixtureRepo`).

**Production edits - exactly as the plan specifies, with two mechanical notes.** In `auto-commit-if-dirty.ts`, extend the existing `./lifecycle.ts` import with `isOwnedIssueArtifactPath` and `resolveIssueArtifactOwnership` only; do not import the `IssueArtifactOwnership` type, because `const ownership = resolveIssueArtifactOwnership(...)` infers it and an unused type import is diff noise (`issues/.scripts/auto-commit-if-dirty.ts` - module imports). And change the skipped-path report wording in the same edit that changes the filter, because three existing assertions match on the literal `Skipped 1 issue-folder path` (`issues/.scripts/auto-commit-if-dirty.ts` - `runSelfTest`); splitting those across stages produces a suite failure whose cause is wording rather than behavior, which corrupts the Stage-1 red signal.

**One fixture the plan does not name but should.** Pin the whole-namespace case: a dirty path of `issues/open` or `issues/open/` must classify as foreign and stay skipped. Under the composed predicate it does - it is lifecycle territory and it is not owned - but that outcome is load-bearing and currently unasserted, and `git status --porcelain` collapses a fully untracked directory to a single trailing-slash entry, so this is a reachable input rather than a hypothetical (`issues/.scripts/auto-commit-if-dirty.ts` - `parsePorcelainPaths`, `isIssueLifecyclePath`).

**Record the conflict-routing consequence; do not repair it here.** It belongs in the implementation plan's rollout notes with the exact operator remedy, and it is a candidate follow-up issue. Reopening `merge-branch.ts` mid-implementation would break the planning non-goal and widen a merge-blocking bug fix into merge-semantics work.

# Risks

Severity-ordered.

1. **Deliverable conflicts now auto-abort instead of staying in progress (low-medium).** Per observation 2. Mitigation is documentary plus one operator remedy in rollout notes: when `merge-branch.ts` returns `conflict` after this change, re-run the merge by hand with `git merge <branch> --no-ff` from the primary checkout and resolve by file class per the skill's step 3. Rebase-first ordering keeps the exposure small. Do not code around it in this issue.
2. **Out-of-repo skill edits are invisible and unrevertable (low-medium).** Per observation 3. Mitigation: sequence them last, outside the worktree, from the primary checkout; verify by empty `diff` across all three pairs; and record in rollout notes that a rollback of this issue's commits does **not** roll back the skill prose, so it must be reverted by hand if the repair is ever backed out.
3. **This issue's own merge only gets half the fix (low, but confusing if unrecorded).** NORMALIZE runs `auto-commit-if-dirty.ts` from the primary checkout on `main`, which still holds the pre-repair code until this issue's merge commit lands - so defect B will fire one last time on this issue's own merge and need one manual commit. FINALIZE's `prune-worktree.ts` runs *after* the merge, from a `main` that now holds the repair, so defect A will already be fixed. Expect an asymmetric self-merge and record it, or it reads as an incomplete repair (`merge-issue/SKILL.md` - `## Merge Workflow` steps 1 and 4).
4. **The Stage-1 red signal is easy to fake (low).** "Confirm each fixture fails before the repair" degrades into an unverified checkbox if production and fixtures are edited together. Mitigation is the staging above plus pasting the actual Stage-1 failure output into the implementation plan's review addendum as evidence.
5. **Series fixture wiring fails loudly but obscurely (low).** A mismatched `SERIES.md` row shape surfaces as an ownership-resolution throw from `lifecycle.ts`, not as a readable assertion failure. Mitigation: copy the sibling fixture's series block verbatim rather than re-authoring it.

# Simpler Alternative

Skip the fixture-repo reshaping: leave `createFixtureRepo` alone and add a second `createSeriesFixtureRepo` beside it.

I reject it. It duplicates roughly fifteen lines of repo-construction that already exist twice in this codebase, and the host rule the planning phase leaned on throughout is that duplicated ownership logic is precisely what caused this issue. Adding a second near-identical fixture builder while fixing a defect caused by a second near-identical ownership rule is the wrong shape, and the parameterized version is a smaller diff anyway.

A genuinely smaller variant worth naming: Workstream 4's optional bullet about noting post-deletion prune success in the `prune-worktree.ts` support line. It is accurate but it is the third sentence changed in an out-of-repo file for a repair whose acceptance criteria do not mention it. I would drop it and change only the two sentences the repair actually falsifies.

# Checklist

**Stage 1 - fixtures first, production untouched**

- [ ] Add the `worktreeName: string` parameter to `createFixtureRepo` in `auto-commit-if-dirty.ts` and thread it through all five existing call sites.
- [ ] Extend the fixture repo contents with `issues/open/other/state.yaml` and the series triple copied verbatim from the sibling fixture.
- [ ] Invert `ownDirtFixture`: both paths in `HEAD`, `git status --short` empty.
- [ ] Invert `onlyIssueDirtFixture`: commit lands, `HEAD` advances past the recorded pre-state, status clean.
- [ ] Update `crossIssueDirtFixture` for the new report wording and add the assertion that the foreign path is absent from the commit.
- [ ] Add the series-leaf fixture: leaf root plus shared `state.yaml` and `SERIES.md` eligible, sibling-leaf path skipped.
- [ ] Add the prefix-lookalike fixture: `issues/open/sample-extra/...` classifies as foreign.
- [ ] Add the whole-namespace fixture: `issues/open` and `issues/open/` classify as foreign.
- [ ] Add the prune post-deletion fixture: control-root `state.yaml` removed, worktree clean, expect `forced: false` and the directory gone.
- [ ] Run both `--self-test` suites and capture the failure output verbatim.
- [ ] Paste that output into `implementation/plan.md` under `## Review Addendum` as the red-before-green evidence.

**Stage 2 - production edits**

- [ ] `prune-worktree.ts`: move the porcelain read above ownership resolution; gate `resolveIssueArtifactOwnership` and the `dirtOutsideBoundary` refusal inside `porcelain.length > 0`; leave the throw message, `PruneResult`, and `forced` semantics byte-identical.
- [ ] `auto-commit-if-dirty.ts`: extend the `./lifecycle.ts` import with the two function names only.
- [ ] `auto-commit-if-dirty.ts`: resolve `ownership` after the clean early-return; replace the filter pair with the `isForeignIssueArtifact` composition; retain `isIssueLifecyclePath` and its hardcoded literal.
- [ ] `auto-commit-if-dirty.ts`: reword the skipped-path report in the same edit as the filter change.
- [ ] Re-run both suites; both green.
- [ ] Run `merge-branch.ts --self-test` and `lifecycle.ts --self-test`; both green.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`; both exit 0.

**Stage 3 - out-of-repo skill copies, last**

- [ ] Confirm the three copies are still byte-identical before editing; stop and reconcile if not.
- [ ] Remove the "rare uncommitted-at-merge path" framing from NORMALIZE.
- [ ] Give the `auto-commit-if-dirty.ts` support bullet the ownership qualifier its `prune-worktree.ts` sibling carries.
- [ ] Apply identically to `.claude`, `.codex`, `.pi/agent`; re-verify both `diff` pairs are empty.
- [ ] Confirm no step, command string, or message template moved.

**Rollout notes to write into `implementation/plan.md`**

- [ ] The own-deltas-implies-restore invariant, stated as an invariant.
- [ ] The conflict auto-abort consequence with the manual `git merge --no-ff` remedy, flagged as a follow-up candidate.
- [ ] The asymmetric self-merge: defect B fires once more on this issue's own merge, defect A does not.
- [ ] The skill copies are outside version control and survive a git revert of this issue.

**Preservation constraints**

- [ ] No change to `merge-branch.ts`, `classify-merged-issue-roots.ts`, `resolve-worktree.ts`, or the `transition` verb.
- [ ] No change to `resolveIssueArtifactOwnership` or `isOwnedIssueArtifactPath`; no new `lifecycle.ts` export.
- [ ] No unification of `parsePorcelainPaths` with `porcelainPaths`.
- [ ] No rename reconciliation; the existing suite comment stands.
- [ ] `AutoCommitError`, the CLI argument contract, and both exit codes unchanged.
- [ ] No `.claude/docs/reference-index.md` rows added.

## Rebuttal Addendum

Measured against Codex's independent implementation position only.

We agree on the whole production surface: porcelain-before-ownership in the prune path, the two-predicate composition in the auto-commit path, and `merge-branch.ts` left alone so the finalize commit's owned deltas reconcile through the existing route. There is no fork on *what to edit*. The disagreements are all about sequencing, evidence, and what the brief must carry.

**I concede the execution order.** My position staged all fixtures first and all production edits second; Codex interleaves per defect - prune fixture red, prune edit green, then auto-commit fixtures red, auto-commit edit green. Codex is right and I withdraw my staging. The two scripts are independent modules with independent `--self-test` entry points (`issues/.scripts/prune-worktree.ts` - `removeManagedWorktree`, `runSelfTest`; `issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit`, `runSelfTest`), so nothing forces a global barrier between them. A defect-local red/green loop attributes each failure to one defect; my global Stage 1 produces a mixed red across two suites where a wiring mistake in the series fixture is indistinguishable from a genuine pre-repair failure. Adopt Codex's steps 1-4 ordering and keep only the out-of-repo prose sequenced last, which both positions already agree on.

**One checklist item is wrong as written.** Codex's `Preserve foreign-path reporting, CLI arguments, commit message, and exit behavior` is correct for three of its four clauses and wrong for the first if read literally. The live report string is `Skipped N issue-folder path(s): ...`, built from `skippedIssuePaths` (`issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit`). After the repair that array no longer holds every issue-folder path, only the foreign ones, so preserving the wording would ship a message that misdescribes what was skipped - and three existing self-test assertions match that literal, so the wording edit cannot be deferred past the filter edit without producing a red whose cause is prose (`issues/.scripts/auto-commit-if-dirty.ts` - `runSelfTest`). The reporting *behavior* - count, JSON path list, appended to both return branches - must be preserved. The noun must change, in the same edit as the filter.

**Step 3 states a fixture requirement with no mechanism.** Codex asks for a series-leaf ownership fixture but its position never reaches the obstacle: `createFixtureRepo` builds the repository *and* adds a worktree hardcoded to `sample`, then returns `{root, worktreePath}` (`issues/.scripts/auto-commit-if-dirty.ts` - `createFixtureRepo`). Series-leaf ownership resolves against the worktree name, so a leaf fixture needs a worktree named `leaf` and cannot be expressed through the current helper at all. The gap has to be closed one of three ways - a second builder, the sibling's caller-adds-its-own-worktree shape, or a required `worktreeName: string` parameter - and the position picks none. My recommended direction picks the parameter; whichever the synthesis takes, the plan must name it, because "add a series-leaf fixture" is not executable against this helper as it stands.

**The merge-route risk stops one branch short.** Codex's `Merge-route misunderstanding` correctly identifies that routine owned deltas move merges off the fast-forward path onto `mergeOwnIssueArtifactDeltas` (`issues/.scripts/merge-branch.ts` - `runMerge`). But fast-forward versus merge commit is a history-shape difference, not a behavior difference. The behavioral difference is what those two routes do with a *conflict*: the plain route throws with the merge still in progress, while the owned route calls `git merge --abort` whenever any conflicted path falls outside the owned boundary (`issues/.scripts/merge-branch.ts` - `mergeOwnIssueArtifactDeltas`, `runMerge`). That is the half that changes what an operator sees and what the `merge-issue` step-3 resolution procedure can still act on. Framing the risk as "expected only when owned deltas exist" reads as benign and would let the consequence drop out of the brief; it needs to be recorded as an accepted limitation with the route difference spelled out.

**Two items the position does not carry and the brief needs.** First, Codex's step 6 treats the three `merge-issue/SKILL.md` copies as an ordering and byte-equality problem, which they are, but not as a version-control problem, which they also are: they sit outside the repository, so they never enter `git status`, the branch diff, `check-issue`, or the merge commit, and a revert of this issue leaves the edited prose in place. Second, this issue's own merge gets an asymmetric fix - NORMALIZE runs `auto-commit-if-dirty.ts` from a `main` that still holds the pre-repair code, so defect B fires one final time, while FINALIZE runs `prune-worktree.ts` after the merge lands and so already gets defect A fixed (`merge-issue/SKILL.md` - `## Merge Workflow` steps 1 and 4). Unrecorded, that asymmetry reads as a failed repair.

**Two smaller notes.** Codex's leading `Canonical brief gap` risk - that `implementation/plan.md` is still scaffolding - is factually right but it is a precondition of the consult workflow, not a risk of the repair; it is discharged by the act of synthesizing and should not occupy a slot in the implementation brief's risk list. And Codex's fixture checklist covers own-root, series leaf, and sibling leaf but not the prefix-lookalike case (`issues/open/sample-extra/...`), which is the one input where a naive `startsWith` on the artifact root would silently misclassify; the segment-aware matching in `isOwnedIssueArtifactPath` handles it, and that is exactly why it is worth pinning (`issues/.scripts/lifecycle.ts` - `isOwnedIssueArtifactPath`).

## Addendum Log

- 2026-07-25 - Placeholder file created during issue scaffolding.
- 2026-07-25 - Claude independent implementation position written against the approved planning synthesis and a fresh grounding pass over `merge-branch.ts` conflict routing, the auto-commit fixture shape, and the out-of-repo skill copies.
- 2026-07-25 - Claude completed implementation rebuttal round 1, conceding Codex's per-defect red/green ordering while challenging the preserved report wording, the unmechanized series fixture, the understated merge-route risk, and two missing brief items.
