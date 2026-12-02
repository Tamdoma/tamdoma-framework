# Missing node_modules poisons tsc baselines

Date: 2026-09-30. Leaf: emdash-access-gate.

## Case

Plan-time `bun run skills:typecheck` in the leaf worktree reported exit 2 with 26 errors, all in
`dev-render-satellite/scripts/render-page.ts`. The plan recorded this as a red baseline (D12) and
weakened criterion 6 to "zero errors in leaf-touched files". Three worker worktrees then reported
exit 0 for the same command at equivalent trees.

## Evidence

- Lane worktree had no `node_modules/` at all (`bun install` was never run there). `tsc` resolved
  via the bunx cache and type resolution failed: the log's first error is
  `TS2307: Cannot find module 'markdown-it'`, which cascaded into 25 further errors including
  implicit-any (TS7006) findings in files that typecheck cleanly with dependencies installed.
- A reran the identical command inside worker worktree u4 (fresh `bun install`, same tsc 5.9.3):
  exit 0, zero errors. After `bun install` on the lane: exit 0, zero errors.
- The workers were right all three times; the plan-time baseline was the artifact. D12 was
  corrected during implement and the lane got `bun install` before final verification
  (`bun.lock` showed ordering-only churn and was reverted, not committed).

## Abstract learning

Run `bun install` in a worktree before trusting any compiled check there. A missing `node_modules/`
does not fail loudly for `bun run` script commands: `tsc` still executes (bunx cache) and reports
resolution-cascade errors attributed to innocent files, which read exactly like a red baseline.
When a baseline and a worker disagree on a check result, compare installed-dependency state before
comparing trees.

Applied 2026-12-01 by /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/src/next.ts:530-548: ensureWorktree runs the configured setup (bun install) before any seat and throws on failure
