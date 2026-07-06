# Implementation Brief

Seed: `issues/open/page-generation-schema.md`
Issue root: `issues/open/page-generation-schema/`

## Inherited Intent Snapshot

- **Requested change:** Framework-level hardening against two generation defect classes: disclaimer text inside narrative paragraph/card arrays, and eyebrow/category prefixes duplicated into hero H1 values.
- **Execution outcome sought:** Contract text, generation checklist entries, and a blocking `dev-build-astro` gate with fixtures land in this repo per the synthesized planning decision.
- **Why this implementation matters now:** The defect class is live-proven across two independent client generation batches; per-template workarounds do not propagate.
- **Constraints and exclusions:** Framework repo only; no client-repo edits; `startsWith('(')`-style prefix sniffing disqualified as the primary predicate.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Pending planning synthesis approval (`P-synth` gate) and implementation consult round.

## Implementation Scope

To be populated from the approved planning synthesis.

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`.

## Deliverables

To be populated from the approved planning synthesis.

## Risks

To be populated during implementation consult.

## Ordered Execution Structure

To be populated during implementation consult.

## Review Addendum

Pending.

## Regression Checklist

- [ ] No existing fixture runner breaks.
- [ ] No existing section role's `required_fields` change.
- [ ] `bun run hooks:typecheck` passes.

## Rollout Notes

To be populated during implementation consult.

## Done Means

Inherited from `planning/plan.md` `## Done Means`, refined at implementation synthesis.

## Addendum Log

- 2026-07-06 — Scaffold created at issue import; awaiting planning approval.
