# Implementation Plan: Render Image Coverage

## Inherited Intent Snapshot

**Requested change:** Pending — inherits from synthesized `planning/plan.md` once the planning phase completes both consultant independent positions, both owned rebuttal addendums, and the synthesis judgment.

**Execution outcome sought:** Pending. Will mirror the planning decision: a new `verify/image-coverage` subroutine in `test-verify` (or, per Decision 1, an extended `verify/render-coverage`) backed by a shared `image-slot-coverage` library, wired into every website-producing blueprint's post-page-assembly verifier phase, with reference-index and phase-lifecycle documentation aligned.

**Why this implementation matters now:** A consumer-project run shipped pages with every page rendering at least three empty image slots. The framework's advertised post-assembly verifier passed all 10 pre-launch verification passes. The implementation closes that contract gap once at the framework level, preventing the same regression across every consumer project.

**Constraints and exclusions:**
- No image optimization, dimension, format, or perceptual-similarity checks.
- No new top-level skill scaffold.
- No coupling to satellite-network-only artifacts.
- No mutation of `dev-build-astro/subroutines/phases/media-asset-integration.md` provisioning behavior or `design-bootstrap-image-slots/SKILL.md` validation contract.
- Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Pending — fires once planning synthesis is approved and the issue root advances from `P-synth` to `I-draft`.

## Implementation Scope

Pending — derived from planning synthesis. Expected shape mirrors the planning scope: shared library at `.claude/skills/_shared/libraries/image-slot-coverage/`, a new `test-verify` subroutine, blueprint manifest edits across five blueprints plus the global template, and reference-index plus phase-lifecycle documentation updates.

## Non-Goals

Pending. Carry forward from planning `## Non-Goals` once synthesized.

## Deliverables

Pending. Carry forward from planning `## Deliverables` once synthesized.

## Risks

Pending. Carry forward from planning `## Risks` and from synthesized planning judgment.

## Ordered Execution Structure

Pending. Will be authored once planning synthesis lands.

## Review Addendum

Pending.

## Regression Checklist

Pending. Will list:

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Existing `development-render-verify` fixtures (where present in each blueprint) regress-pass.
- [ ] New `image-slot-coverage` fixture corpus pass-passes and fail-fails.
- [ ] Reference-index pre-merge audit confirms no drift across the three touched rows.

## Rollout Notes

Pending. Expected: no migration. The new subroutine is additive; existing blueprints gain it without altering existing phase order.

## Done Means

Pending. Carry forward from planning `## Done Means` once synthesized.

## Framework Anchors

Pending. Will mirror planning `## Framework Anchors` with `Related Docs` column references for every implementation-touched file added.

## Doc/Code Tensions

Pending. Will be re-evaluated against live framework files during the implementation grounding pass.

## Addendum Log

- Placeholder file created at issue creation time. Awaiting planning synthesis.
