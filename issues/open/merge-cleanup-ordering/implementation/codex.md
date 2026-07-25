# Position

The approved planning synthesis is execution-ready in substance, but the canonical implementation brief is still placeholder scaffolding. Implementation synthesis must first translate the settled planning decision into `implementation/plan.md`; execution should then remain a narrow two-script repair plus fixture updates and the three-copy `merge-issue` prose correction.

The production change should preserve the planning decision exactly:

1. In `removeManagedWorktree`, read porcelain before resolving ownership and resolve ownership only when dirt exists. The ownership value currently serves only `dirtOutsideBoundary`, so a clean worktree needs no issue artifact state to be classified (`issues/.scripts/prune-worktree.ts` - `removeManagedWorktree`, `dirtOutsideBoundary`).
2. In `runAutoCommit`, preserve the clean early return, then resolve the existing shared ownership model and classify only lifecycle paths outside that model as foreign. `resolveIssueArtifactOwnership` already distinguishes standalone roots from series leaf roots and exact shared series files, while `isOwnedIssueArtifactPath` performs segment-aware matching (`issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`).
3. Preserve downstream reconciliation rather than adding a new merge path. When the finalize commit carries owned issue-artifact deltas, `runMerge` already selects `mergeOwnIssueArtifactDeltas`, which restores the control-root artifact state before committing the merge (`issues/.scripts/merge-branch.ts` - `runMerge`, `mergeOwnIssueArtifactDeltas`, `restoreOwnIssueRoot`).

# Recommended Direction

Use a test-first execution order that proves each reported failure against the old behavior, applies the smallest production edit, then runs the downstream regression suite:

1. Add the clean-after-state-deletion prune fixture and confirm it fails because `removeManagedWorktree` resolves ownership before reading status (`issues/.scripts/prune-worktree.ts` - `removeManagedWorktree`, `runSelfTest`).
2. Reorder `removeManagedWorktree` without changing its result type, refusal message, force decision, or ownership predicate.
3. Invert the standalone own-artifact auto-commit fixtures and add the series-leaf ownership fixture. The current fixture repository models only a standalone issue, while the shared ownership primitive also grants a series leaf its artifact root plus exact `state.yaml` and `SERIES.md` paths (`issues/.scripts/auto-commit-if-dirty.ts` - `createFixtureRepo`, `runSelfTest`; `issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`).
4. Import and compose `resolveIssueArtifactOwnership` with `isOwnedIssueArtifactPath` inside `runAutoCommit`, after the clean return. Keep `isIssueLifecyclePath` as the separate territory predicate so ordinary deliverables remain eligible while foreign issue artifacts remain skipped (`issues/.scripts/auto-commit-if-dirty.ts` - `isIssueLifecyclePath`, `runAutoCommit`).
5. Run the two changed suites and the lifecycle and merge consumers explicitly. The merge suite is material because owned artifact deltas select a forced merge-commit reconciliation route instead of the plain merge route (`issues/.scripts/merge-branch.ts` - `branchIssueArtifactDeltas`, `runMerge`).
6. Only after code and fixtures are green, update the two stale descriptions in all three global `merge-issue/SKILL.md` copies and prove byte equality. The copies are currently byte-identical, and the live NORMALIZE and support-file prose still describe dirty finalization as rare and omit auto-commit ownership semantics (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow`, `## Support Files`).

# Risks

- **Canonical brief gap:** Starting implementation while `implementation/plan.md` remains placeholder text would leave the execution contract, verification order, and accepted limitations outside the canonical implementation file. Synthesis must repair that before `I-ready`.
- **Foreign-path regression:** Replacing `isIssueLifecyclePath` outright with `isOwnedIssueArtifactPath` would wrongly make another issue's artifact look like an ordinary eligible deliverable. The two-predicate composition is required (`issues/.scripts/auto-commit-if-dirty.ts` - `isIssueLifecyclePath`, `runAutoCommit`; `issues/.scripts/lifecycle.ts` - `isOwnedIssueArtifactPath`).
- **Series ownership regression:** A standalone-only fixture cannot prove exact shared-file eligibility or sibling-leaf rejection, although those are explicit ownership states in the shared primitive (`issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`).
- **Merge-route misunderstanding:** Committing owned issue artifacts can change the downstream result from fast-forward to merge-commit. That is expected only when owned deltas exist, and `merge-branch.ts` must remain unchanged (`issues/.scripts/merge-branch.ts` - `runMerge`).
- **Over-coupled prune fixture:** Do not pin the dirty-plus-deleted-state lifecycle error wording. The preserved safety property is that dirty worktrees without resolvable ownership fail rather than being force-removed.
- **Global-copy drift:** Editing the three skill files independently risks divergence. Apply one identical replacement and verify both diff pairs before and after.

# Simpler Alternative

The smallest safe implementation is the approved one: reorder one ownership lookup, replace one ownership-blind filter with a composition of two existing predicates, extend existing self-test fixtures, and correct two stale prose descriptions. Do not add a helper to `prune-worktree.ts`, a new ownership abstraction, a `state.yaml` carve-out, fallback ownership inference, rename handling, or aggregate-test wiring.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning synthesis before implementation approval.
- [ ] Add and pre-repair-fail the clean post-deletion prune fixture.
- [ ] Move prune ownership resolution inside the dirty branch; preserve errors, return shape, and force semantics.
- [ ] Invert own-folder auto-commit fixtures to assert committed paths, advanced `HEAD`, and clean status.
- [ ] Add series-leaf coverage for leaf root and shared files as eligible, sibling leaf as skipped.
- [ ] Resolve ownership after the clean return and classify foreign issue artifacts with both predicates.
- [ ] Preserve foreign-path reporting, CLI arguments, commit message, and exit behavior.
- [ ] Run `prune-worktree.ts --self-test`, `auto-commit-if-dirty.ts --self-test`, `merge-branch.ts --self-test`, and `lifecycle.ts --self-test`.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Update only the settled NORMALIZE and support-file prose in all three `merge-issue` skill copies.
- [ ] Verify the three skill copies remain byte-identical and workflow steps, commands, and finalize-message template remain unchanged.

## Rebuttal Addendum

Claude's execution position substantially strengthens the plan in three places, and I adopt them.

First, the implementation plan should state the merge safety property as an invariant: whenever `branchIssueArtifactDeltas` finds an owned delta, `runMerge` delegates to `mergeOwnIssueArtifactDeltas`, and that function restores the control-root-owned artifact surfaces before committing. The production path couples owned-delta detection and restoration; the repair does not depend on an optional cleanup call (`issues/.scripts/merge-branch.ts` - `branchIssueArtifactDeltas`, `runMerge`, `mergeOwnIssueArtifactDeltas`, `restoreOwnIssueRoot`).

Second, the series fixture should parameterize `createFixtureRepo` with the worktree name rather than duplicate the fixture builder or restructure every fixture around caller-owned worktree creation. The current helper creates both repository and `sample` worktree, while the shared ownership resolver requires a `leaf` worktree name to resolve the series leaf. A required name parameter is the smallest host-shaped change and does not introduce mode-switching behavior (`issues/.scripts/auto-commit-if-dirty.ts` - `createFixtureRepo`, `runSelfTest`; `issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`).

Third, the three global skill edits must be treated as an out-of-repository rollout action. They are not branch deliverables, will not appear in the issue diff, and will not be reverted with the implementation commit. Sequence them last, verify byte equality directly, and record their independent rollback requirement (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow`, `## Support Files`).

Claude also found a real downstream consequence that the synthesized implementation brief must preserve as an accepted limitation, not silently omit. The owned-artifact merge route aborts a merge when any conflict is outside the owned issue-artifact boundary, whereas the plain route reports the conflict with the merge still in progress. Because NORMALIZE rebases first and rechecks `main`, exposure is bounded, and planning explicitly excludes changing `merge-branch.ts`; therefore this issue should document the route difference and leave a semantic repair to a follow-up rather than widen production scope (`issues/.scripts/merge-branch.ts` - `mergeOwnIssueArtifactDeltas`, `runMerge`; `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow` steps 1 and 3).

I do not adopt two proposed details.

1. **Do not require a whole-namespace fixture.** `isIssueLifecyclePath` already explicitly classifies both `issues/open` and descendants, and the production repair leaves that function unchanged. The reachable regression surface introduced here is ownership composition, which the own-root, sibling-leaf, foreign-root, and prefix-lookalike fixtures cover. Manufacturing a git fixture specifically to make porcelain collapse an untracked namespace adds setup complexity without testing changed code (`issues/.scripts/auto-commit-if-dirty.ts` - `isIssueLifecyclePath`, `parsePorcelainPaths`, `runSelfTest`).
2. **Do not prescribe a manual merge command as the rollout remedy in this issue.** The global merge skill already owns conflict handling, and this issue promises not to change its commands or workflow. The implementation plan should report that the support script may return an aborted conflict on the owned-delta route and name it as follow-up risk; hard-coding an alternate hand-run `git merge --no-ff` procedure would introduce a second merge path without review or fixtures (`C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow` step 3; `issues/.scripts/merge-branch.ts` - `mergeOwnIssueArtifactDeltas`).

Finally, I agree that red-before-green evidence must be real, but the durable contract should require captured command and failure evidence rather than mandate pasting volatile terminal output into `## Review Addendum`. The review addendum is the repair-checklist surface, not a test transcript. Record which fixture failed and why, then retain the exact command output in the implementation/check report produced by the executing workflow.

## Addendum Log

- 2026-07-25 - Placeholder file created during issue scaffolding.
- 2026-07-25 - Codex completed the initial independent implementation position from the approved planning synthesis and live merge-support scripts.
- 2026-07-25 - Codex completed implementation rebuttal round 1, adopting the ownership invariant, parameterized series fixture, out-of-repo rollout treatment, and conflict-route limitation while rejecting an unchanged-predicate namespace fixture and an unreviewed manual merge path.
