# Position

The implementation should treat `planning/plan.md` as the binding decision and the current `implementation/plan.md` as scaffolding that still needs synthesis. The execution path should be a narrow reshaping of the existing finalize primitive, not a new commit subsystem: update `auto-commit-if-dirty.ts`, then make `implement-issue` and `check-issue` call that same primitive at the two approved commit points.

The root cause is executable, not rhetorical. `auto-commit-if-dirty.ts` already resolves the managed worktree from `issues/config.yaml`, parses NUL-delimited porcelain output, and commits dirty worktree paths, but it currently throws when any dirty path is under `issues/open/**`; that blocks contract-following worktrees whose QA pass updated the inert issue snapshot in the worktree. `issues/.scripts/auto-commit-if-dirty.ts`

The lifecycle transition script must stay untouched except for verification. It writes authoritative state at the control root and checkpoint-commits the issue folder there; its self-test asserts the worktree copy stays stale and unrelated staged files are not committed. `issues/.scripts/lifecycle.ts`

The merge script should also stay structurally unchanged. It already rejects committed cross-issue issue-artifact deltas and reconciles own issue artifacts back to the control-root version, so the auto-commit fix should avoid staging all `issues/open/**` paths rather than duplicating merge-time branch-delta policy. `issues/.scripts/merge-branch.ts`

# Recommended Direction

Implement in this order:

1. Change the payload origin for `auto-commit-if-dirty.ts` first, then sync outward. The source of truth is `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`; `sync-payload.ts` copies it to the `.codex` payload mirror and the repo-local `issues/.scripts/` target after running self-tests. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`
2. Replace the refuse-all branch with an explicit split: `eligiblePaths = dirtyPaths.filter((path) => !isIssueLifecyclePath(path))` and `skippedIssuePaths = dirtyPaths.filter(isIssueLifecyclePath)`. Commit only `eligiblePaths`.
3. Preserve the existing clean-worktree result when `dirtyPaths.length === 0`.
4. When `eligiblePaths.length === 0`, return a success report that says there are no eligible deliverable paths and lists skipped issue-folder paths. Do not create an empty commit.
5. When `eligiblePaths.length > 0`, stage only those paths with `git add -- ...eligiblePaths`, commit with the supplied message, and append a skipped-path report when `skippedIssuePaths.length > 0`.
6. Keep `AutoCommitError` for real auto-commit failures such as a missing worktree or an invalid worktree path. Do not add a broad catch or success-shaped failure handling.
7. Update the script self-tests at the payload origin around the existing fixture helpers:
   - clean worktree reports clean;
   - implementation-only dirt commits and leaves the worktree clean;
   - deliverable plus own `issues/open/<slug>/**` dirt commits only the deliverable and reports the skipped issue path;
   - deliverable plus cross-issue `issues/open/<other>/**` dirt commits only the deliverable and reports the skipped issue path;
   - only issue-folder dirt reports no eligible deliverable paths and creates no commit;
   - rename/copy issue-folder porcelain remains covered by the parser and is skipped, not committed.
8. Wire `implement-issue` after the mandatory QA pass and before the `I-ready -> C-ready` transition. That is the first point where implementation plus checklist bookkeeping are supposed to be complete, and the current skill already says implementation edits happen in the managed worktree. `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
9. Wire `check-issue` only in the explicit `D-merge` approval lane, before the lifecycle transition to `D-merge`. If the auto-commit command exits non-zero, the approval must stop before the state advance; if it succeeds, surface the full clean/committed/no-eligible/skipped-path report in the terminal response. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
10. Reword `merge-issue` NORMALIZE as a residual safety net. It should still call `auto-commit-if-dirty.ts`, but clean or no-eligible output should now be a normal upstream-committed outcome rather than suspicious. `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
11. Apply the same skill-prose edits to the `.codex` mirrors, preserving only role-name differences.

The implementation should not parse auto-commit stdout into a new machine contract unless synthesis explicitly requires it. The skills can surface the command's report verbatim, which avoids adding a second interface on top of the existing helper.

# Risks

- The largest risk is mirror drift. The change touches global skill payloads, global `.claude`/`.codex` skill prose, and the stamped repo script; `sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` should be the mechanism that proves payload byte identity instead of manual copying. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`
- A second risk is accidentally staging issue artifacts by keeping `dirtyPaths` in the `git add` call. The implementation must stage `eligiblePaths` only; this is the invariant that preserves control-root state authority. `.claude/docs/llm-context.md`
- A third risk is weakening review approval by allowing `D-merge` to advance after a real auto-commit failure. The approval lane should proceed through clean, committed, or no-eligible success reports, but stop on a non-zero auto-commit exit. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- The live stuck issue remains a good end-to-end proof, but it should be verification after the scripts and skills are changed, not the first development target. The implementation should establish self-test coverage before attempting `automate-pages-deploy`.

# Simpler Alternative

The smaller alternative is to change only `auto-commit-if-dirty.ts` plus `check-issue`'s `D-merge` approval lane. That would satisfy the operator's explicit "at latest by D-merge approval" floor with fewer prose edits.

I do not recommend that as the final plan because it leaves completed implementation work uncommitted during the whole `C-ready` review window. The planning decision chose both commit points so review sees a durable branch delta; the implementation should honor that unless implementation synthesis deliberately reopens the tradeoff.

# Checklist

- [ ] Synthesize `implementation/plan.md` from the finalized planning decision before execution; do not implement from the current placeholder sections.
- [ ] Edit `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` first.
- [ ] Preserve `parsePorcelainPaths` and `isIssueLifecyclePath`; add only the smallest helper or local split needed to make eligible-vs-skipped paths explicit.
- [ ] Stage and commit only non-`issues/open/**` paths.
- [ ] Report skipped issue-folder paths without throwing on them.
- [ ] Return success without committing when only issue-folder paths are dirty.
- [ ] Replace refusal self-tests with skip/report self-tests for own issue-folder dirt, cross-issue dirt, and only issue-folder dirt.
- [ ] Run the payload sync command into this repo and verify the `.codex` payload mirror plus repo stamped copy match the origin.
- [ ] Update `.claude` and `.codex` `implement-issue/SKILL.md` so finalize runs after QA and before `C-ready`.
- [ ] Update `.claude` and `.codex` `check-issue/SKILL.md` so explicit `D-merge` approval finalizes before state advance and stops on auto-commit failure.
- [ ] Update `.claude` and `.codex` `merge-issue/SKILL.md` so NORMALIZE keeps the safety-net call and treats clean/already-finalized output as expected.
- [ ] Run `auto-commit-if-dirty.ts --self-test` at the payload origin and stamped repo copy.
- [ ] Run `lifecycle.ts --self-test` and `merge-branch.ts --self-test` to prove the state-authority and merge reconciliation contracts stayed intact.
- [ ] Use `automate-pages-deploy` as the final live-path verification only after the deterministic tests pass.

## Rebuttal Addendum

Claude's implementation position improves the execution order and should be folded into synthesis. The strongest correction is the sync-regime split: `auto-commit-if-dirty.ts` is edited at the `.claude` payload origin and propagated through `sync-payload.ts`, while the three skill prose pairs are hand-mirrored because they are not payload files. That distinction prevents both stale stamped scripts and manual `.codex` payload drift. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

I also accept Claude's point that the payload sync run does not currently self-test `auto-commit-if-dirty.ts`; the implementation plan should require an explicit `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` after stamping, not infer coverage from `sync-payload.ts`. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

Claude is right to call out all approval-authority prose sites in `check-issue`. The implementation must update the `D-merge` approval contract everywhere it says approval only advances lifecycle state, while preserving the explicit ban on merge workflow actions. Otherwise the skill would authorize the new finalize step in one paragraph and deny it in another. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`

Two refinements should temper Claude's plan before synthesis:

1. Do not turn current line numbers into the implementation contract. They are useful locator notes for this pass, but the synthesized plan should name stable surfaces, sections, and behavior. The implementer should search the current files and edit the actual matching prose rather than chase stale line anchors.
2. Do not add a code comment solely to document boundary-spanning rename behavior unless the implementation introduces non-obvious logic that needs it. The repo instructions prefer clear code over extra commentary, and this issue does not need a new rename subsystem. The concrete requirement is simpler: the self-tests must prove ordinary issue-folder dirt is skipped and deliverable paths are committed; boundary-spanning renames remain outside the intended finalize input unless live evidence forces a narrower rule.

Claude's self-deliverable caveat is important and belongs in the implementation plan. Most deliverables for this issue live outside the repo under global skill and payload directories, while the worktree branch will only capture the stamped repo script. Review must therefore inspect the global files directly instead of judging completeness from the repo worktree diff alone. `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

Net: adopt Claude's propagation and verification refinements, keep Codex's earlier constraint that the auto-commit command remains a simple human-readable report rather than a new machine API, and synthesize the plan around stable behavior instead of line-numbered edits.

## Addendum Log

- 2026-06-11: Placeholder file created at issue creation.
- 2026-06-12: Codex independent implementation position added from the synthesized planning decision and live lifecycle surfaces.
- 2026-06-12: Codex rebuttal added, accepting Claude's sync-regime and verification refinements while tightening the synthesis target around stable behavior rather than line-numbered edits.
