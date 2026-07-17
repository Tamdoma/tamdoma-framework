# Implementation Plan

## Inherited Intent Snapshot

Requested change: Make framework verification non-destructive to root-owned runtime state.

Execution outcome sought: Documented verification entry points leave `/.spec/orchestrator/state.md` byte-identical, enforced by an automated check.

Why this implementation matters now: The documented verification pass currently deletes the root activation sentinel silently under a green result.

Constraints and exclusions: Do not remove affected tests; do not gitignore the sentinel; no best-effort/swallow-all restore; consumer-local recovery out of scope.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Pending planning synthesis approval.

## Implementation Scope

To be derived from the approved planning synthesis.

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`.

## Deliverables

Pending planning synthesis.

## Risks

Pending planning synthesis.

## Ordered Execution Structure

Pending planning synthesis.

## Review Addendum

None yet.

## Regression Checklist

Pending planning synthesis.

## Rollout Notes

Pending planning synthesis.

## Done Means

Inherited from `planning/plan.md` `## Done Means`.

## Addendum Log

- 2026-07-17: Scaffold created at import; awaits planning synthesis approval.
