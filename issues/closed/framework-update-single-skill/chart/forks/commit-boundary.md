# Commit boundary

## Question
Q2 · Do all gates run before the single merge commit, or does the merge commit first and the gates run after, as today?

### Carries
- Lock: a halt leaves the checkout inspectable and recoverable with one documented command.
- Related: forks/runner-shape.md, forks/reconciliation-contract.md, forks/transition.md.

## Findings
- (B) fetchmerge commits at SKILL.md:57-59, then factory-update gates at SKILL.md:59-87. `run-version-check.ts:110-111,161-172` requires commit objects; `run-reconcile.ts:307-320,407-438` uses a pre/post SHA pair for deletion analysis and report identity. Git supports a paused merge and `write-tree` of a resolved index (git-merge, git-write-tree docs, read 2026-09-18).
- (B rebuttal) Recovery is not one abort: `run-reconcile.ts:593-606` moves logs and writes ignored runtime files under the spec tree, which git abort cannot restore. Either restore updater-owned runtime writes on failure or narrow the guarantee. Preflight halts leave no paused merge at all.
- (B Q4) Require a clean index and no mutable changes on paths the updater writes, including the protected roots; never auto-stash; recheck inputs before applying. `run-risk-scan.ts:284-308` sees `.claude/` only.
- (B Q6) A committed merge followed by a reconciliation failure retried today reads as an empty delta and reports no-op. States to distinguish: not started, paused merge, committed but report failed. Detect an existing paused merge before starting.
- (A) Accepts gate-before-commit as the elegant boundary; analyzers must accept tree endpoints and the two-tree diff must be pre..resolved-merge, not pre..upstream.

## Taken
2026-09-18 operator: `2a`. Every gate runs on the resolved candidate tree; one commit at the end; a halt leaves a paused merge, updater-owned runtime writes are restored on failure. Foreclosed: commit-then-gate.
