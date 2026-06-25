# Implementation Brief — extraction-source-slicing

Inherited from `planning/plan.md`. Do not execute until planning is synthesized and approved (`P-synth` → `I-draft`).

## Inherited Intent Snapshot

- **Requested change**: Make Mode A content extraction slice an N:1 `content_source` binding across its N consumers instead of duplicating the full source entry into each.
- **Execution outcome sought**: Each consumer renders only its matched slice, or the build HALTs with a named diagnostic; the N:1 pattern becomes visible to validation.
- **Why this implementation matters now**: A live homepage shipped four identical content blocks with no warning; the gap is invisible to every current gate.
- **Constraints and exclusions**: Framework extraction path only — no writer-marker, `composition-v1` schema, template wireframe, or consumer-app changes.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Pending — fills after planning synthesis and `I-ready`.

## Implementation Scope

Pending — derived from the approved planning decision.

## Non-Goals

Carried from planning: no writer-marker, schema, template, or consumer-app changes.

## Deliverables

Pending — derived from the approved planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending — derived from the approved planning decision.

## Ordered Execution Structure

Pending — derived from the approved planning decision.

## Review Addendum

Pending.

## Regression Checklist

Pending — must include "1:1 (N=1) extraction unchanged" and "existing HALTs still fire."

## Rollout Notes

Pending.

## Done Means

Pending.

## Addendum Log

- Implementation scaffold seeded during import; awaiting approved planning decision.
