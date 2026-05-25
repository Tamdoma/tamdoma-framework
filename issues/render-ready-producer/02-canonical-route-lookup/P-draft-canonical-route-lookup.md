# Series Leaf Seed

Parent seed: `issues/P-draft-render-ready-producer.md`
Series: `issues/render-ready-producer/`
Phase: `02-canonical-route-lookup`

## User Intent Snapshot

Producer-strict contract that components emitted by dev-build-astro must consume render-eligible URLs from the canonical per-route data file or IA-derived route registry, never synthesize them inline via string-replace against a sibling-family slug.

## Observed Symptom

A section component synthesizes URLs for a sibling slug family via inline string-replace and produces paths that do not exist as routes; the actual canonical route lives in per-slug data files and the file-based route layout.

## Expected Behavior

Components that need a render-eligible URL must consume it from the per-route data file's route field or from a route registry derived upstream from IA and composition; inline URL synthesis from another slug family is prohibited.

## Scope Of The Leaf

dev-build-astro Universal Rules table, phases/component-build, phases/page-assembly, phases/verification-gates; arch-create-ia structure/url-design output as the canonical route surface.

## Recommended Direction

Add a Universal Rule and verification-gate check to dev-build-astro that prohibits inline URL synthesis in emitted components, paired with a producer-side contract that the IA's url-design output is published as a canonical route registry that components are required to read from.

## Acceptance Criteria

New Universal Rule advertised in dev-build-astro SKILL.md; verification-gate detects inline URL-synthesis patterns on synthetic fixtures; arch-create-ia advertises a published canonical route surface that downstream components consume.

## Constraints And Exclusions

No runtime URL-rewriting middleware; no consumer-app regex sweep; no change to Astro file-based routing semantics.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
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

- `dev-build-astro` declares content separation and composition-data vocabulary rules, but its live verification gates do not yet prohibit component-level inline URL synthesis from sibling-family slugs.
- `arch-create-ia` owns URL hierarchy through `structure/url-design`, while downstream Astro data files carry per-route `route` fields, but there is not yet a route registry contract that emitted components must consume for sibling-family URL lookup.
- `.claude/docs/canonical-data-sources.md` covers navigation-resident inventories through `dataSource`, including a county-grouped city projection, but it does not yet cover canonical per-route URL lookup for arbitrary sibling page families.
