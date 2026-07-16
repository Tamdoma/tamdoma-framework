# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Fix series-leaf handling in the stamped merge helper (own-vs-foreign artifact classification) and sweep classifier (deliverable proof), per the planning decision.
- Execution outcome sought: Series-leaf merges reconcile own artifacts automatically; terminal series containers classify retirable; self-tests lock the series layout in.
- Why this implementation matters now: Every series-using install currently requires manual operator overrides to merge and can never retire a series container.
- Constraints and exclusions: Documented conflict-resolution semantics unchanged; no retroactive plan-format requirement; worktree-directory cleanup out of scope.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

To be written from the approved planning synthesis.

## Non-Goals

To be written from the approved planning synthesis.

## Deliverables

To be written from the approved planning synthesis.

## Risks

To be written.

## Ordered Execution Structure

To be written.

## Review Addendum

Pending.

## Regression Checklist

To be written.

## Rollout Notes

To be written.

## Done Means

To be written from the approved planning synthesis.

## Grounding Anchors

- To be captured during the implementation grounding pass.

## Doc/Code Tensions

- To be captured during the implementation grounding pass.

## Addendum Log

- 2026-07-15: Scaffold created at import.
