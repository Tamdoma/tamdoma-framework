# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Share the hook layer's canonical repo-path resolution with skill and library scripts and migrate direct `node:path` resolution of handoff path fields.
- Execution outcome sought: Canonical `/.spec/...` handoff paths resolve under the repo root in every consumer on every platform through one implementation.
- Why this implementation matters now: A Windows host failure degraded a deterministic verification gate into manual checking.
- Constraints and exclusions: Handoff path convention unchanged; hook-side behavior unchanged; the surfacing render-verification phase is out of scope.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Pending planning synthesis approval.

## Implementation Scope

To be written from the approved planning synthesis.

## Non-Goals

To be written from the approved planning synthesis.

## Deliverables

To be written from the approved planning synthesis.

## Risks

To be written from the approved planning synthesis.

## Ordered Execution Structure

To be written from the approved planning synthesis.

## Review Addendum

Pending.

## Regression Checklist

To be written from the approved planning synthesis.

## Rollout Notes

To be written from the approved planning synthesis.

## Done Means

To be written from the approved planning synthesis.

## Addendum Log

- 2026-07-24: Scaffold created at issue import.
