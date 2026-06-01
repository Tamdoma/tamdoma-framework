# Implementation Brief — merge-residue-sweep

> Pending planning approval. This brief is seeded scaffolding; it is finalized only after `planning/plan.md` is synthesized and the operator approves implementation planning.

## Inherited Intent Snapshot

- **Requested change:** Make the merge-time residue sweep complete (retire a finished series' container) and sound (classifier never false-negatives a genuinely-merged root).
- **Execution outcome sought:** A finished multi-leaf series leaves zero `issues/<series>/` residue; the classifier returns `merged` for branch-gone/ancestor roots with no live worktree ahead even when declared deliverables were relocated/renamed/removed.
- **Why this implementation matters now:** A live `merge-issue` run left an orphaned series container and false-negatived three relocate/retire leaves, violating the classifier's "delete only — and all — provably merged residue" contract.
- **Constraints and exclusions:** No new lifecycle state; no `State` column in `SERIES.md`; no false positive (preserve `pending` for a live worktree ahead); both-trees edits in place with agent-name divergence preserved; framework-owned only.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning is approved and the implementation plan is synthesized to `I-ready`.

## Implementation Scope

Inherited from `planning/plan.md`. To be finalized after planning synthesis.

## Non-Goals

Inherited from `planning/plan.md`.

## Deliverables

Inherited from `planning/plan.md` Deliverables.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be written during implementation planning.

## Ordered Execution Structure

To be written during implementation planning. Workstream A (classifier) lands with or before Workstream B (skill retirement step).

## Review Addendum

Pending.

## Regression Checklist

To be written during implementation planning.

## Rollout Notes

To be written during implementation planning.

## Done Means

To be written during implementation planning.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` (+ `~/.codex/skills/merge-issue/SKILL.md`) — FINALIZE/SWEEP residue-cleanup surface.

### Documentation

- `.claude/docs/reference-index.md` — classifier row and lifecycle-authority split.
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — residue classifier.
- `issues/.scripts/lifecycle.ts` — series-state discovery primitives.

## Doc/Code Tensions

None observed during the planning grounding pass.

## Addendum Log

- Implementation scaffold created during seed import of `issues/merge-residue-sweep.md`.
