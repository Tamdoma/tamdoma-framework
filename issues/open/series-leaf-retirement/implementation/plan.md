# Implementation Brief

Issue root: `issues/open/series-leaf-retirement/`
Status: Awaiting planning approval. Do not execute until `planning/plan.md` is synthesized and approved.

## Inherited Intent Snapshot

- **Requested change:** Move series-leaf retirement eligibility into one deterministic authority and stop per-leaf merges from deleting leaf folders / `SERIES.md` rows mid-series.
- **Execution outcome sought:** A lifecycle predicate + guard decide retirement; the sweep classifier and the merge prose consult it; the whole container retires atomically at final-leaf merge; the worktree prune succeeds on the superseded-snapshot happy path.
- **Why this implementation matters now:** The defect reproduced on `strategy-7r-audit` (`509aba7d`/`1946684c`) and recurs for every series leaf.
- **Constraints and exclusions:** No change to standalone cleanup or ledger retain-terminal semantics; one authority, no third decision site; narrow prune fix.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis approved and issue marked `I-ready`.

## Implementation Scope

Inherited from `planning/plan.md` Scope. Filled during implementation planning.

## Non-Goals

Inherited from `planning/plan.md` Non-Goals.

## Deliverables

Inherited from `planning/plan.md` Deliverables (lifecycle predicate+guard, classifier routing, merge-prose alignment in both global mirrors, prune fix, reference-index update).

## Ordered Execution Structure

To be written during implementation planning from the approved decision brief.

## Review Addendum

Pending implementation review.

## Regression Checklist

- `bun issues/.scripts/lifecycle.ts --self-test`
- `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`
- `assertSeriesMatchesPhysical` / `auditLiveSeries` hold for a live series with retained terminal leaves.
- Standalone-issue merge cleanup unchanged.

## Rollout Notes

Out-of-repo prose edits (both global merge-issue mirrors) land outside the issue worktree/branch; track their handling explicitly.

## Done Means

Inherited from `planning/plan.md` Done Means.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/classify-merged-issue-roots.ts`
- `issues/.scripts/prune-worktree.ts`
- `.claude/docs/reference-index.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

None observed during the implementation grounding pass. (Implementation phase has not yet run its own grounding pass; planning tensions are recorded in `planning/plan.md`.)

## Addendum Log

- 2026-06-18 — Implementation scaffold seeded at issue creation. Awaiting planning approval before implementation positions are written.
