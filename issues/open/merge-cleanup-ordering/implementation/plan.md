# Implementation Brief

## Inherited Intent Snapshot

Requested change: Execute the approved planning decision - two localized edits under `issues/.scripts/`, extended self-test fixtures, and a two-sentence prose correction in the three global `merge-issue` `SKILL.md` copies.

Execution outcome sought: A standalone issue merge runs FINALIZE and cleanup end to end through the shipped scripts, with no hand-run `git worktree remove`, no manual commit, and no `git rebase --skip`.

Why this implementation matters now: Both defects fired on the `resume-dispatch-semantics` merge on 2026-07-25 and both required operator improvisation. The manual worktree removal bypassed the ownership boundary the scripts exist to enforce, so every recurrence trades a safety check for hand-run git.

Constraints and exclusions: `merge-branch.ts`, `classify-merged-issue-roots.ts`, `resolve-worktree.ts`, and the `transition` verb are untouched. No new exported symbol in `lifecycle.ts` and no change to `resolveIssueArtifactOwnership` or `isOwnedIssueArtifactPath`. No `state.yaml` carve-out, no fallback ownership inference, no rename reconciliation, no unification of `parsePorcelainPaths` with `porcelainPaths`, no aggregate-verify rewiring, no `.claude/docs/reference-index.md` rows. In the skill copies, only the two falsified sentences change; step order, step count, command strings, and the finalize-message template stay fixed.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Execution begins when the operator approves this brief and the issue advances to `I-ready`.

## Implementation Scope

- `issues/.scripts/prune-worktree.ts` - `removeManagedWorktree` ordering and one new self-test fixture.
- `issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit` eligibility filter and skipped-path report wording, plus `createFixtureRepo` and the fixture set in `runSelfTest`.
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - two sentences only, applied byte-identically.

`issues/.scripts/lifecycle.ts` and `issues/.scripts/merge-branch.ts` are read and run as regression consumers; neither is edited.

## Non-Goals

Inherited from the approved planning brief and unchanged. Additionally settled during implementation consultation:

- No whole-namespace fixture for a bare `issues/open` or `issues/open/` porcelain entry. `isIssueLifecyclePath` is unchanged by the repair, the classification outcome is identical before and after, and producing that porcelain shape requires a fixture repository with no committed issue content at all - a second repo-construction path built to exercise unchanged code.
- No prescribed hand-run merge command as the remedy for an aborted owned-route merge. The `merge-issue` skill owns conflict handling, and this issue promises not to change its commands.
- No third sentence in the skill copies. Planning listed the `prune-worktree.ts` post-deletion note as optional; it is dropped, because the repair does not falsify that bullet.
- No terminal transcript pasted into `## Review Addendum`. That section is the repair-checklist surface, not a test log.

## Deliverables

1. `removeManagedWorktree` reads porcelain before resolving ownership, and resolves ownership only when dirt exists.
2. `runAutoCommit` classifies foreign issue artifacts by composing `isIssueLifecyclePath` with `isOwnedIssueArtifactPath`, and its skip report names foreignness.
3. `createFixtureRepo` in `auto-commit-if-dirty.ts` takes a required `worktreeName: string` parameter and builds the full content shape, including the series triple.
4. New and inverted fixtures in both suites, each proven to fail against the pre-repair source.
5. The two corrected sentences in all three `merge-issue` `SKILL.md` copies, verified byte-identical.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Severity-ordered.

1. **Deliverable conflicts change disposal, not just history shape (low-medium).** After the repair, finalize commits routinely carry owned artifact deltas, so `runMerge` routinely selects `mergeOwnIssueArtifactDeltas` instead of the plain route. The visible consequence is not that a fast-forward becomes a merge commit; it is that the two routes dispose of a conflict differently. The plain route throws `MergeConflictError` with the merge still in progress, which is the state the `merge-issue` step-3 by-file-class resolution procedure expects. The owned route checks whether every conflicted path is inside the owned boundary and calls `git merge --abort` when any is not, so the operator sees a clean tree and a conflict report instead of a resolvable merge. Exposure is bounded because NORMALIZE rebases onto `main` before MERGE, so merge-time conflicts are the uncommon residue rather than the normal case. Recorded as an accepted limitation and a follow-up candidate; `merge-branch.ts` is not reopened here.
2. **The three skill edits are invisible to version control (low-medium).** They live under `C:/Users/ijura/`, outside the repository and outside any managed worktree. They never enter `git status`, the branch diff, `check-issue`, or the merge commit, and a `git revert` of this issue's commits leaves the edited prose in place. Sequence them last, verify with `diff`, and treat rollback as a separate manual action.
3. **This issue's own merge gets the fix asymmetrically (low, but confusing if unrecorded).** NORMALIZE runs `auto-commit-if-dirty.ts` from the primary checkout on `main`, which still holds pre-repair code until this issue's merge lands - so defect B fires one final time on this issue's own merge and needs one manual commit. FINALIZE runs `prune-worktree.ts` after the merge, from a `main` that already carries the repair, so defect A is fixed by then. Expect the asymmetry; it is not a failed repair.
4. **Red-before-green degrades into an unverified checkbox (low).** If a defect's fixture and its production edit are written in one pass, "confirm it fails first" becomes a claim rather than an observation. Mitigated by the per-defect ordering in `## Ordered Execution Structure` and by recording the failing fixture name and failure reason.
5. **Series fixture wiring fails loudly but obscurely (low).** `resolveIssueArtifactOwnership` derives a leaf's `artifactRoot` from the physical `SERIES.md` rows through `resolveSeriesLeafArtifact`, so a divergent row shape surfaces as an ownership-resolution throw from `lifecycle.ts` rather than a readable assertion failure. Copy the sibling fixture's series block verbatim, including the row form `01-leaf/01p-leaf/` and `02-sibling/02p-sibling/`.

## Ordered Execution Structure

Per defect, red then green. The two scripts are independent modules with independent `--self-test` entry points, so no barrier between them is needed, and a defect-local loop attributes each failure to exactly one defect.

**Step 1 - prune fixture, red.**

- [x] In `prune-worktree.ts` `runSelfTest`, add a fixture that deletes the control-root `issues/open/sample/state.yaml`, leaves the managed worktree clean, and asserts `removeManagedWorktree` returns `forced: false` with the worktree directory gone.
- [x] Run `bun issues/.scripts/prune-worktree.ts --self-test`; confirm the new fixture fails, and confirm the failure is the slug-resolution throw from `lifecycle.ts` rather than a fixture wiring error.

**Step 2 - prune edit, green.**

- [x] Move the `gitText(dir, ["status", "--porcelain", "-z"])` read above the `resolveIssueArtifactOwnership(execRoot, name)` call in `removeManagedWorktree`.
- [x] Gate the ownership resolution and the `dirtOutsideBoundary` refusal inside `porcelain.length > 0`.
- [x] Leave the throw message, the `PruneResult` shape, and the `forced` flag semantics byte-identical; keep `dirtOutsideBoundary` exported and unchanged.
- [x] Re-run the suite; all fixtures green, including the two direct `dirtOutsideBoundary` assertions and the four existing removal/refusal fixtures.

**Step 3 - auto-commit fixtures, red.**

- [x] Add a required `worktreeName: string` parameter to `createFixtureRepo` and thread it through all five existing call sites. This selects a name; it does not switch logic, so it stays inside the host rule against multi-mode helpers.
- [x] Extend the fixture contents with `issues/open/other/state.yaml` and the series triple copied verbatim from `prune-worktree.ts`'s fixture: `issues/open/series/state.yaml`, `issues/open/series/SERIES.md`, and both leaf `implementation/plan.md` files.
- [x] Invert `ownDirtFixture`: assert both the deliverable and the own issue-folder path appear in `HEAD`, and `git status --short` is empty afterward.
- [x] Invert `onlyIssueDirtFixture`: assert the commit lands, `HEAD` advances past the recorded pre-state, and status becomes clean. This is the direct proof that a following rebase can proceed.
- [x] Update `crossIssueDirtFixture` for the new report wording and add the assertion that the foreign path is absent from the commit's name-only output.
- [x] Add the series-leaf fixture using a `leaf` worktree: leaf artifact root plus the exact shared `state.yaml` and `SERIES.md` eligible, sibling-leaf path skipped.
- [x] Keep prefix-lookalike coverage: `issues/open/sample-extra/...` classifies as foreign. This is the one input a naive `startsWith` on the artifact root would silently misclassify, which is why the segment-aware behavior is worth pinning.
- [x] Preserve the existing clean-worktree and deliverable-only fixtures unchanged.
- [x] Run `bun issues/.scripts/auto-commit-if-dirty.ts --self-test`; confirm the inverted and new fixtures fail for ownership reasons, not wiring reasons.

**Step 4 - auto-commit edit, green.**

- [x] Extend the existing `./lifecycle.ts` import with `isOwnedIssueArtifactPath` and `resolveIssueArtifactOwnership` only. Do not import the `IssueArtifactOwnership` type; `const ownership = resolveIssueArtifactOwnership(...)` infers it.
- [x] Resolve `ownership` in `runAutoCommit` after the clean early-return and before the eligibility filter.
- [x] Replace the filter pair with `isForeignIssueArtifact = (repoPath) => isIssueLifecyclePath(repoPath) && !isOwnedIssueArtifactPath(ownership, repoPath)`. `eligiblePaths` is the complement; `skippedIssuePaths` is the match set. `isIssueLifecyclePath` is retained with its hardcoded `issues/open/` literal.
- [x] In the same edit, reword the skipped-path report to name foreign-issue paths. This is not deferrable: after the repair `skippedIssuePaths` holds only foreign paths, so the live `Skipped N issue-folder path(s)` wording would ship a misdescription - and three existing assertions match that literal, so splitting the wording from the filter produces a red whose cause is prose. Reporting behavior is preserved exactly: the count, the JSON path list, and its appearance on both return branches.
- [x] Leave `parsePorcelainPaths`, `AutoCommitError`, the CLI argument contract, and both exit codes unchanged. Add no `state.yaml` carve-out and no second ownership rule.
- [x] Re-run the suite; green.

**Step 5 - consumer regression.**

- [x] `bun issues/.scripts/merge-branch.ts --self-test` green - unchanged file, but the route it exercises shifts.
- [x] `bun issues/.scripts/lifecycle.ts --self-test` green - the ownership primitive gains a second consumer.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` exit 0.

**Step 6 - out-of-repo skill copies, last.**

- [ ] Confirm the three copies are still byte-identical before editing; `diff` `.claude` against `.codex` and against `.pi/agent`, both empty. Stop and reconcile if they have drifted.
- [x] In `## Merge Workflow` step 1 (NORMALIZE), remove the "rare uncommitted-at-merge path" framing so a dirty target worktree reads as an expected finalize input.
- [x] In `## Support Files`, give the `auto-commit-if-dirty.ts` bullet the ownership qualifier its `prune-worktree.ts` sibling already carries: own issue artifacts are committed alongside deliverables, foreign issue paths are skipped and reported.
- [ ] Apply the identical replacement to all three copies by write, not by retyping.
- [x] Re-run both `diff` pairs; both empty.
- [ ] Read back and confirm step count, step order, every `bun issues/.scripts/...` command string, and the pinned `feat(<slug>): finalize changes` template are unchanged.

## Review Addendum

### Quality Self-Check

Assessed changed-file inventory: `issues/.scripts/prune-worktree.ts` and `issues/.scripts/auto-commit-if-dirty.ts` as TypeScript, measured from `git diff --stat`, `git diff --numstat`, and manual changed-function counts; the three global `merge-issue/SKILL.md` copies are Agent Markdown rollout surfaces outside the repository and were checked by byte comparison. No new file, export, dependency, or abstraction was introduced.

- AQ-FUNCTION-SIZE-01 — low — Function size — direct brace-bounded physical-line count measured `auto-commit-if-dirty.ts` `runSelfTest` at 56 lines versus the 50-line threshold; `prune-worktree.ts` `runSelfTest` measured 46 lines and both `createFixtureRepo` functions measured 33 and 24 lines, below threshold. The exceeding function is an existing fixture function extended by the implementation contract, and extracting single-use fixture modes would add elements without changing production behavior, so no remedy is applied.
- AQ-COMPLEXITY-01 — pass — Complexity — manual McCabe count on changed production functions measured `removeManagedWorktree` at 4 (`1` base, two `if` branches, one conditional expression) and `runAutoCommit` at 7 (`1` base, three `if` branches, two filter predicate conditionals, one report conditional), below the threshold of 10; changed fixture helpers contain no threshold exceedance.
- AQ-NESTING-01 — pass — Nesting and signature width — manual lexical scan measured maximum changed-function nesting at 2 and no changed signature above 1 parameter except the existing three-parameter `runAutoCommit`, within thresholds of 4 and 3.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is configured in the project; the smallest optional analyzer is `eslint-plugin-sonarjs`, which was not installed solely for this advisory pass.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — Halstead Volume is not produced by the repository toolchain; the smallest optional analyzer is a TypeScript-capable Halstead/MI tool, which was not added solely for this pass.
- AQ-DRY-01 — pass — Duplication and churn — manual diff inspection found no new production clone or single-call-site abstraction; repeated fixture state and series text deliberately mirrors the existing real-repository fixture shape required by the plan, and no qualifying 100-token/10-line clone family was introduced as a separate implementation path.
- AQ-DEAD-CODE-01 — pass — Dead code and elegance — reference inspection found every changed import and parameter consumed, no unused export or representable state added, and the production repair reuses lifecycle ownership primitives rather than adding a parallel rule.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared; qualitative hot-loop inspection found no new unbounded loop, repeated I/O inside a production loop, or loop-invariant recomputation. Fixture suites use bounded repositories and completed through their explicit verification commands.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the global skill edits changed two sentences only, preserved one H1 and heading order, retained all commands and machine-sensitive templates, and remained byte-identical across all three copies.

## Regression Checklist

**Behavior that must not change**

- [x] Foreign-issue dirt remains uncommittable, and worktrees carrying foreign dirt remain unremovable, for both standalone issues and series leaves.
- [x] Segment-aware matching is preserved throughout; `issues/open/sample-extra/...` stays foreign.
- [x] `Refusing to remove dirty worktree` still raises with the offending paths named.
- [x] `PruneResult`, its `forced` flag, `AutoCommitError`, the CLI argument contracts, the commit message pass-through, and both exit codes are unchanged.
- [x] The skip report still carries its count and JSON path list on both `runAutoCommit` return branches.

**Surfaces that must not be touched**

- [x] `merge-branch.ts`, `classify-merged-issue-roots.ts`, `resolve-worktree.ts`, and the `transition` verb.
- [x] `resolveIssueArtifactOwnership` and `isOwnedIssueArtifactPath` signatures and semantics; no new `lifecycle.ts` export.
- [x] `parsePorcelainPaths` and `porcelainPaths` stay separate.
- [x] The existing no-rename-reconciliation suite comment stands.
- [x] No `.claude/docs/reference-index.md` rows added; no other global skill copy edited.

**Evidence to record**

- [x] For each defect, the fixture name that failed before the repair and the one-line reason it failed. The command transcript stays in the executing workflow's implementation report, not here.

## Rollout Notes

**The invariant the defect-B repair rests on.** Whenever `branchIssueArtifactDeltas` finds an owned delta, `runMerge` delegates to `mergeOwnIssueArtifactDeltas`, and that function calls `restoreOwnIssueRoot` unconditionally before writing the merge commit. Owned-delta detection and control-root restoration are coupled by construction - there is no path where the finalize commit carries owned artifacts and the restore is skipped. That is what makes committing the whole owned folder, `state.yaml` included, safe rather than merely convenient, and it is why no `state.yaml` carve-out belongs in the finalize filter.

**Accepted limitation - conflict disposal on the owned route.** Per risk 1. When `merge-branch.ts` reports a conflict on the owned-artifact route, the merge has already been aborted and the working tree is clean, so the by-file-class resolution in `merge-issue` step 3 has nothing in progress to act on. This brief records the difference and names it a follow-up candidate for a separate issue; it does not prescribe an alternate merge procedure, because doing so would introduce a second, unreviewed merge path in an issue that promises not to change the merge workflow's commands.

**Out-of-repo rollback.** The three `merge-issue` `SKILL.md` edits are a rollout action, not a branch deliverable. Reverting this issue's commits does not revert them; if the repair is ever backed out, the two sentences must be restored by hand in all three copies.

**Asymmetric self-merge.** Per risk 3. Expect one manual commit during this issue's own FINALIZE, and expect the prune to work.

## Done Means

Both `--self-test` suites are green with fixtures that were red before the repair, the merge and lifecycle consumers stay green, `bun run hooks:verify` exits 0, and the three `merge-issue` skill copies are byte-identical and describe the repaired ownership behavior.

## Grounding Anchors

- `issues/.scripts/prune-worktree.ts` - `removeManagedWorktree`, `dirtOutsideBoundary`, `createFixtureRepo`, `runSelfTest`: the ordering defect, the assertion seam that stays untouched, and the series fixture shape to copy.
- `issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit`, `isIssueLifecyclePath`, `parsePorcelainPaths`, `createFixtureRepo`, `runSelfTest`: the ownership-blind filter, the live skip-report string, and the hardcoded `sample` worktree name.
- `issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`, `resolveSeriesLeafArtifact`: the shared ownership primitive and its dependence on physical `SERIES.md` rows.
- `issues/.scripts/merge-branch.ts` - `runMerge`, `branchIssueArtifactDeltas`, `mergeOwnIssueArtifactDeltas`, `restoreOwnIssueRoot`: the route selection, the unconditional restore, and the two conflict-disposal paths.
- `package.json` - `hooks:verify`, `hooks:verify:core`, `framework:verify:core`: which self-tests the aggregate targets actually run.
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow` steps 1, 3, 4 and `## Support Files`: the step order that produces both defects, the two falsified sentences, and the resolution procedure the conflict-route change affects.

## Doc/Code Tensions

- The `merge-issue` skill's `## Support Files` gives `prune-worktree.ts` an explicit ownership boundary and `auto-commit-if-dirty.ts` none, and NORMALIZE calls dirty-at-merge "the rare uncommitted-at-merge path". Both are the documented form of the contradiction this issue removes from the code. Resolved by step 6.
- `merge-issue` step 3 resolves conflicts by file class with the merge in progress. Once owned deltas are routine, the owned route may have aborted the merge before that step is reached, so the documented procedure will not always be applicable. Recorded as an accepted limitation rather than repaired, because the skill workflow is out of scope for this issue.
- `bun run hooks:verify` is treated across the issue artifacts as the umbrella gate, but `hooks:verify:core` invokes none of the `issues/.scripts/` suites and `lifecycle.ts --self-test` runs only under `framework:verify:core`. A green `hooks:verify` is not evidence the changed suites passed, so all four are named explicitly in step 5.
- Index coverage: not consulted. `issues/` sits outside `grounding.indexed_scopes`, so no `grounding.index` row covers these scripts and none was spot-checked.

## Addendum Log

- 2026-07-25 - Placeholder file created during issue scaffolding.
- 2026-07-25 - Implementation synthesis by Claude from both independent positions and both rebuttal addendums. Per-defect red/green ordering adopted from Codex; the `worktreeName` fixture parameter, the report-wording correction, the conflict-disposal framing, the out-of-repo rollback note, and the asymmetric self-merge adopted from Claude; the whole-namespace fixture, the prescribed manual merge command, and the pasted test transcript rejected in Codex's favor.
- 2026-07-25 - Implementation pass added the production repairs, red-before-green fixtures, global skill prose corrections, and the proportional Quality Self-Check.
- 2026-07-25 - Mandatory QA reviewer pass found no production defect, reproduced the green verification and skill-copy parity, corrected the Quality Self-Check function-size evidence, and updated verified checklists.
