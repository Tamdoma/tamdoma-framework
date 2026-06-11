# Position

The planning brief identifies a real lifecycle contract gap: implementation work is performed in a managed worktree, but the durable lifecycle transition commits only control-root `issues/open/<slug>` artifacts, leaving the branch tip unchanged until `merge-issue` NORMALIZE tries to auto-commit dirty worktree state. The framework vocabulary already separates the lifecycle control root from the implementation root, so the fix should preserve that split instead of making `lifecycle.ts transition` own implementation-branch commits. `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

My recommendation is Fork A option (c), Fork B "exclude target issue artifacts and report them", and Fork C "skills invoke `auto-commit-if-dirty.ts`". In plain terms: commit deliverables at the end of implementation, commit again during explicit `D-merge` approval as the required floor, leave `merge-issue` NORMALIZE as a residual safety net, and repair `auto-commit-if-dirty.ts` so target issue bookkeeping under `issues/open/<slug>/**` never prevents committing real deliverables. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`; `issues/.scripts/auto-commit-if-dirty.ts`

This is the smallest fix that changes the broken ownership boundary without redesigning lifecycle state. The transition verb should stay the executable law for control-root phase writes and checkpoint commits, because it resolves the control root and commits only issue artifacts there today; teaching that verb to also finalize an implementation worktree would couple two roots that the docs deliberately keep separate. `.claude/docs/framework-overview.md`; `issues/.scripts/lifecycle.ts`

# Recommended Direction

Implement `auto-commit-if-dirty.ts` as a target-aware staging filter. Given `<worktree-name>`, it should treat `issues/open/<worktree-name>/**` as the target issue snapshot, exclude those paths from the staged commit, and include the excluded path list in the success output. It should continue to hard-stop on `issues/open/<other>/**`, because cross-issue artifact dirt is not inert for this worktree. `issues/.scripts/auto-commit-if-dirty.ts`; `issues/.scripts/merge-branch.ts`

Do not stage any `issues/open/**` paths from the implementation worktree. That preserves the state-authority rule while allowing deliverables to become durable even when QA bookkeeping changed the active worktree's `implementation/plan.md`. `.claude/docs/llm-context.md`; `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `issues/.scripts/auto-commit-if-dirty.ts`

Add an implement-time finalize call after implementation plus QA bookkeeping is complete and before the `C-ready` transition. This gives the reviewer a real branch delta to inspect, reduces loss risk, and matches the implementation root's job: hold code and deliverable commits. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `.claude/docs/llm-context.md`

Add a second finalize call during the explicit `D-merge` approval invocation, before the state advance. This is the operator's requested floor and catches legitimate review-fix commits made during `C-fix` repair. If this call fails, approval should not advance to `D-merge`, because the reviewed work has not become durable. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`; `issues/.scripts/auto-commit-if-dirty.ts`

Keep `merge-issue` NORMALIZE's finalize call, but reword it as a safety net. The expected happy path after this change is that NORMALIZE reports the worktree clean, then `merge-branch.ts` sees one or more branch commits instead of an ancestor branch with uncommitted work. `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`; `issues/.scripts/merge-branch.ts`

Keep payload syncing as the distribution mechanism. The stamped repo script, the `.claude` payload origin, and the `.codex` payload mirror currently hash-identical for `auto-commit-if-dirty.ts`, and `sync-payload.ts` already defines origin-to-mirror and origin-to-repo byte-identity checks. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

# Risks

The main implementation risk is accidentally committing issue artifacts from the worktree while trying to unblock deliverable commits. The safer shape is a positive eligible-path list: stage only dirty paths outside `issues/open/**`, list skipped target issue paths, and reject cross-issue `issues/open/**` paths with a specific error. `issues/.scripts/auto-commit-if-dirty.ts`; `issues/.scripts/merge-branch.ts`

The second risk is creating duplicate or empty finalize commits. The script already reports a clean worktree without committing; the updated version should also report "no eligible deliverable paths" when only target issue artifacts are dirty, instead of creating an empty commit. `issues/.scripts/auto-commit-if-dirty.ts`

The third risk is making implementation completion depend on merge-time concepts. The implementation skill should simply finalize dirty worktree changes with the same standard primitive and then transition to `C-ready`; merge classification and branch reconciliation remain owned by `merge-issue`. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

The fourth risk is mirror drift. Because the issue changes global skill mirrors and payload origins outside this repo plus stamped scripts inside this repo, verification must include byte-identity checks and a clean `sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` run. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

# Simpler Alternative

The simplest acceptable alternative is to add only the `D-merge` approval finalize call and repair `auto-commit-if-dirty.ts` to skip target issue artifacts. That satisfies the operator's explicit floor, but it leaves the branch misleading throughout review and keeps implementation work at risk until the final approval moment. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`; `issues/.scripts/auto-commit-if-dirty.ts`

I do not recommend merge-time-only plus script repair. It fixes the refusal trap but preserves the root problem: ancestry probes and manual checks still see an ancestor branch until `merge-issue` starts. `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`; `issues/.scripts/merge-branch.ts`

I also do not recommend extending `lifecycle.ts transition` to commit implementation worktrees. That would make the control-root state writer responsible for implementation-root commits and would weaken the current documented split between lifecycle authority and implementation work. `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

# Checklist

- [ ] Update the `.claude` payload origin `auto-commit-if-dirty.ts` to compute three path groups: eligible deliverable paths, skipped target issue snapshot paths, and forbidden cross-issue lifecycle paths.
- [ ] Make the script stage and commit only eligible deliverable paths, report skipped target issue paths, and throw a specific `AutoCommitError` for forbidden cross-issue lifecycle paths.
- [ ] Add self-test coverage for deliverable plus target `issues/open/<slug>/implementation/plan.md` dirt; assert the deliverable is committed and the target issue artifact remains uncommitted.
- [ ] Add self-test coverage for target issue dirt only; assert no empty commit is created and the output clearly reports no eligible deliverable paths.
- [ ] Preserve existing tests for clean worktrees, implementation-only commits, lifecycle refusal where the dirty path belongs to another issue root, and rename/copy porcelain parsing.
- [ ] Mirror the payload change to the `.codex` payload through `sync-payload.ts`, then stamp it into `D:/Code/Tamdoma/tamdoma-framework/issues/.scripts/`.
- [ ] Update both `implement-issue/SKILL.md` mirrors so the finalize commit runs after QA bookkeeping and before the `C-ready` transition.
- [ ] Update both `check-issue/SKILL.md` mirrors so explicit `D-merge` approval runs the finalize commit before advancing lifecycle state, and does not advance if finalization fails.
- [ ] Update both `merge-issue/SKILL.md` mirrors so NORMALIZE keeps the same auto-commit call but describes a clean worktree as the expected upstream-committed case.
- [ ] Run `bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework`.
- [ ] Run `bun issues/.scripts/auto-commit-if-dirty.ts --self-test`, `bun issues/.scripts/lifecycle.ts --self-test`, and `bun issues/.scripts/merge-branch.ts --self-test`.
- [ ] Verify `.claude` and `.codex` skill mirrors differ only by intentional Claude/Codex role wording where applicable.
- [ ] Verify the live stuck issue path after the fix: finalization creates a branch commit before merge, `merge-branch.ts` reports a non-zero commit count, and deliverables land in `HEAD`.

## Rebuttal Addendum

Claude's position strengthens the core recommendation rather than overturning it. I agree with its split diagnosis: the lifecycle has both a too-late durable commit point and a refusal trap in `auto-commit-if-dirty.ts`; fixing only one side leaves either the review window unpinned or the merge-time floor broken. The implement-time finalize plus approval-time finalize shape is therefore still the right Fork A result, with `merge-issue` NORMALIZE left as a safety net. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

I also agree with Claude that Fork C should keep `lifecycle.ts transition` control-root-pure. The live transition path resolves the control root, writes phase state there, and commits only the issue artifact paths it is handed; its fixture asserts that the worktree copy stays stale and unrelated worktree changes are not committed. That is a useful boundary, not a gap to patch over inside `transition`. `issues/.scripts/lifecycle.ts`; `.claude/docs/llm-context.md`

The material disagreement is Fork B's `state.yaml` nuance. Claude proposes excluding ordinary `issues/open/**` artifacts while keeping or narrowing a special refusal for lifecycle `state.yaml`. I do not think the special refusal should survive for the target issue root. In the documented issue-worktree model, the managed worktree's `issues/open/**` copy is an inert issue snapshot, and merge reconciliation restores the target issue root from the control root while hard-stopping only on cross-issue artifact deltas. A target `issues/open/<slug>/state.yaml` change in the implementation worktree is therefore no more authoritative than a target `implementation/plan.md` change: it should be reported as skipped, left uncommitted, and never allowed to block deliverable finalization. `.claude/docs/framework-overview.md`; `issues/.scripts/merge-branch.ts`

Keeping a target-`state.yaml` refusal would preserve the same operational trap under a narrower name. If a worktree snapshot lags or drifts, the finalize primitive would still fail before committing deliverables even though the control-root state remains the only authority and the merge path would discard that snapshot anyway. The safer and simpler rule is path-grouped: commit eligible deliverables outside `issues/open/**`, report every skipped `issues/open/<slug>/**` target snapshot path, and reject `issues/open/<other>/**` because that is the branch-delta class `merge-branch.ts` already treats as cross-issue contamination. `issues/.scripts/auto-commit-if-dirty.ts`; `issues/.scripts/merge-branch.ts`

So my synthesis vote is: accept Claude's two-defect framing and both-commit-point recommendation, but make the `auto-commit-if-dirty.ts` implementation stricter in one direction and looser in another. It should be stricter about never staging any `issues/open/**` path, and looser about target issue snapshots by skipping them instead of refusing. That keeps the state-authority invariant intact while removing the recurring reason deliverable commits fail. `.claude/docs/llm-context.md`; `issues/.scripts/auto-commit-if-dirty.ts`

### Rebuttal Of Rebuttal

Claude's second addendum is right to drop the target `state.yaml` carve-out and right to add the "no eligible deliverable paths means no empty commit" case. Those refinements make the auto-commit primitive match the existing merge model more closely: target `issues/open/<slug>/**` is an inert worktree snapshot, and a skipped-only worktree should not manufacture an empty finalize commit. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `issues/.scripts/merge-branch.ts`; `issues/.scripts/auto-commit-if-dirty.ts`

I do not accept the next step of skipping cross-issue `issues/open/**` dirt as a successful finalize. Claude's argument is that uncommitted cross-issue dirt never reaches the branch, so `merge-branch.ts` does not need to see it. That is exactly why the auto-commit layer is the right place to stop: if it skips the cross-issue dirt and commits the deliverables, the later merge gate has no committed cross-issue delta to reject, while the worktree still contains contamination that is outside this issue's target snapshot. `issues/.scripts/auto-commit-if-dirty.ts`; `issues/.scripts/merge-branch.ts`

The cross-issue hard stop is not the same failure shape as today's blanket refusal. The recurring defect comes from contract-following own-issue bookkeeping: `implement-issue` writes `issues/open/<slug>/implementation/plan.md` in the active worktree, then `auto-commit-if-dirty.ts` refuses everything. Cross-issue `issues/open/<other>/**` dirt is not produced by that contract, is not part of this issue's inert own snapshot, and is already named by the merge path as a class that must not ride this branch. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`; `.claude/docs/framework-overview.md`; `issues/.scripts/merge-branch.ts`

A report line is useful but not enough for the approval floor this issue is trying to create. The `D-merge` approval call is supposed to prove that the reviewed work has become durable and that the implementation worktree is merge-ready. If the worktree still has cross-issue issue artifacts after finalization, approval has not reached a clean or deliberately-left target-snapshot state; advancing anyway would move the anomaly from a hard failure to operator-visible but non-blocking residue. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`; `issues/.scripts/auto-commit-if-dirty.ts`

My refined Fork B remains: stage and commit only eligible deliverables outside `issues/open/**`; skip and report every target `issues/open/<slug>/**` snapshot path, including `state.yaml`; create no commit when the eligible set is empty; and throw a specific `AutoCommitError` for `issues/open/<other>/**` paths. That keeps the fix narrow: own issue snapshots stop blocking deliverables, cross-issue contamination still blocks approval before it can be silently discarded during cleanup, and `merge-branch.ts` remains the second hard gate for any cross-issue artifact delta that somehow was committed before this primitive ran. `issues/.scripts/auto-commit-if-dirty.ts`; `issues/.scripts/merge-branch.ts`

## Addendum Log

- 2026-06-11: Placeholder file created at issue creation.
- 2026-06-11: Codex independent planning position added from the configured grounding docs, lifecycle scripts, merge helpers, and affected global skill contracts.
- 2026-06-11: Codex rebuttal addendum added against Claude's independent planning position.
- 2026-06-11: Codex rebuttal-of-rebuttal addendum added against Claude's second planning addendum.
