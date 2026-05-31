# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the explicit post-research ChatGPT UI QA phase.

Execution outcome sought: ChatGPT double-checks the completed research bundle and emits `research-qa.md` before final copy phases can run.

Why this implementation matters now: The workflow needs a separate quality gate that checks numbers and research after first-pass research is done.

Constraints and exclusions: Do not gather first-pass research here. Do not draft final copy. Do not bypass browser-core.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the QA artifact and prompt contract.

## Implementation Scope

- Add or update the QA prompt/subroutine.
- Submit the QA prompt through ChatGPT UI via browser-core.
- Save `research-qa.md`.
- Block final copy phases unless QA status approves.

## Ordered Execution Structure

1. Verify `research-bundle.md` exists.
2. Build QA prompt from selected angle, research bundle, and QA checklist.
3. Submit QA prompt in ChatGPT UI through browser-core.
4. Wait for completion without stopping generation.
5. Ask ChatGPT to continue or resume if output is truncated.
6. Extract and save `research-qa.md`.
7. Parse or inspect status: `approved`, `revise`, or `blocked`.
8. If approved, hand off to final deliverables.
9. If revise, route back to research build and rerun QA after revision.
10. If blocked, route back to research build or angle checkpoint based on blocker.

## Regression Checklist

- [ ] QA runs after research bundle exists.
- [ ] QA checks numbers and sources.
- [ ] QA status is explicit.
- [ ] Final deliverable phases block without approval.
- [ ] Browser-core records the QA interaction.
- [ ] No final copy is generated in QA.

## Rollout Notes

This phase is sequential by design. It depends on research build and gates all final copy phases.

## Done Means

- `research-qa.md` exists.
- Status is actionable.
- Downstream final-copy phases require QA approval.

## Framework Anchors

### Skills

- Proposed `test-audit-pr-research`
- `browser-core` global skill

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

- 2026-05-27: Rewritten after explicit QA split.
