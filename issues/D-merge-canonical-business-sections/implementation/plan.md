# Implementation Plan — Canonical Business Sections

> **Status:** Pending. This brief is seeded as the canonical implementation surface and will be populated after planning synthesis completes and execution is approved.

## Inherited Intent Snapshot

**Requested change:** Ship canonical implementations of two near-universal local-business section patterns — a `client-gallery` photo-gallery section and a `service-area-grid` geo-route section — through the framework's existing section-catalog, component-extraction, composition, writer-copy, and verification surfaces.

**Execution outcome sought:** A fresh local-business blueprint run produces a homepage and per-service-detail / per-industry-detail pages where both canonical sections render with real data through (a) section-catalog entries declaring the canonical surface, (b) reference templates capturing prop interface + accessibility contract + responsive layout, (c) a Local-Business Coverage Contract that mirrors the existing E-commerce Coverage Contract precedent, (d) composition-validator gates that refuse empty manifests or empty link projections, (e) writer-copy templates that emit per-page-type variants, and (f) projection-resolver `variant` vocabulary coordinated with the sibling canonical-geo-source contract.

**Why this implementation matters now:** Every consumer rebuilds these two patterns from scratch today. The seed evidence is ~200 lines of new component code, 7+ writer-copy JSON variants, and integration changes across 11+ page templates per consumer. Shipping the canonical patterns once recovers that cost across every future consumer and removes the variance that currently breaks the framework's "blueprint" value proposition.

**Constraints and exclusions:**
- Pure Astro + Tailwind; no new dependencies.
- Additive only: no schema-version bumps; both `composition-v1` and `component-map-v1` gain optional fields.
- Per-project variant-preserving aesthetic doctrine stays intact; canonical patterns ship as reference templates, not pre-built Astro components.
- Sibling canonical-geo-source contract must merge first; this issue consumes the sibling's `dataSource` + projection + `variant` resolution.
- Scope is exactly two sections; no broader near-universal-section mechanism.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the E-commerce Coverage Contract pattern rather than inventing a new canonical-coverage abstraction.

**Execution trigger:** Planning synthesis must resolve the four forks: (1) what "canonical" means (catalog-only vs reference template + coverage rule vs prebuilt component), (2) where writer-copy variants live, (3) where the coverage rule lives, (4) how the URL-transform variant vocabulary stays configurable. Implementation begins after planning synthesis records the chosen path and the user approves.

## Implementation Scope

To be finalized by the implementation phase per planning synthesis. Default scope inherited from planning:

- Section-catalog entries for `ClientGallery` and `ServiceAreaGrid` under every existing local-business industry catalog.
- Reference templates at `.claude/skills/design-create-components/libraries/canonical-sections/{client-gallery,service-area-grid}.md`.
- Local-Business Coverage Contract addition to `.claude/skills/design-create-components/kit/contracts.md` plus wiring through `analysis/gap-analysis` and `build/component-construction`.
- Composition-v1 schema extension (`mediaSource` field for gallery) and composition-validator gates (`CANONICAL_SECTION_DATA_EMPTY`, `CANONICAL_SECTION_LINKS_EMPTY`).
- Writer-copy template extensions in `.claude/skills/write-content/kit/templates.md` and `subroutines/prep/extract-unit-specs.md`.
- Projection-resolver `variant` vocabulary coordinated with sibling canonical-geo-source.
- Reference-index + llm-context + migration-note updates.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md` owns the advisory Phase Contracts row for `development-component-build` / `composition-maps`; promotion waits on `owner created by issue P-draft-canonical-business-sections` with `Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`

## Non-Goals

- Not pre-building Astro components; the per-project extraction stays the per-project surface.
- Not consolidating writer copy and canonical data into a single source.
- Not generalizing the Coverage Contract to a generic near-universal-section mechanism.
- Not extending scope beyond the two canonical patterns.
- Not bumping `composition-v1` or `component-map-v1` schema versions.

## Deliverables

Pending synthesis. Default deliverables map to the planning brief Workstreams 1-7.

## Risks

Pending synthesis-time evaluation. Likely candidates:

- Sibling canonical-geo-source merge sequencing.
- HALT-code name collisions between this issue and the sibling's Gate 8.
- Reference-template adaptation guidance being too prescriptive and breaking variant preservation.
- Coverage Contract false positives on edge-case IA shapes.
- Writer-copy template variant explosion if the page-type list grows.

## Ordered Execution Structure

Pending synthesis.

## Review Addendum

(Reserved for post-check repair items.)

## Regression Checklist

Pending synthesis. Default minimum:

- E-commerce Coverage Contract still triggers correctly.
- `_navigation-spec.json` production flow unchanged.
- Existing section-catalog consumers (`design-pick-from-pool`) unchanged.
- Sibling canonical-geo-source contract still applies cleanly.
- `bun run framework:verify` passes.

- [ ] Phase Contracts refresh literals remain present in this implementation brief: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, meta-skill upkeep gate meta-update-skill-subroutines.

## Rollout Notes

Pending synthesis. Likely: this issue must merge after the sibling `P-draft-canonical-geo-source` per the hard dependency.

## Done Means

Pending synthesis. Default: the merge ships every Workstream 1-7 deliverable from the planning brief and fixture dry-runs pass.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`, `development-component-build` / `composition-maps`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

Pending implementation grounding pass.

## Doc/Code Tensions

Pending implementation grounding pass.

## Addendum Log

- 2026-05-20: Seeded as part of issue creation. Will be expanded after planning synthesis completes.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

