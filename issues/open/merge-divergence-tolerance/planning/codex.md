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

Claude's independent position largely confirms the Codex direction: keep the fix in NORMALIZE plus `merge-branch.ts`, drop the upstream authoring rewrite, and treat worktree-carried issue markdown as expected artifact state rather than control-root lifecycle authority (`.claude/docs/llm-context.md`, `issues/.scripts/lifecycle.ts`). I would carry that agreement forward into synthesis.

I would tighten three places before the shared plan is finalized.

First, the cross-issue `issues/open/<other>/**` case should be a hard stop, not a "reconcile-to-control-root-and-log" option. Claude leaves that option open, but it weakens the diagnostic line the planning brief needs: own issue artifacts are a benign self-snapshot, while another issue's folder is outside the current merge contract. Dropping another issue's artifact changes would make the merge succeed while hiding contamination. The smallest safe rule is binary: reconcile `issues/open/<slug>/**`; throw on every other `issues/open/**` branch delta with exact paths and a control-root remedy (`issues/.scripts/merge-branch.ts`).

Second, the documentation clarification should stay in scope, even if it is one sentence. Claude marks it as optional under the simpler path, but the live divergence is not only code behavior; `framework-overview.md` says worktree branches are blocked from carrying lifecycle deltas while `llm-context.md` defines implementation roots as places for artifact edits. The implementation does not need a broad docs pass, but synthesis should require a minimal wording repair so "lifecycle delta" cannot keep meaning both authoritative state and ordinary issue markdown (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

Third, verification should stay tied to the issue's acceptance surface. Claude's extra `hooks:typecheck` item may be harmless later, but the planning contract already names the merge helper self-test, the recipe-coverage self-test, and the fixture-dir coverage run. Unless implementation discovers a local verifier that owns these scripts, synthesis should not expand verification beyond those concrete gates just to look more complete (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `issues/.scripts/merge-branch.ts`).

With those adjustments, Claude's recommendation is compatible with Codex's position. The shared plan should resolve Fork 3 to "reframe," implement only the two merge tolerances plus coverage gates, and explicitly keep cross-issue issue-folder deltas as unsafe.

### Rebuttal Of Rebuttal

Claude's rebuttal addendum usefully narrows the remaining debate. I accept the two concessions and would carry both into synthesis: own-folder reconciliation must suppress fast-forward only in the own-folder-delta path, and the documentation repair must touch both `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` because the latter currently says worktree branches are blocked from carrying lifecycle deltas (`issues/.scripts/merge-branch.ts`, `.claude/docs/framework-overview.md`).

I also accept Claude's explicit existing-token regression guard, with one boundary: it belongs inside the recipe-coverage verification already named by the planning brief, not as a new verification family. The implementation plan should say the NORMALIZE prose rewrite must keep existing `normalize:foreign-tolerated` and `normalize:overlap-stop` coverage matching while adding the new tokens for disjoint committed movement and own-folder artifact reconciliation (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).

Claude's three-way `merge-branch.ts --self-test` framing is the right final shape: preserve the clean fast-forward assertion, prove own issue-folder deltas reconcile to pre-merge control-root content, and prove cross-issue `issues/open/<other>/**` deltas still throw. That last assertion keeps the line I pushed in the first rebuttal: cross-issue issue-folder deltas are contamination, not benign snapshot drift, so synthesis should not preserve the earlier "reconcile-to-control-root-and-log" option (`issues/.scripts/merge-branch.ts`).

Net: there is no remaining substantive fork. Synthesis should adopt Claude's scoped fast-forward and explicit regression-test refinements while keeping the Codex boundary that cross-issue issue-folder deltas are a hard stop and verification stays limited to the issue's merge-helper and recipe-coverage gates.

## Addendum Log

- 2026-06-04 - Codex independent planning position written from `planning/plan.md` and grounded merge/lifecycle surfaces without reading `planning/claude.md`.
- 2026-06-04 - Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-06-04 - Codex rebuttal-of-rebuttal addendum written against Claude's rebuttal addendum by explicit operator request.
