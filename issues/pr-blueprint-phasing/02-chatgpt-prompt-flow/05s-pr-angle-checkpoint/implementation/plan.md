# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the ideation and operator angle checkpoint.

Execution outcome sought: ChatGPT returns top ideas, the operator approves a subject, and the selected angle is recorded before research starts.

Why this implementation matters now: Without this gate, final research can chase a generic or unwanted angle.

Constraints and exclusions: Do not continue without approval. Do not stop ChatGPT while it is thinking.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the checkpoint artifact model.

## Implementation Scope

- Implement prompt or skill flow for idea generation.
- Implement extraction/writing of `angle-options.md`.
- Implement manual checkpoint handling and `selected-angle.md`.

## Ordered Execution Structure

1. Read prompt intake artifacts.
2. Submit filled prompt through browser-core.
3. Wait for ChatGPT completion.
4. Extract top ideas and scoring evidence.
5. Write `angle-options.md`.
6. Present top three options to operator.
7. On approval, write `selected-angle.md`.
8. On "more ideas", resume ideation without advancing.
9. Verify selected-angle artifact exists before research handoff.

## Regression Checklist

- [ ] No final drafting happens in this phase.
- [ ] Operator constraints are preserved verbatim where useful.
- [ ] Stop actions are not used during generation.
- [ ] Browser run evidence includes conversation URL.

## Rollout Notes

This phase should remain checkpointed in every blueprint run.

## Done Means

- Ideation and selected-angle artifacts are created according to contract.
- Handoff blocks without operator approval.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

