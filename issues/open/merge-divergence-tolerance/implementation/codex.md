# Position

The implementation should execute the synthesized planning decision directly, but the implementation brief itself is still a scaffold and needs to be rewritten during implementation synthesis before any code execution is approved. The planning brief is sufficiently specific to support an independent implementation position: the real work is a narrow merge-path tolerance fix, not an upstream authoring rewrite (`issues/open/merge-divergence-tolerance/planning/plan.md`).

The safest implementation shape is four scoped edits plus verification: rewrite the NORMALIZE prose in the merge skill, narrow `issues/.scripts/merge-branch.ts` from "block every `issues/open/**` delta" to "reconcile own issue root and hard-stop cross-issue roots," add recipe coverage for the new behaviors, and repair the two docs that currently blur lifecycle state with worktree-editable artifacts (`~/.claude/skills/merge-issue/SKILL.md`, `issues/.scripts/merge-branch.ts`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

One implementation detail should be made explicit in synthesis: `package.json` verifies recipe coverage against both `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`, and both local copies currently contain the same old NORMALIZE abort clause. Either both copies must be updated in the implementation, or the verification command named by the repo will fail even if the Claude copy is correct (`package.json`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`).

# Recommended Direction

1. First, rewrite `implementation/plan.md` during synthesis from the resolved planning brief. Remove the stale "Pending planning approval" wording and the conditional Fork 3 language, then turn the planning checklist into an execution contract. This is an artifact update only; do not execute implementation until the phase reaches `I-ready` (`issues/open/merge-divergence-tolerance/implementation/plan.md`, `issues/open/merge-divergence-tolerance/planning/plan.md`).

2. Update the NORMALIZE clause in both local global merge-skill copies that the repository verifies. Replace "record `git rev-parse main` at entry and abort if it changed by merge start" with a bounded re-baseline rule: when `main` moved, diff the recorded rev against current `main`; stop only when changed paths overlap the full run write set; otherwise rebase the worktree branch onto current `main`, re-read `main`, and proceed after convergence. Preserve the existing disjoint-dirt behavior and the ban on broad `main` checkout writes (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`).

3. Update `issues/.scripts/merge-branch.ts` at the existing throw site. Replace `branchLifecycleDeltas()` with a narrower helper that partitions branch deltas under `issues/open/` into `issues/open/<slug>/**` and every other issue root. Cross-issue deltas should still throw with exact paths and the control-root remedy. Own-root deltas should suppress fast-forward only for that merge, run the merge in a no-commit state, restore the whole own issue root from the pre-merge control-root `HEAD`, and commit the merge. Clean no-delta branches must keep the existing fast-forward behavior (`issues/.scripts/merge-branch.ts`).

4. Keep the reconcile target broad enough to cover the whole own issue root, not only `plan.md`. The live lifecycle module proves authoritative phase writes go to the control root and leave worktree state stale, while implementation-root issue artifacts can legitimately differ. Restoring the whole own root from pre-merge `HEAD` is therefore simpler and safer than path-by-path special casing (`issues/.scripts/lifecycle.ts`, `.claude/docs/llm-context.md`).

5. Add coverage in the existing recipe mechanism instead of creating a parallel verifier. Add transcript fixtures for disjoint committed `main` movement and own-root artifact reconcile, add `KNOWN_COVERAGE` tokens for those behaviors, and keep the existing `normalize:foreign-tolerated` and `normalize:overlap-stop` matches green after the NORMALIZE rewrite (`.claude/workflow/fixtures/tamdoma-merge-issue/`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`).

6. Repair `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` together. The repaired wording should say that lifecycle state is control-root authoritative, worktree issue artifacts can be carried by implementation branches, merge reconciles the current issue's own artifacts to the control-root side, and cross-issue issue-root deltas remain a hard stop (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

# Risks

- **Fast-forward leakage.** If the own-root delta path uses a plain `git merge <branch> --no-edit`, a descendant branch can fast-forward and land the worktree issue snapshot before reconcile runs. The implementation must use scoped `--no-ff --no-commit` only when own-root deltas exist; global `--no-ff` would regress the clean fast-forward self-test (`issues/.scripts/merge-branch.ts`).
- **Dual skill-copy drift.** The planning brief names the Claude merge skill, but the repo verification command checks both Claude and Codex skill copies. Updating only one copy leaves `bun run docs:check-merge-recipe-coverage` red (`package.json`).
- **Over-broad lifecycle language returning later.** Leaving names like `branchLifecycleDeltas()` unchanged would invite future broadening back to "all issue artifacts are lifecycle state." Rename the helper to reflect branch issue-root deltas, and let the docs carry the artifact/state distinction (`issues/.scripts/merge-branch.ts`, `.claude/docs/llm-context.md`).
- **Unbounded re-baseline.** NORMALIZE is prompt-native prose, so bounded attempts and an explicit stop-with-report path must be named in the skill text. Otherwise a moving `main` could turn into an open loop (`~/.claude/skills/merge-issue/SKILL.md`).
- **Typecheck scope confusion.** `bun run hooks:typecheck` covers `.claude/workflow/**`, so it owns the recipe-coverage script edit, but it does not cover `issues/.scripts/merge-branch.ts`; the merge helper must be verified by its own self-test (`package.json`, `tsconfig.hooks.json`).

# Simpler Alternative

The tempting simpler alternative is to change only `merge-branch.ts` and leave NORMALIZE alone. That would remove the manual `plan.md` reset problem, but it would not fix the first observed failure mode: path-disjoint committed `main` movement would still abort before MERGE. It is not sufficient for this issue.

Another smaller-looking alternative is to update only `~/.claude/skills/merge-issue/SKILL.md`. That matches the planning deliverable wording, but the repository's own recipe-coverage script also checks `~/.codex/skills/merge-issue/SKILL.md`; implementation should sync both verified local copies instead of accepting a known red gate (`package.json`).

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it no longer says planning is pending and no longer carries the Fork 3 conditional authoring path.
- [ ] Update NORMALIZE in `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` with bounded disjoint-commit re-baseline, overlap stop, preserved disjoint-dirt tolerance, and path-scoped `main` writes.
- [ ] Replace `branchLifecycleDeltas()` in `issues/.scripts/merge-branch.ts` with a narrower issue-root delta partition helper.
- [ ] In `runMerge()`, hard-stop cross-issue `issues/open/<other>/**` deltas with exact paths and remedy text.
- [ ] In `runMerge()`, for own `issues/open/<slug>/**` deltas, suppress fast-forward only on that path, merge with no commit, restore the own issue root from pre-merge `HEAD`, and commit the merge.
- [ ] Preserve clean no-delta fast-forward behavior, branch existence checks, commit counting, conflict detection, and the `-X theirs` ban surface.
- [ ] Extend `merge-branch.ts --self-test` with three assertions: clean branch fast-forwards, own-root artifact delta reconciles to control-root content, and cross-issue delta throws.
- [ ] Add merge transcript fixture coverage for disjoint committed `main` movement and own-root artifact reconcile.
- [ ] Add `KNOWN_COVERAGE` tokens and regexes for the new behaviors while preserving the existing `normalize:foreign-tolerated` and `normalize:overlap-stop` token matches.
- [ ] Repair `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` so lifecycle state and issue artifacts are named separately.
- [ ] Verify `bun issues/.scripts/merge-branch.ts --self-test`.
- [ ] Verify `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test`.
- [ ] Verify `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue --skill ~/.claude/skills/merge-issue/SKILL.md`.
- [ ] Verify `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue --skill ~/.codex/skills/merge-issue/SKILL.md`.
- [ ] Verify `bun run hooks:typecheck` for the `.claude/workflow/scripts/check-merge-recipe-coverage.ts` edit.

## Rebuttal Addendum

Claude's independent implementation position improves the execution contract in two places I would adopt outright.

First, Claude is right that the acceptance gate scans merge-skill prose, not `merge-branch.ts`, so Workstream B needs a MERGE-step sentence in the verified `SKILL.md` text, not only code and fixtures. The live coverage script reads `skillContent` and tests every `KNOWN_COVERAGE` regex against that prose, and `package.json` runs that check against both local merge-skill copies (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `package.json`). Implementation synthesis should therefore require the MERGE paragraph in both `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` to describe own-root reconcile plus cross-issue hard-stop. Otherwise the new fixture token has no honest text target, even if `merge-branch.ts` behaves correctly.

Second, Claude is right that a naive `git checkout <pre-merge-head> -- issues/open/<slug>/` restore is not enough. It can restore files that existed on the control-root side, but it does not by itself remove branch-added own-root files. Since the planning decision says the worktree snapshot never wins and the whole own issue root reconciles to pre-merge control-root content, implementation should clear the own-root path from the index and working tree before restoring the control-root tree, then commit the merge. This should be named in the synthesized checklist and proven by the new self-test with both a modified own-root file and a branch-added own-root file (`issues/.scripts/merge-branch.ts`, `issues/open/merge-divergence-tolerance/planning/plan.md`).

The one point I would tighten rather than simply accept is the series-leaf scope. Claude correctly identifies that `runMerge()` currently receives only a flat `worktreeName`, while lifecycle state supports nested series leaf artifact paths and the merge skill already has series-leaf FINALIZE language (`issues/.scripts/merge-branch.ts`, `issues/.scripts/lifecycle.ts`, `~/.claude/skills/merge-issue/SKILL.md`). I do not think implementation synthesis should silently document "standalone only" unless the user intentionally accepts that regression. The lower-risk synthesis move is to add an explicit decision item: either pass the resolved issue artifact root path into `merge-branch.ts` and classify own-root deltas by that path, or deliberately bound this issue to standalone roots and state that series leaves remain hard-stopped until a follow-up. Given the framework already exposes `resolveSeriesLeafArtifact()` internally and series FINALIZE exists, I prefer resolving by artifact root path if that can be done with a small CLI addition; if that proves larger than the issue's scope, the implementation plan must at least make the standalone limitation explicit.

I also agree with Claude that the self-test should preserve the current clean fast-forward assertion, keep the cross-issue throw, and add an own-root reconcile case that proves `HEAD` did not fast-forward to the branch tip. Codex's earlier checklist should be amended to include Claude's branch-added-file assertion and the MERGE-prose regex target. With those changes, the two positions converge on the same implementation shape: synthesize the plan before execution, update both verified merge-skill copies, implement the scoped reconcile in `merge-branch.ts`, add fixtures/tokens through the existing coverage script, repair the two docs, and keep verification tied to each owning surface.

## Addendum Log

- 2026-06-04 - Rebuttal addendum written against Claude's independent implementation position, accepting the MERGE-prose coverage target and branch-added own-root cleanup, and flagging series-leaf own-root resolution for implementation synthesis.
- 2026-06-04 - Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live implementation surfaces, without reading `implementation/claude.md`.
