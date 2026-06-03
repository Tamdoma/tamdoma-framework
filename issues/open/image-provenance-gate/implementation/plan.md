# Implementation Brief — Image Provenance Gate

Status: scaffold. Implementation planning begins only after the planning phase is synthesized and approved (`P-synth` → `I-draft`). The content below is a forward scaffold; it will be rewritten from the approved `planning/plan.md` decision.

## Inherited Intent Snapshot

**Requested change**
Teach the image verification gate provenance: a build wiring `placeholder.svg`/a stand-in, or assets not traceable to the approved design, must fail or warn instead of passing green.

**Execution outcome sought**
Pending planning approval. Expected: a provenance-aware assertion in `image-slot-coverage` (and/or `media-asset-integration` Step 6) with fixtures, no regression to existing classifications or the satellite lane.

**Why this implementation matters now**
A real production build shipped placeholders and passed green; the QA signal stopped meaning "correct."

**Constraints and exclusions**
Verification provenance and selection binding only. No image optimization/formats/sizing. No consumer-app remediation. Preserve the narrow `canonical-data-sources.md` meaning. The approved-design authority is the chosen variant HTML path, not a `client_selected` field.

**Complexity posture**
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**
Pending: implementation executes only when the issue is `I-ready`.

## Implementation Scope

Pending planning approval. Anticipated surfaces: `image-slot-coverage/scripts/lib/classifier.ts`, `INDEX.md`, `severity-rules.md`, `resolve-src.md`, `test-verify/subroutines/verify/image-coverage.md`, fixtures under `kit/fixtures/`, and optionally `media-asset-integration.md` Step 6.

## Non-Goals

Pending planning approval. Carries forward the planning non-goals (no optimization/formats/sizing, no consumer-app edits, no `canonical-data-sources.md` redefinition, no satellite-lane changes).

## Deliverables

Pending planning approval.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval. Anticipated: false positives on stand-in-named legitimate assets, satellite-lane regression, Tier 2 handoff-threading blast radius.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending planning approval. Anticipated: existing `RESOLVED`/`KNOWN_EXTERNAL`/`EMPTY`/`BROKEN_SRC` classifications unchanged; satellite blueprint path unaffected; `bun run hooks:typecheck` / `hooks:verify` clean; full image-slot-coverage fixture harness green.

## Rollout Notes

Pending planning approval.

## Done Means

Pending planning approval.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`

### Workflow

- None read in full this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

Implementation grounding pass deferred until planning is approved. The planning-phase tensions in `planning/plan.md` (verification promise vs. resolver behavior; seed `client_selected` vs. framework reality; narrow "canonical" vocabulary; zone model vs. scratch surfaces) carry forward as inherited context and will be re-grounded against live code during implementation planning.

## Addendum Log

- Forward scaffold created during seed import. Will be rewritten from the approved planning decision when the issue advances to `I-draft`.
