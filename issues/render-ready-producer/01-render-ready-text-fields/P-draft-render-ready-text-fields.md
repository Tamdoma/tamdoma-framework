# Series Leaf Seed

Parent seed: `issues/P-draft-render-ready-producer.md`
Series: `issues/render-ready-producer/`
Phase: `01-render-ready-text-fields`

## User Intent Snapshot

Producer-strict contract that string fields destined for rendered headings or anchor labels must arrive render-ready, with no authoring metadata and no taxonomy-slug particle leakage.

## Observed Symptom

Two leak classes shipped: an authoring-metadata prefix on per-slug section heading fields across the geographic-grid surface, and a taxonomy-slug-particle prefix on H1 heading fields on the service page set.

## Expected Behavior

Producer skills must emit render-ready values into every field consumed by a rendered heading or anchor label, free of authoring metadata and free of taxonomy-slug particles when deriving display copy from a slug owned by an IA parent.

## Scope Of The Leaf

write-content SKILL.md, write-content kit/contracts.md, and any write-content unit subroutine that emits a value into a render-eligible heading or anchor label field.

## Recommended Direction

Add a render-ready content-shape rule to write-content's contract surface that binds to fields the consuming component renders as visible copy, paired with a slug-derivation rule that consults the IA's taxonomy hierarchy before producing display headings from slugs.

## Acceptance Criteria

Producer-side rule advertised in write-content SKILL.md and kit/contracts.md; verification gate (lint or contract check) catches both leak classes on synthetic fixtures; new producer rule cited in deliverable-metadata-boundary convention as co-anchor.

## Constraints And Exclusions

No defensive-renderer fallback; no consumer-app sweep of the existing leaked values; no renderer-side schema strictening beyond what the producer contract requires.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/arch-create-ia/subroutines/structure/url-design.md`
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/canonical-data-sources.md`

### Workflow

- None consulted during the materialization grounding pass.

### Principles

- None consulted during the materialization grounding pass.

### Root Artifacts

- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `write-content` and the shared deliverable metadata boundary establish a document-level split between renderable content and writer-internal metadata, but the live surfaces do not yet define or verify a field-value-level render-ready contract for visible headings and anchor labels.
- `dev-build-astro` render coverage currently accounts for whether render-eligible keys are consumed or classified, but it does not yet verify that consumed visible-copy values are free of authoring labels or IA taxonomy particles.
