# How is the work split and ordered?

## Question
One issue with a prune-and-wire leaf first, then handoff-schema, browser and satellite consolidation leaves in parallel, docs rule folded into the prune leaf, all blocked by handoff-contract-slim?

### Carries
- Seed Not-before: handoff-contract-slim merged. Its worktree has 30 uncommitted test-file edits (A).

## Findings
- Consolidation leaves are independently checkable and share one destination (A).
- Prune leaf owns the selftest list, test-hooks-selftest-sandbox-wiring and checksums.json regeneration, so consolidation leaves rebase onto it (A).
- Both recommend full wait on handoff-contract-slim.

- B rebuttal: the leaf worktree also edits orphans test-satellite-token-output-contract.ts and test-handoff-schema-delta.ts (32 paths under tests/), so the prune leaf waits for the merge too, not only the handoff-schema leaf. A accepts.

## Resolution
Operator 2026-09-12: `5a`. One issue, four leaves: prune-and-wire first, then handoff-schema, browser and satellite consolidation in parallel behind it. Every leaf blocked by handoff-contract-slim merging. Docs rule lands in `.claude/hooks/AREA.md` inside the prune leaf. Foreclosed: one serial leaf.
