# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the research-build prompt phase for the PR blueprint.

Execution outcome sought: ChatGPT researches the approved angle and saves `research-bundle.md` before any QA or final copy is written.

Why this implementation matters now: Research must be complete enough for an explicit downstream QA phase to check numbers, sources, and logic.

Constraints and exclusions: Do not write final deliverables. Do not run the QA prompt in this phase. Do not force a universal calculation method.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the research-bundle artifact contract.

## Implementation Scope

- Add or update research-build prompt template/subroutine.
- Write `research-bundle.md`.
- Record ChatGPT UI action evidence through browser-core.
- Block downstream QA if the bundle is missing.

## Ordered Execution Structure

1. Read approved selected-angle artifact.
2. Submit research-build prompt through ChatGPT UI.
3. Wait for completion without stopping generation.
4. Ask ChatGPT to continue or resume if output is truncated.
5. Extract and save `research-bundle.md`.
6. Verify source ledger, method, findings, calculations/proxies, and limitations sections exist.
7. Verify no final copy sections were produced.
8. Hand off to research QA.

## Regression Checklist

- [ ] Selected angle is preserved.
- [ ] Research bundle exists.
- [ ] Calculations/proxies are visible.
- [ ] No press release/article/pitch copy is emitted.
- [ ] Browser-core evidence records prompt and completion state.

## Rollout Notes

This phase may produce a blocked research bundle when data is unavailable. That is acceptable and should route to operator decision or angle revision rather than final copy.

## Done Means

- `research-bundle.md` exists and passes structural checks.
- Research QA can consume the bundle.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded after explicit QA split.

