# Position

The issue should be planned as a merge-path tolerance fix, not as an upstream authoring rewrite. The framework already defines a managed issue worktree as the place for code and artifact edits, while lifecycle state authority belongs to the primary checkout; that makes `plan.md`, `codex.md`, and `claude.md` expected branch-carried artifacts, and makes `state.yaml` the control-root-only state surface (`.claude/docs/llm-context.md`, `issues/.scripts/lifecycle.ts`).

The current failure has two root causes:

1. NORMALIZE treats path-disjoint uncommitted foreign work as tolerable but treats path-disjoint committed `main` movement as fatal. That is the same safety question represented in two git states, so the stop predicate should be the same: only overlap with the merge run write set stops the run (`~/.claude/skills/merge-issue/SKILL.md`, `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md`).
2. `merge-branch.ts` names every branch delta under `issues/open/**` an unauthorized lifecycle delta, even though the lifecycle module only gives executable lifecycle authority to `state.yaml` and series state writes (`issues/.scripts/merge-branch.ts`, `issues/.scripts/lifecycle.ts`).

The safe planning direction is to keep the lifecycle invariant intact while narrowing the merge blocker to the actual unsafe cases. A branch's own `issues/open/<slug>/**` snapshot can be reconciled to the control-root version because FINALIZE removes that folder anyway; a branch delta under another issue's folder should still stop because it is neither the current issue's own inert snapshot nor part of the current issue's declared merge contract (`~/.claude/skills/merge-issue/SKILL.md`).

# Recommended Direction

Resolve the forks this way:

1. **Fork 1: place the disjoint-commit tolerance in NORMALIZE prose.** The `main` movement check is currently specified in the merge skill, next to the foreign-dirt rule, and no deterministic helper owns that orchestration step. Rewrite the `git rev-parse main` clause so committed movement is handled by computing changed paths between the recorded and current `main` refs, stopping only on run-write-set overlap, then rebasing the worktree branch onto the current `main` before MERGE proceeds (`~/.claude/skills/merge-issue/SKILL.md`).
2. **Fork 2: place issue-folder reconciliation in `merge-branch.ts`.** The actual hard stop lives in `runMerge()`, and the existing helper already owns branch existence, merge type detection, and merge execution. Keep deterministic git mechanics there rather than turning the skill prose into a path-reconcile executor (`issues/.scripts/merge-branch.ts`).
3. **Fork 2 operation: reconcile only the current issue's own root to pre-merge `HEAD`.** Split branch `issues/open/**` deltas into `issues/open/<slug>/**` and everything else. If any cross-issue path remains, throw with the paths and remedy. If only the current issue root changed, perform a non-fast-forward/no-commit merge path for that case, restore the current issue root from the pre-merge control-root `HEAD`, stage only that root, and complete the merge if no unrelated conflicts remain. This makes the control-root copy win and prevents a fast-forward from silently importing the worktree snapshot (`issues/.scripts/merge-branch.ts`).
4. **Fork 3: reframe, do not change `implement-issue` or `check-issue` authoring.** Their active-worktree behavior is consistent with the implementation-root model. The planning brief should carry a small documentation sharpening item instead: make the artifact-vs-lifecycle boundary explicit so `state.yaml`/series state are lifecycle authority and issue markdown files are worktree artifacts unless a specific transition command writes state (`~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md`, `.claude/docs/llm-context.md`).

The implementation brief should make the merge-helper self-test prove both sides of the narrowed rule: own issue artifacts are reconciled to control-root content and merge, while cross-issue `issues/open/<other>/**` deltas still throw. It should also require recipe fixtures and `KNOWN_COVERAGE` tokens for both new tolerances so the skill prose and fixtures stay locked together (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).

# Risks

- The reconciliation path must avoid a fast-forward when the branch carries own-issue deltas; otherwise `HEAD` can advance directly to the worktree snapshot before the script has a chance to restore the control-root version.
- Restoring the issue root must be path-scoped and based on the pre-merge `HEAD`, not the branch and not the worktree filesystem.
- Cross-issue `issues/open/**` deltas should remain a hard stop. Reconciling them away would hide a branch that touched another issue's artifacts.
- The NORMALIZE re-baseline loop needs a bounded convergence rule: reread `main` after the rebase, proceed when stable, and stop with context if `main` keeps moving or the rebase conflicts.
- The documentation wording in `.claude/docs/framework-overview.md` currently says worktree branches are blocked from carrying lifecycle deltas; implementation should sharpen that phrase without weakening the actual control-root state invariant.

# Simpler Alternative

The smallest acceptable plan is to implement only the two primary tolerances and the boundary wording: NORMALIZE re-baselines disjoint committed `main` movement, `merge-branch.ts` reconciles own-issue artifact deltas to pre-merge `HEAD`, and no upstream authoring changes are made. Anything broader, such as rerouting `plan.md` writes out of implementation/review worktrees, would fight the existing worktree model and create more lifecycle coupling than the bug requires.

# Checklist

- [ ] Update `~/.claude/skills/merge-issue/SKILL.md` NORMALIZE so committed `main` movement uses the same run-write-set overlap stop predicate as foreign dirt.
- [ ] Specify the disjoint committed-movement proceed action as rebasing the worktree branch onto the current `main`, then rereading `main` before MERGE.
- [ ] Keep the existing path-disjoint uncommitted dirt behavior unchanged: ignore and proceed without staging, stashing, committing, or reverting foreign work.
- [ ] Replace `branchLifecycleDeltas()` or its caller with classification that distinguishes own issue artifact deltas from cross-issue `issues/open/**` deltas.
- [ ] In `runMerge()`, hard-stop on cross-issue issue-folder deltas with exact paths and a control-root remedy.
- [ ] In `runMerge()`, reconcile own issue root deltas to pre-merge `HEAD` using path-scoped git operations before completing the merge.
- [ ] Ensure the own-issue reconcile path cannot fast-forward the branch snapshot into `HEAD`.
- [ ] Preserve branch existence checks, commit count reporting, conflict reporting, the `-X theirs` ban, and ordinary clean-branch behavior.
- [ ] Update `merge-branch.ts --self-test` so own issue `plan.md`/artifact deltas merge with control-root content winning.
- [ ] Keep or add a self-test where unsafe cross-issue `issues/open/<other>/**` deltas throw.
- [ ] Add merge transcript fixtures for disjoint committed `main` movement and own issue-folder reconciliation.
- [ ] Add matching `KNOWN_COVERAGE` tokens and regexes in `.claude/workflow/scripts/check-merge-recipe-coverage.ts`.
- [ ] Verify `bun issues/.scripts/merge-branch.ts --self-test`.
- [ ] Verify `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test`.
- [ ] Verify the merge fixtures through `check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue`.
- [ ] Sharpen `.claude/docs/llm-context.md` and, if needed, `.claude/docs/framework-overview.md` so "lifecycle deltas" means authoritative state surfaces, not every issue markdown artifact.
- [ ] Do not change `implement-issue` or `check-issue` authoring unless implementation evidence contradicts the current worktree artifact model.

## Rebuttal Addendum

Pending rebuttal - to be written after Claude's independent position exists, answering Claude's position only.

## Addendum Log

- 2026-06-04 - Codex independent planning position written from `planning/plan.md` and grounded merge/lifecycle surfaces without reading `planning/claude.md`.
