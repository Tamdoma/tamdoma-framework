# Seeded Framework Issue

## User Intent Snapshot

The operator ran `/admin-design-mini-blueprint` on a `local-business-website` build and discovered three production-visible defects in shipped artifacts. The operator wants the systemic framework cause diagnosed and seeded as a portable framework issue before the per-file fixes are walked. The remedy must land in the producer skills (`write-content`, `dev-build-astro`) — not in the renderer or in a one-off content sweep.

## Observed Symptom

Three defect classes shipped from the `local-business-website` blueprint into a deployable Astro site:

1. Render-eligible string fields in dynamic per-slug data files carry author-internal organizational labels. The label `Local anchor: ` (and the capitalized variant `Local Anchor: `, plus the comma variant `Local anchor, `) prefixes the value of `cityAnchor.heading` and `localAnchor.heading` in the per-slug data files for the `service-area` and `service-area-combo` content collections. The value is rendered verbatim as an H2 by the section component that consumes the field. Scope is the full geographic-grid surface — every per-slug file in both collections carries the leak.
2. Render-eligible H1 string fields on `service` pages carry the taxonomy slug particle. The `headingLine1` value on each of the five `service` data files starts with the word `Services ` followed by the title-cased remainder of the slug (`Services Window Cleaning`, `Services Office Cleaning`, etc.). The hero component renders the value verbatim as the page H1. The slug's leading taxonomy segment was promoted into display copy.
3. Render-eligible URL values are synthesized inline inside a section component using a string-replace transform against a sibling slug family. The resulting paths do not exist as routes. The actual routes are owned by the per-slug data files' `route` fields and by Astro's file-based route shape, but the component never consults either source.

All three defects are author-time leaks into production: nothing rewrote them at render time, nothing flagged them at build time, and the consumer-app's content-collection schema (`z.string()` shape) accepted them without complaint.

## Expected Behavior

Producer skills in the `local-business-website` blueprint chain must emit render-ready values into every field that hits a rendered surface, and components must consume render-eligible URLs from the canonical per-route source instead of synthesizing them inline.

Concretely:

- A skill that writes a heading field for a section that renders the field as an H1/H2/H3 must not embed authoring metadata (organizational labels, internal section names, draft tags) inside the value.
- A skill that derives a display heading from a slug must strip taxonomy-prefix segments owned by the IA (e.g., `services-` when `services/` is the IA parent) before title-casing.
- A skill that emits a section component that needs a URL for a sibling page must consume that URL from the canonical per-slug data file `route` field (or from a route registry derived from IA + composition), not from a string-replace transform applied to a sibling-family slug.

## Violated Framework Intent

`dev-build-astro` declares two Universal Rules that this defect class violates directly:

- **Render coverage** — "Every render-eligible data field is consumed or explicitly classified as metadata/conditional."
- **Composition-data vocabulary** — "Composition metadata keys are the single source of truth for data access."
- **Content separation** — "Text, links, images, and structured values live in per-route data files, never inline page/component prose."

The intent of these rules is that render-eligible values flow from a single declared source-of-truth into the rendered DOM, with no inline synthesis at the component layer and no author drift in the data layer. The producer chain (IA → write-content → dev-build-astro content-extraction → component build → page assembly) is supposed to be the source-of-truth. In practice, the rules are stated as section-shape invariants ("which file holds which kind of value") but not as content-shape invariants ("what the value itself must look like to be render-ready").

`write-content` advertises no equivalent producer-side rule that a string field destined for a rendered heading must arrive render-ready. Its content-quality criteria address SEO blueprint principles, paragraph structure, and CTA vectorization, but not the boundary between author-internal labels and renderable display copy.

`arch-create-ia` owns slug authority (URL hierarchy, page taxonomy) and is positioned to declare the canonical route surface that components must consume, but no producer-side artifact in the chain publishes a per-slug route map that components are required to read from instead of synthesizing.

## Why This Is Framework-Owned

The operator confirmed the artifacts were produced by the `local-business-website` blueprint walk, not by hand-edited post-production cleanup. That means three framework-owned producer skills (`arch-create-ia`, `write-content`, `dev-build-astro`) are the upstream sources for every leak class. The defects survived every gate from authoring through component build through final verification.

The framework can fix the defect without needing the consumer app's internals. The fix surfaces are the producer-side skills' contracts, their kit constraints, and the `dev-build-astro` verification-gates pass. No consumer-app file needs to change to install the framework remedy.

The consumer-app fix (sweep the existing data files, change the one regex in the component) is a separate downstream content-pass that the operator is already running as a mini-blueprint. That sweep is explicitly out of scope for this seed.

## Broken Systemic Contract

The framework's `dev-build-astro` Universal Rules treat render coverage and content separation as structural invariants (which file owns which kind of value), but never bind a content-shape producer contract to those structural rules. Three concrete contract surfaces are missing:

1. **Render-ready string contract** — No producer-side rule in `write-content` (or in its kit) declares that any string emitted into a field consumed by a rendered heading, link label, or visible label must be free of authoring metadata. There is no advertised "render-ready" classification on fields in the content schemas the writer feeds.
2. **Slug-to-display derivation rule** — No producer-side rule binds slug-derivation to the IA's declared taxonomy hierarchy. When a slug carries a taxonomy parent segment (because the IA placed the page under `/services/...`), the producer that derives a display heading from that slug has no contract that says "strip the taxonomy parent segment before title-casing."
3. **Canonical route source-of-truth** — The framework's `arch-create-ia` produces an IA and `dev-build-astro` produces per-route data files with `route` fields, but no shared subroutine, kit contract, or verification gate prohibits a component from synthesizing a route via string-replace against a sibling-family slug. The "Composition-data vocabulary" rule covers data-key access patterns but not URL synthesis discipline.

The single deeper contract these three surfaces map to is: **producer skills in the local-business-website chain must emit render-ready values for every render-eligible field, and components must consume render-eligible URLs from a canonical per-route source produced upstream — never synthesize them inline.**

## Scope Of The Framework Problem

In-scope framework files:

- `write-content/SKILL.md` and its unit subroutines (`units/service-page`, `units/location-page`, and any unit subroutine that emits a value into a rendered heading or anchor field).
- `write-content/kit/contracts.md` (the content-shape contract surface).
- `dev-build-astro/SKILL.md` Universal Rules table (the canonical statement of producer/render invariants).
- `dev-build-astro/subroutines/phases/content-extraction.md`, `phases/component-build.md`, `phases/page-assembly.md`, and `phases/verification-gates.md` (the producer pipeline and its gate).
- `arch-create-ia/SKILL.md` `structure/url-design` subroutine and the IA deliverable shape (the canonical route surface that downstream components must read from).
- `_shared/subroutines/conventions/deliverable-metadata-boundary.md` (the existing convention for separating writer-internal metadata from rendered output; the render-ready contract should be co-anchored here).

Out of scope:

- The consumer-app sweep (rewriting the 54 + 5 affected JSON files and the one regex in `comp-section-service-area-grid.astro`).
- Any consumer-app schema change beyond what the framework's content-shape contract would require.
- Renderer-side defensive cleanup (this seed deliberately rejects the defensive-renderer path in favor of producer-strict).

## Recommended Direction

Treat the problem as one framework root with two parallelizable leaves. The two leaves touch disjoint producer surfaces (write-content content-shape contract vs. dev-build-astro route source-of-truth contract), have independent runtimes, and have independent acceptance gates. No integration phase is needed.

### Issue Series Breakdown

```yaml
series_slug: render-ready-producer
phases:
  - phase_folder: 01-render-ready-text-fields
    parallelization_claim:
      files_disjoint: "Touches write-content/SKILL.md, write-content/kit/contracts.md, and write-content unit subroutines for fields that hit rendered headings. Does not touch dev-build-astro components or arch-create-ia route surface."
      runtime_independent: "Producer-side rule lives in write-content's content-shape contract; no shared runtime dependency on dev-build-astro's route work."
      acceptance_independent: "Acceptance is a string-content lint on emitted heading/anchor fields plus a slug-derivation rule check; independent of any route-lookup acceptance."
    is_integration_phase: false
    leaves:
      - leaf_slug: render-ready-text-fields
        leaf_file: P-draft-render-ready-text-fields.md
        summary: "Producer-strict contract that string fields destined for rendered headings or anchor labels must arrive render-ready, with no authoring metadata and no taxonomy-slug particle leakage."
        scope: "write-content SKILL.md, write-content kit/contracts.md, and any write-content unit subroutine that emits a value into a render-eligible heading or anchor label field."
        observed_symptom: "Two leak classes shipped: an authoring-metadata prefix on per-slug section heading fields across the geographic-grid surface, and a taxonomy-slug-particle prefix on H1 heading fields on the service page set."
        expected_behavior: "Producer skills must emit render-ready values into every field consumed by a rendered heading or anchor label, free of authoring metadata and free of taxonomy-slug particles when deriving display copy from a slug owned by an IA parent."
        recommended_direction: "Add a render-ready content-shape rule to write-content's contract surface that binds to fields the consuming component renders as visible copy, paired with a slug-derivation rule that consults the IA's taxonomy hierarchy before producing display headings from slugs."
        acceptance_criteria: "Producer-side rule advertised in write-content SKILL.md and kit/contracts.md; verification gate (lint or contract check) catches both leak classes on synthetic fixtures; new producer rule cited in deliverable-metadata-boundary convention as co-anchor."
        constraints_and_exclusions: "No defensive-renderer fallback; no consumer-app sweep of the existing leaked values; no renderer-side schema strictening beyond what the producer contract requires."
  - phase_folder: 02-canonical-route-lookup
    parallelization_claim:
      files_disjoint: "Touches dev-build-astro Universal Rules table, dev-build-astro page-assembly and component-build subroutines, dev-build-astro verification-gates, and the arch-create-ia route surface contract. Does not touch write-content content-shape work."
      runtime_independent: "Route source-of-truth rule lives in dev-build-astro's producer pipeline; independent of write-content's content-shape runtime."
      acceptance_independent: "Acceptance is a verification-gate check that components emit no inline URL synthesis across sibling slug families; independent of text-content lint."
    is_integration_phase: false
    leaves:
      - leaf_slug: canonical-route-lookup
        leaf_file: P-draft-canonical-route-lookup.md
        summary: "Producer-strict contract that components emitted by dev-build-astro must consume render-eligible URLs from the canonical per-route data file or IA-derived route registry, never synthesize them inline via string-replace against a sibling-family slug."
        scope: "dev-build-astro Universal Rules table, phases/component-build, phases/page-assembly, phases/verification-gates; arch-create-ia structure/url-design output as the canonical route surface."
        observed_symptom: "A section component synthesizes URLs for a sibling slug family via inline string-replace and produces paths that do not exist as routes; the actual canonical route lives in per-slug data files and the file-based route layout."
        expected_behavior: "Components that need a render-eligible URL must consume it from the per-route data file's route field or from a route registry derived upstream from IA and composition; inline URL synthesis from another slug family is prohibited."
        recommended_direction: "Add a Universal Rule and verification-gate check to dev-build-astro that prohibits inline URL synthesis in emitted components, paired with a producer-side contract that the IA's url-design output is published as a canonical route registry that components are required to read from."
        acceptance_criteria: "New Universal Rule advertised in dev-build-astro SKILL.md; verification-gate detects inline URL-synthesis patterns on synthetic fixtures; arch-create-ia advertises a published canonical route surface that downstream components consume."
        constraints_and_exclusions: "No runtime URL-rewriting middleware; no consumer-app regex sweep; no change to Astro file-based routing semantics."
```

## Acceptance Criteria

Root-level acceptance (both leaves complete):

- `write-content` SKILL.md and kit/contracts.md advertise a producer-strict render-ready content-shape contract bound to every field type that hits a rendered visible-copy surface, plus a slug-derivation rule that consults the IA's taxonomy hierarchy before deriving display headings.
- `dev-build-astro` SKILL.md Universal Rules table carries a new rule prohibiting inline URL synthesis in emitted components, and `phases/verification-gates` enforces it.
- `arch-create-ia` advertises a canonical route surface (file or section in the IA deliverable) that downstream components in dev-build-astro are contractually required to consume for sibling-family URL lookups.
- Synthetic fixtures covering both leak classes (authoring-metadata prefix, slug-particle prefix) and the inline URL synthesis pattern are present in the relevant skills' kits and verified by the corresponding gates.

## Constraints And Exclusions

- No defensive-renderer remedy. The contract lives at the producer, not the consumer.
- No consumer-app file sweep is in scope for this seed; the operator is running that separately as a mini-blueprint.
- No new runtime layer between producer and renderer (no URL-rewriting middleware, no field-stripping render-time helper).
- No change to Astro's file-based routing semantics or to the Zod content-collection shape boundary.
- No change to the `deliverable-metadata-boundary` convention's scope; the render-ready contract is a co-anchor, not a replacement.

## Sanitized Evidence Summary

During a `local-business-website` blueprint walk, the producer chain emitted render-eligible string values that carried author-internal organizational labels and taxonomy-slug particles directly into rendered visible-copy surfaces, and a section component synthesized render-eligible URLs inline via string-replace against a sibling slug family instead of consuming them from the canonical per-route source. The framework's Universal Rules cover structural invariants (which file holds which kind of value) but not content-shape invariants (what the value itself must look like to be render-ready) and not URL-source-of-truth discipline at the component layer.

## Framework Context Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/arch-create-ia/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`

### Principles

- `.claude/skills/_principles/principles-write.md`
- `.claude/skills/_principles/principles-dev.md`

### Root Artifacts

- None consulted.

## Doc/Code Tensions

- `dev-build-astro` SKILL.md advertises Universal Rules **Render coverage** and **Composition-data vocabulary** and **Content separation** as canonical producer/render invariants, but the live `phases/verification-gates` surface enforces them only at the structural level (which file owns which value) and not at the content-shape level (what the value itself must look like). Documented contract claim without a live enforcement surface for content-shape and URL-synthesis discipline.
- `write-content` SKILL.md and `_shared/subroutines/conventions/deliverable-metadata-boundary.md` together establish a writer-internal-metadata vs render boundary, but the boundary is enforced only at the document delimiter level (everything after the `<!-- METADATA -->` marker is truncated), not at the field-value level inside the data the renderer consumes. A render-ready producer contract on individual field values is the missing co-anchor.
- `arch-create-ia` produces an IA with `structure/url-design` output, but no shared subroutine or kit contract in `dev-build-astro` requires emitted components to consume that route surface as the canonical sibling-family URL source. The route source-of-truth claim exists in the IA's output but has no downstream contractual consumer.
