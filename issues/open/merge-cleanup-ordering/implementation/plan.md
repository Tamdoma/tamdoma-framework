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
- [x] Run `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` before the production edit; confirm the suite first fails at `ownDirtFixture` because the pre-repair filter commits only the deliverable and leaves the owned issue path excluded. Later fixtures were not independently reached in the fail-fast red run.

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

- [x] Confirm the three copies are still byte-identical before editing; `diff` `.claude` against `.codex` and against `.pi/agent`, both empty. Stop and reconcile if they have drifted.
- [x] In `## Merge Workflow` step 1 (NORMALIZE), remove the "rare uncommitted-at-merge path" framing so a dirty target worktree reads as an expected finalize input.
- [x] In `## Support Files`, give the `auto-commit-if-dirty.ts` bullet the ownership qualifier its `prune-worktree.ts` sibling already carries: own issue artifacts are committed alongside deliverables, foreign issue paths are skipped and reported.
- [x] Apply the identical replacement to all three copies by write, not by retyping.
- [x] Re-run both `diff` pairs; both empty.
- [x] Read back and confirm step count, step order, every `bun issues/.scripts/...` command string, and the pinned `feat(<slug>): finalize changes` template are unchanged.

## Review Addendum

### Quality Self-Check

Assessed changed-file inventory: `issues/.scripts/prune-worktree.ts` and `issues/.scripts/auto-commit-if-dirty.ts` as TypeScript, plus this implementation plan and the three global `merge-issue/SKILL.md` Agent Markdown rollout surfaces, measured from `git diff --stat`, `git diff --numstat`, manual changed-function counts, and byte comparison. The C-fix pass changes only one accuracy comment and review evidence in this plan; it introduces no new file, export, dependency, abstraction, or production branch.

- AQ-FUNCTION-SIZE-01 — low — Function size — direct brace-bounded physical-line count measured `auto-commit-if-dirty.ts` `runSelfTest` at 56 lines versus the 50-line threshold; `prune-worktree.ts` `runSelfTest` measured 46 lines and both `createFixtureRepo` functions measured 33 and 24 lines, below threshold. The exceeding function is an existing fixture function extended by the implementation contract, and extracting single-use fixture modes would add elements without changing production behavior, so no remedy is applied.
- AQ-COMPLEXITY-01 — pass — Complexity — manual McCabe count on changed production functions measured `removeManagedWorktree` at 4 (`1` base, two `if` branches, one conditional expression) and `runAutoCommit` at 6 (`1` base, three `if` branches, one short-circuit condition, one report conditional), below the threshold of 10; changed fixture helpers contain no threshold exceedance.
- AQ-NESTING-01 — pass — Nesting and signature width — manual lexical scan measured maximum changed-function nesting at 2 and no changed signature above 1 parameter except the existing three-parameter `runAutoCommit`, within thresholds of 4 and 3.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is configured in the project; the smallest optional analyzer is `eslint-plugin-sonarjs`, which was not installed solely for this advisory pass.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — Halstead Volume is not produced by the repository toolchain; the smallest optional analyzer is a TypeScript-capable Halstead/MI tool, which was not added solely for this pass.
- AQ-DRY-01 — pass — Duplication and churn — manual diff inspection found no new production clone or single-call-site abstraction; repeated fixture state and series text deliberately mirrors the existing real-repository fixture shape required by the plan, and no qualifying 100-token/10-line clone family was introduced as a separate implementation path.
- AQ-DEAD-CODE-01 — pass — Dead code and elegance — reference inspection found every changed import and parameter consumed, no unused export or representable state added, and the production repair reuses lifecycle ownership primitives rather than adding a parallel rule.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared; qualitative hot-loop inspection found no new unbounded loop, repeated I/O inside a production loop, or loop-invariant recomputation. Fixture suites use bounded repositories and completed through their explicit verification commands.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the global skill edits changed two sentences only, preserved one H1 and heading order, retained all commands and machine-sensitive templates, and remained byte-identical across all three copies.

### Review - Claude

- Last review date: 2026-07-25
- Checked by agent: Claude
- Checker LLM: claude-opus-5[1m] (Claude Code session model label)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms the C-fix pass repaired all three required items - the comment now names foreign issue-folder dirt, the red-before-green evidence is recorded with an honest fail-fast disclosure, and the contradictory preservation item is reworded - with the only code delta since the prior review being that one-word comment change; all four suites, the typecheck, and `hooks:verify` are green again.

#### Fix Checklist

- [x] Record the red-before-green evidence the `## Regression Checklist` "Evidence to record" item claims. The box is checked, but no fixture name or failure reason appears anywhere in `plan.md`, and the issue folder holds no implementation report to hold the transcript, so risk 4 ("red-before-green degrades into an unverified checkbox") is currently realized rather than mitigated.
  - [x] Name the prune fixture that failed before the reorder and its one-line reason.
  - [x] Name the auto-commit fixtures that failed before the filter change and their one-line reason.
- [x] Reconcile the checkbox state in `## Ordered Execution Structure` and `## Regression Checklist` with what the artifact can support.
  - [x] Step 6 leaves three items unchecked - the pre-edit byte-identity confirmation, the apply-by-write item, and the readback of step count, step order, command strings, and the `feat(<slug>): finalize changes` template - while the resulting state satisfies all three under independent verification. Check them, or state which one was not performed.
  - [x] "The existing no-rename-reconciliation suite comment stands" is checked under "Surfaces that must not be touched" while the peer subsection requires that comment corrected. Reword the checklist item to the constraint it actually protects (no rename reconciliation is added) so the repair does not leave the artifact self-contradictory.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — brace-bounded physical-line count measured `issues/.scripts/auto-commit-if-dirty.ts` `runSelfTest` at 56 lines (opening delimiter line 102 through closing line 157) versus the 50-line advisory threshold (ESLint `max-lines-per-function`); no other changed function exceeded. The smallest remedy is extracting the series-leaf and prefix-lookalike fixtures into a named helper, which the plan's minimal-diff posture does not ask for.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared for the `--self-test` suites; qualitative hot-loop inspection of both changed files found no unbounded loop, no I/O inside a production loop, and no hoistable loop invariant. The smallest optional remedy is a declared wall-time budget per suite.
- AQ-READABILITY-01 — not measured — Cognitive complexity — the SonarSource algorithm was not run; no compatible analyzer is configured in this project and `eslint-plugin-sonarjs` was not installed for this pass.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — Halstead Volume is not produced by this toolchain, so the Visual Studio rebased MI could not be computed; the smallest optional remedy is a TypeScript-capable Halstead/MI analyzer.
- AQ-COMPLEXITY-01 — pass — Complexity — manual decision-point count measured `removeManagedWorktree` at 4 (base 1, two `if` branches, one control-flow ternary) and `runAutoCommit` at 6 (base 1, three `if` branches, one control-flow ternary, one short-circuit `&&` in the inlined `isForeignIssueArtifact` predicate), both below the threshold of 10 (McCabe/NIST).
- AQ-NESTING-01 — pass — Nesting and signature width — maximum lexical nesting in changed functions measured 2 against a threshold of 4; the widest changed signature is the pre-existing three-parameter `runAutoCommit`, at the threshold of 3.
- AQ-DEAD-CODE-01 — pass — Dead code — reference search found both new `lifecycle.ts` imports and the new `worktreeName` parameter consumed at every site, and no new export, file, or dependency was added.
- AQ-DRY-01 — pass — Duplication — the series fixture block is repeated from `prune-worktree.ts` as the plan explicitly mandates, and no changed-surface clone family meets both the 100-token and 10-line reporting bars as a new production path.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the three `merge-issue/SKILL.md` copies verify byte-identical by `diff` across both pairs, retain one H1 and their heading order, and preserve every `bun issues/.scripts/...` command string and the pinned finalize-message template.

### Review - Codex

- Last review date: 2026-07-25
- Checked by agent: Codex
- Checker LLM: OpenAI Codex session (specific model label unavailable)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: The stale ownership comment and both reviewers' artifact-accuracy findings are repaired and independently verified. No required fix remains open.

#### Fix Checklist

- [x] Correct the stale no-rename-reconciliation comment in `issues/.scripts/auto-commit-if-dirty.ts` so it says foreign issue-folder dirt is skipped while preserving the statement that boundary-spanning renames are unsupported.
  - [x] Re-run `bun issues/.scripts/auto-commit-if-dirty.ts --self-test`.
  - [x] Re-run `bun run hooks:typecheck` and `git diff --check`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — brace-bounded physical-line measurement found `issues/.scripts/auto-commit-if-dirty.ts` `runSelfTest` at 56 lines versus the 50-line advisory threshold; the smallest remedy is to extract coherent fixture setup only if the operator chooses to broaden this bug fix.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget exists for the bounded temporary-repository self-tests, though qualitative inspection found no unbounded loop or repeated production I/O loop; the smallest optional remedy is a declared wall-time budget around each `--self-test` command.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs`, which was not installed solely for review.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — the repository toolchain does not produce Halstead Volume, so Visual Studio rebased MI could not be calculated; the smallest optional remedy is a TypeScript-capable Halstead/MI analyzer.
- AQ-COMPLEXITY-01 — pass — Complexity — manual McCabe count measured changed production functions `removeManagedWorktree` at 4 and `runAutoCommit` at 6, both below the advisory threshold of 10; no remedy is indicated.
- AQ-NESTING-01 — pass — Nesting and signature width — manual lexical inspection measured maximum nesting at 2 and at most 3 declared parameters, within thresholds of 4 and 3; no remedy is indicated.
- AQ-DRY-01 — pass — Duplication and dead code — diff inspection found no new production clone, export, dependency, or single-use abstraction; repeated fixture content follows the plan-mandated real series shape and no qualifying 100-token/10-line clone family was introduced as a parallel production path.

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
- [x] Boundary-spanning rename reconciliation remains unsupported; the suite comment accurately states that only foreign issue-folder dirt is skipped.
- [x] No `.claude/docs/reference-index.md` rows added; no other global skill copy edited.

**Evidence to record**

- [x] For each defect, the fixture name that failed before the repair and the one-line reason it failed. The command transcript stays in the executing workflow's implementation report, not here.
  - Prune red evidence: `deletedStateFixture` failed in `removeManagedWorktree` because pre-repair ownership resolution required the already-deleted `issues/open/sample/state.yaml`.
  - Auto-commit red evidence: `ownDirtFixture` was the fail-fast suite's first failure because the pre-repair filter committed only `src/feature.txt` and excluded the owned `issues/open/sample/implementation/plan.md`; subsequent new fixtures were not independently reached before the production edit.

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
- The preserved `auto-commit-if-dirty.ts` no-rename-reconciliation comment previously said ordinary issue-folder dirt is skipped, while the repaired code commits owned issue artifacts and skips only foreign issue artifacts. Resolved during the C-fix repair by changing only the ownership qualifier and preserving the unsupported-rename contract.

## Addendum Log

- 2026-07-25 - Placeholder file created during issue scaffolding.
- 2026-07-25 - Implementation synthesis by Claude from both independent positions and both rebuttal addendums. Per-defect red/green ordering adopted from Codex; the `worktreeName` fixture parameter, the report-wording correction, the conflict-disposal framing, the out-of-repo rollback note, and the asymmetric self-merge adopted from Claude; the whole-namespace fixture, the prescribed manual merge command, and the pasted test transcript rejected in Codex's favor.
- 2026-07-25 - Implementation pass added the production repairs, red-before-green fixtures, global skill prose corrections, and the proportional Quality Self-Check.
- 2026-07-25 - Mandatory QA reviewer pass found no production defect, reproduced the green verification and skill-copy parity, corrected the Quality Self-Check function-size evidence, and updated verified checklists.
- 2026-07-25 - Codex review using an OpenAI Codex session (specific model label unavailable) found one required stale-comment correction, recorded 7 advisory items with 2 measurement gaps, and routed the issue to C-fix.
- 2026-07-25 - Claude review using claude-opus-5[1m] found no production defect, re-ran all four suites plus typecheck and hooks:verify green, confirmed three-copy skill parity, raised 2 required artifact-accuracy items, and recorded 9 advisory items with 2 measurement gaps; phase already C-fix, held without a transition.
- 2026-07-25 - C-fix implementation repaired the stale ownership comment, recorded the observed fail-fast red evidence honestly, and reconciled the rollout and preservation checklists; no high- or medium-severity advisory item was present to promote or fix.
- 2026-07-25 - Claude re-check using claude-opus-5[1m] verified all three required items repaired, re-ran all four suites plus typecheck and hooks:verify green, reconfirmed three-copy skill parity, and recorded 9 advisory items with 2 measurement gaps; verdict merge-ready with phase already C-ready, held without a transition.
- 2026-07-25 - Codex re-check using an OpenAI Codex session (specific model label unavailable) verified all required repairs, held C-ready as merge-ready awaiting operator approval, and retained 7 advisory items with 2 measurement gaps.
