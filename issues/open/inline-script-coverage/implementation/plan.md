# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Route inline `<script>` text through the existing JS class rewriter and add `querySelector`/`querySelectorAll` class-selector string coverage, per the approved planning decision.
- Execution outcome sought: Anonymized dists whose inline scripts behave identically to the pre-anonymization build, with unresolvable constructs halting loudly.
- Why this implementation matters now: A production satellite build shipped with invisible content because of this gap.
- Constraints and exclusions: Inherited from `planning/plan.md` — no map-format, hashing-scheme, or emission changes; parser-backed rewrites only; halt-over-guess preserved.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

Pending implementation planning after planning-phase approval.

## Non-Goals

Inherited from `planning/plan.md`.

## Deliverables

Pending implementation planning.

## Risks

Pending implementation planning.

## Ordered Execution Structure

Pending implementation planning.

## Review Addendum

Pending.

## Regression Checklist

Pending implementation planning.

## Rollout Notes

Pending implementation planning.

## Done Means

Inherited from `planning/plan.md` pending refinement.

## Grounding Anchors

Pending implementation grounding pass.

## Doc/Code Tensions

Pending implementation grounding pass.

## Addendum Log

- 2026-07-23: Scaffold created at issue import; awaiting planning approval.
