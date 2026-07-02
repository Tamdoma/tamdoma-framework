# Implementation Brief

## Inherited Intent Snapshot

Requested change: Recognize current live Lens target payload shapes (notably `css_selector` element targets) in the `pull` Markdown target summary, with regression fixtures for all supported shapes.

Execution outcome sought: `annotations.latest.md` renders a useful `- Target:` line for valid live annotations instead of `No target summary available`.

Why this implementation matters now: Production smoke testing showed the formatter's supported field set has drifted narrower than live payloads; the Markdown artifact contract is not being honored for valid data.

Constraints and exclusions: No Lens API changes, no JSON artifact schema migration, no catch-all target guessing, no credential-requiring formatter tests.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Pending planning synthesis approval; the `lens-api-docs` merge gate is satisfied (`main` at `e1785570`).

## Implementation Scope

To be synthesized from planning once approved.

## Non-Goals

Inherited from `planning/plan.md` Non-Goals.

## Deliverables

To be synthesized from planning once approved.

## Risks

To be written during implementation planning.

## Ordered Execution Structure

To be written during implementation planning.

## Review Addendum

None yet.

## Regression Checklist

To be written during implementation planning.

## Rollout Notes

To be written during implementation planning.

## Done Means

Inherited from `planning/plan.md` Done Means.

## Grounding Anchors

- `integrations/lens/shared.ts`
- `integrations/tests/lens.test.ts`

## Doc/Code Tensions

None observed during the implementation grounding pass; implementation planning has not started.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; awaiting planning approval.
