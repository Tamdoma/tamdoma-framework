# Implementation Plan

Status: Pending planning approval.

## Inherited Intent Snapshot

- **Requested change:** Promote the Ahrefs client to a general shared framework primitive with skill-owned executable leaves and an operator source gate.
- **Execution outcome sought:** To be inherited from the approved `planning/plan.md` synthesis.
- **Why this implementation matters now:** A live audit run shipped estimate-mode output despite a valid credential; the capability gap is placement and endpoints, not transport.
- **Constraints and exclusions:** Inherited from planning — no secret store, no `test-verify` gate or blueprint phase-list changes, no GSC, consumer-repo interim copy excluded.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning synthesis approved and issue advanced to `I-draft`.

## Implementation Scope

To be written from the approved planning decision.

## Non-Goals

Inherited from `planning/plan.md`.

## Deliverables

To be written from the approved planning decision.

## Risks

To be written during implementation planning.

## Ordered Execution Structure

To be written during implementation planning.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Backlink skill offline test lane passes unchanged.
- [ ] Secret-env index verifier passes.
- [ ] `bun run hooks:typecheck` clean.

## Rollout Notes

To be written during implementation planning.

## Done Means

Inherited from `planning/plan.md` once approved.

## Grounding Anchors

Pending implementation grounding pass.

## Doc/Code Tensions

Pending implementation grounding pass.

## Addendum Log

- 2026-07-07: Scaffold created at issue import; awaiting planning approval.
