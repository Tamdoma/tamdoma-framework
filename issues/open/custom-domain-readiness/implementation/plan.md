# Implementation Brief — Custom Domain Readiness

Seed: `issues/custom-domain-readiness.md`

## Inherited Intent Snapshot

- **Requested change:** Implement the layered custom-domain readiness evaluator decided in `planning/plan.md`.
- **Execution outcome sought:** Go-live records DNS/resolver/TLS/route facts as separate evidence and halts with a layer-specific code identifying the failing surface.
- **Why this implementation matters now:** Prevent the destructive-certificate-remediation misdiagnosis seen on `lp.reliableclinicalexperts.com`.
- **Constraints and exclusions:** No live resolver/DNS edits; no cert-pack deletion before DNS convergence; edge-pinned probes are diagnostic only; back-compat preserved; do not duplicate the sibling route-target seed.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning is approved (`P-synth` → `I-draft`), both implementation consultant positions and rebuttals exist, and the operator marks the issue execution-ready.

## Implementation Scope

Pending planning approval. Will translate the approved `planning/plan.md` decision into ordered execution steps across the readiness module, REST/transport helpers, evidence contracts + schema, halt codes, go-live wiring, tests, and SKILL.md.

## Non-Goals

Inherited from planning: route-target liveness contract, live DNS edits, build-trigger recovery, rollback mechanics, bring-up liveness changes.

## Deliverables

To be finalized from the approved planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be detailed during implementation planning.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending.

## Regression Checklist

Pending — will include the halt-code lockstep test, back-compat evidence validation, and the four required readiness scenarios.

## Rollout Notes

Pending.

## Done Means

Pending planning approval.

## Grounding Anchors

- Inherited from `planning/plan.md`.

## Doc/Code Tensions

None observed during the planning grounding pass; implementation grounding pass pending.

## Addendum Log

- 2026-06-16 — Implementation scaffold created during import. Awaiting planning approval before implementation positions. — Claude
