# Planning Brief — Canonical Business Sections

## User Intent Snapshot

**Requested change:** Ship canonical implementations of two near-universal local-business section patterns — a `client-gallery` photo-gallery section and a `service-area-grid` geo-route section — through the framework's existing component-extraction, composition, writer-copy, and verification surfaces, so every future local-business consumer drops them in instead of designing them from scratch.

**Outcome sought:** A fresh local-business blueprint run produces a homepage and per-service-detail / per-industry-detail pages where (a) the client-gallery section renders from a typed photo manifest, with writer-authored eyebrow + headline + subhead framing copy and an accessible responsive grid with a 2x2 featured-tile pattern, and (b) the service-area-grid section renders per-county cards of filtered cities with page-type-aware URL transforms (e.g., office-cleaning pages link to office-cleaning geo pages, general pages link to commercial-cleaning geo pages), reading from `navigation-spec-v1` per the live canonical-data-source contract.

**Why this matters now:** A real consumer project for a local-business website built both surfaces from scratch — ~200 lines of Astro + Tailwind, 7+ writer-copy JSON variants, and integration changes across 11+ page templates. The seed reports both patterns as obviously canonical for the domain the framework explicitly targets (plumber, cleaner, contractor, landscaper, HVAC). Their absence forces every consumer to reinvent the structure, the visual idiom, the URL-transform logic, and the writer-copy variants — producing variance and breaking the framework's "blueprint" value proposition.

**Constraints and exclusions:**
- Not a new dependency. Both patterns stay pure Astro + Tailwind.
- Not a one-size-fits-all freeze: canonical components must accept enough props to be useful in many projects without breaking the design system.
- Not a full library promotion. Scope is exactly these two patterns; the standard "near-universal patterns for the target domain" is the only addition criterion.
- Not a per-project flexibility removal. Per-project component flexibility stays — these are canonical patterns layered on top of, not in place of, per-project extraction.
- **Not a third content authority.** Synthesis preserves the live `composition-v1` single-content-authority invariant (`content_source` xor `dataSource`; `content_mapping` xor `dataSource` for `template-composition-v1`). Writer framing copy on a `dataSource`-bound section hydrates into the existing optional `props` field via the writer-copy unit spec, not via a new `framing_source` field (`.claude/skills/design-create-compositions/kit/contracts.md` line 296).
- **Not a picker-schema expansion.** Section-catalog edits in this issue are limited to the four picker-schema-supported industries (`hvac`, `plumbing`, `roofing`, `electrical`); cleaning and landscaping defer to a separate picker-schema expansion issue.

**Decision trigger:** Synthesis resolved the four real forks (framing-copy schema shape, catalog scope, runtime-owner vs upkeep-gate split, slice + URL-transform ownership). Planning is approval-ready.

**Phase Contracts refresh.** Implementation must add an advisory row to `.claude/workspaces/website/blueprints/local-business-website.md` for `development-component-build` / `composition-maps` with `reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`. The Advisory table is empty in this worktree as of synthesis; the row does not yet exist. In the same change that lands the verifier (`.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`) and its fixtures, promote the row to the Blocking table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at the verifier. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate (separate role from runtime enforcement): `meta-update-skill-subroutines`.

## Scope

- Define the canonical patterns for `comp-section-client-gallery` and `comp-section-service-area-grid` in the framework's existing surfaces: section catalog entries (limited to the four picker-schema-supported industries), reference templates inside `design-create-components/libraries/canonical-sections/`, composition-side wiring contract, and writer-copy unit-spec templates inside `write-content/kit/templates.md`.
- Make `design-create-components`' gap analysis recognize that for local-business industries with picker-schema support (`plumbing`, `hvac`, `electrical`, `roofing`) both sections are coverage-required when the IA has the matching surfaces. Cleaning and landscaping defer to a separate picker-schema expansion issue.
- Make `design-create-compositions` aware that the `service-area-grid` section is `dataSource`-bound (consuming `navigation-spec-v1` per the live canonical-data-source contract) and that the `client-gallery` section is photo-manifest-bound through a new optional `mediaSource` field. `mediaSource` is media-assignment metadata (akin to the existing `images` field), not a third content authority; the single-content-authority invariant is preserved.
- Make `write-content` emit per-page-type framing-copy variants (homepage, service-detail, industry-detail, geo-page) for both section types so headline + subhead authoring is part of the standard copy deliverable. For `dataSource`-bound sections (`service-area-grid`), framing copy hydrates into the existing optional `props` field on the composition entry. For `content_source`-bound sections (`client-gallery`), framing copy lives in the usual content-section form.
- Add verifier rules: gallery refuses to render with an empty / unresolved photo manifest; service-area-grid refuses to render when the canonical projection it declares resolves to zero links; an unknown `dataSource.variant` HALTs.
- **Own the URL-transform variant work end-to-end.** Since the canonical-data-source machinery has already merged in this worktree, this issue takes full ownership of the variant field: extend the production projection resolver in `dev-build-astro/subroutines/phases/content-extraction.md`, document the variant vocabulary in `.claude/docs/canonical-data-sources.md`, add validator awareness in `design-create-compositions/subroutines/finalize/composition-validator.md`, and extend the coverage script and fixtures.
- Add per-project bootstrap so a fresh blueprint run emits the components ready to wire — section-catalog entry recognized, composition slot reserved, writer-copy variant generated.
- Phase Contracts refresh: implementation must add the advisory row described above and then promote it to blocking in the same change that lands the verifier. The row does not yet exist in the worktree.

## Non-Goals

- Not designing every possible local-business section. Hours, Map, ContactBlock, Testimonial, ReviewCard, etc. stay out of scope. Two patterns clear the "near-universal for the target domain" bar; the others either already exist as section-catalog entries with adequate downstream support, or are per-project enough that canonicalizing them would reduce variance value.
- Not changing the per-project variant-preserving aesthetic doctrine. The canonical reference template defines structure, accessibility, and prop interface; the per-project visual treatment still derives from the chosen mockup variant.
- Not consolidating writer copy and canonical data into a single source. Editorial framing (eyebrow, headline, subhead, CTA copy) stays writer-authored; structural data (city list, photo manifest) stays canonical-source-bound.
- Not introducing a new "shared component library" delivery zone. Canonical patterns ship as catalog entries, reference templates, composition rules, and writer templates inside existing skill folders — not as a parallel deliverable.
- **Not adding a `framing_source` field.** Synthesis preserves the live single-content-authority invariant.
- **Not expanding the picker schema** (`.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json`) in this issue. Adding `cleaning` or `landscaping` industries to the picker enum is deferred to a separate issue that can do the schema + catalogs + tests in one coherent change.

## Deliverables

1. **Section catalog entries** for `ClientGallery` and `ServiceAreaGrid` under the four picker-schema-supported local-business industry catalogs at `.claude/shared/section-catalogs/{plumbing,hvac,electrical,roofing}/sections.json`, declaring `compatible_page_kinds` and variant set. Cleaning and landscaping deferred.
2. **Reference templates** for both sections under `.claude/skills/design-create-components/libraries/canonical-sections/` documenting: the canonical HTML/Tailwind structure, the prop interface (typed input shapes), the accessibility contract (alt text, semantic landmarks, focus states), the responsive layout rules (gallery: 2x2 featured-tile pattern; grid: per-county card grouping), and the lazy-loading defaults.
3. **Composition-side wiring contract** in `.claude/skills/design-create-compositions/kit/contracts.md`:
   - `service-area-grid` composition section declares `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities", variant?: "<page-type-key>" }`. Framing copy hydrates into the existing `props` field via the writer-copy unit spec; the single-content-authority invariant is preserved.
   - `client-gallery` composition section declares `content_source` (framing-copy authority, as today) plus a new optional `mediaSource: { kind: "manifest", manifest_path: "<resolved>" }`. `mediaSource` is media-assignment metadata akin to `images`, not a content authority.
4. **Writer-copy unit-spec templates** in `.claude/skills/write-content/kit/templates.md` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: per-page-type variants (homepage, service-detail, industry-detail, geo-page) for both section types. Output structure: each variant carries `eyebrow`, `headline`, `subhead`, optional `cta`. For `dataSource`-bound sections, the unit spec emission shape hydrates into the composition entry's `props` field via the composition validator; for `content_source`-bound sections, it is emitted in the usual content-section form.
5. **Local-Business Coverage Contract** in `.claude/skills/design-create-components/kit/contracts.md` (mirroring the existing E-commerce Coverage Contract) wired through `subroutines/analysis/gap-analysis.md` and `subroutines/build/component-construction.md`. Trigger: `business_scope ∈ {PLB, SAB}` AND project industry ∈ {`plumbing`, `hvac`, `electrical`, `roofing`} AND `pages` contains homepage AND at least one of `[service-detail, industry-detail]`. Required: `comp-section-client-gallery`, `comp-section-service-area-grid`. HALT: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated missing comp_ids]`.
6. **Composition-validator gates** in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`:
   - `CANONICAL_SECTION_DATA_EMPTY` when a `client-gallery` section's `mediaSource` resolves to an empty photo manifest.
   - `CANONICAL_SECTION_LINKS_EMPTY` when a `service-area-grid` section's `dataSource` projection resolves to zero links.
   - HALT on unknown `dataSource.variant`.
   - Naming reconciled with the live Gate 8 (Canonical Source Coherence) `CANONICAL_DATASET_EMPTY` so the validator surface stays coherent.
7. **URL-transform variant ownership.** Extend the production projection resolver in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` to accept and resolve a `variant` key. Document the variant vocabulary in `.claude/docs/canonical-data-sources.md` (Production Projection table for supported variants, Extension Points for reserved ones). Initial variant set: `default` (general routes → primary canonical service), `<service-slug>` (per-service routes → service-specific canonical pages). Extend `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` and the fixture harness to cover variant resolution (pass and fail cases).
8. **Reference-index** entry pointing at the new reference-templates folder under Skills, plus a one-line bullet in `.claude/docs/llm-context.md` Key Rules.
9. **Migration note** explaining how an existing consumer with hand-rolled gallery/service-area-grid sections retires those and adopts the canonical wiring.
10. **Phase Contracts row.** Add the advisory row to `.claude/workspaces/website/blueprints/local-business-website.md` (Advisory table) with the literals named above. In the same change that lands the verifier, promote the row to the Blocking table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at `verify-local-business-coverage.ts`.

## Inputs Reviewed

- Seed report: `issues/P-draft-canonical-local-business-sections.md` (imported).
- `.claude/docs/reference-index.md` — skill, principle, and doc anchor map.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — framework vocabulary anchoring.
- `.claude/docs/canonical-data-sources.md` — live `dataSource` rule, `county-grouped-cities` production projection table, extension-points table, seven-fixture coverage boundary; `composition-v1`/`template-composition-v1` exclusivity confirmed live.
- `.claude/skills/design-create-components/SKILL.md` — Universal Rules, Prohibited Operations, existing E-commerce Coverage Contract precedent.
- `.claude/skills/design-create-components/kit/contracts.md` — gap-analysis table schema, `_component-map.json` schema, E-commerce Coverage Contract HALT pattern (`ECOMMERCE_COVERAGE_FAILED`).
- `.claude/skills/design-create-components/libraries/component-taxonomy.md` — 10-category Atomic Design taxonomy; both sections fit `data-display`.
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md` — variant-preserving doctrine constraining the canonical pattern shape.
- `.claude/skills/design-create-compositions/kit/contracts.md` — `composition-v1` / `template-composition-v1` schemas; live single-content-authority invariant at lines 68, 176, 296; existing optional `props` field at line 74; live `dataSource` field per the live canonical-data-source contract.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — current gates including live Gate 8 (Canonical Source Coherence) and `CANONICAL_DATASET_EMPTY`.
- `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` — `industry` enum locked to `["hvac", "plumbing", "roofing", "electrical"]`; rejects `cleaning` and `landscaping`.
- `.claude/skills/design-pick-from-pool/kit/quickref.md` — confirms four-industry scope of the picker.
- `.claude/skills/write-content/SKILL.md` — kit/templates.md role, kit/contracts.md role, unit-spec extraction flow.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — per-page-type unit-spec derivation surface.
- `.claude/shared/section-catalogs/` — confirmed four industry folders live (`plumbing`, `hvac`, `electrical`, `roofing`); no `cleaning` or `landscaping`.
- `.claude/workspaces/website/blueprints/local-business-website.md` — Phase Contracts tables; Advisory table empty in this worktree; Blocking table includes live `local-business-canonical-data-source-coverage` row (PCC-LBW-906) with evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`.
- `.claude/skills/_principles/principles-design.md` — design quality bar reference.
- `.claude/skills/_principles/principles-dev.md` — Simplicity is Maintainability; weighs against new schema fields when an existing field can carry the load.
- `.claude/workflow/skill-shape-contract.md` — dispatch and subroutine-execution contract; Phase Contracts row enforcement vocabulary.

## Findings

1. **The framework's section catalog already names sections but does not ship implementations.** Catalogs at `.claude/shared/section-catalogs/<industry>/sections.json` list ~70 section names with `variants: [standard, split, editorial]`, but the catalog only feeds `design-pick-from-pool` for pool selection. No reference Astro template, no canonical prop shape, no writer-copy template is bound to those names. The seed's "coverage gap" is precisely that: the catalog declares the surface but stops short of canonical implementation guidance.

2. **`design-create-components` is a per-project extraction skill, not a shared-library-shipping skill.** Its `libraries/aesthetic-doctrine.md` (variant-preserving) says per-project visual treatment derives from the chosen mockup. Pre-building Astro components would contradict this doctrine. The right canonical surface is a **reference template** the per-project extraction can match-and-adapt against, plus a **gap-analysis coverage rule** that ensures the components are always built, plus a **writer-copy template** that ensures the copy variants are always emitted.

3. **There is a clean precedent for "always-build-this-component" coverage rules.** The E-commerce Coverage Contract in `design-create-components/kit/contracts.md` already ships exactly this pattern: a table mapping page-type triggers to required `comp_*` IDs, taxonomy category, and a HALT code (`ECOMMERCE_COVERAGE_FAILED`). Mirroring this for the local-business domain — a Local-Business Coverage Contract triggered when `business_scope ∈ {PLB, SAB}` and industry is among the four supported — is the minimal-divergence canonical mechanism.

4. **The canonical-data-source machinery has already merged in this worktree.** `.claude/docs/canonical-data-sources.md` carries the `dataSource` rule, the production projection table for `county-grouped-cities`, the extension-points table, and the seven-fixture coverage boundary. The composition contract enforces the `composition-v1` (lines 68, 296) and `template-composition-v1` (line 176) exclusivity rule. The live blueprint at `.claude/workspaces/website/blueprints/local-business-website.md` carries the `local-business-canonical-data-source-coverage` blocking row (PCC-LBW-906) wired through `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. There is no unmerged sibling to wait on; this issue inherits the live contract surfaces directly.

5. **The seed's page-type-aware URL transform is a `variant` field that must be wired end-to-end.** The seed example: "office cleaning routes link to office-cleaning geo pages while general routes link to commercial-cleaning geo pages." Since the canonical-data-source machinery is live but no variant key exists yet, this issue takes ownership: extend the projection resolver in `dev-build-astro/subroutines/phases/content-extraction.md`, document the variant vocabulary in `canonical-data-sources.md`, add validator awareness, and extend coverage fixtures. The component just consumes the resolved data.

6. **Writer copy for both sections is the most likely silent-suppression failure mode.** Without canonical writer-copy templates, a consumer either hand-authors eyebrow/headline/subhead per page in a per-project way (the seed's "7+ variants"), or leaves them empty and the section renders without headers. Adding per-page-type writer-copy variants to `write-content/kit/templates.md` and `prep/extract-unit-specs.md` closes this gap once for every future consumer.

7. **Framing copy + canonical inventory must reuse existing schema fields.** The live composition contract enforces a single content authority: `content_source` xor `dataSource` for `composition-v1`; `content_mapping` xor `dataSource` for `template-composition-v1`. The framing-copy gap on `dataSource`-bound sections is real but does not justify a new `framing_source` authority. The existing optional `props` field (line 74) already carries inline visual prop decisions; the writer-copy unit spec hydrates framing strings into named props via the composition validator. This preserves the load-bearing invariant. For `client-gallery`, the section keeps `content_source` as its framing-copy authority and adds an optional `mediaSource` for the photo manifest — treated as media-assignment metadata akin to the existing `images` field, not as a third content source.

8. **The accessibility + lazy-loading bar belongs in the reference template, not in per-project verification.** Putting alt-text enforcement and lazy-loading defaults in the reference template under `design-create-components/libraries/canonical-sections/` makes them inherited by every per-project extraction. Bolting them on as runtime verifier rules would be brittle and would burden every consumer with regeneration noise.

9. **The picker schema rejects industries beyond the locked four.** `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` enums `industry` to `["hvac", "plumbing", "roofing", "electrical"]`; `kit/quickref.md` documents the same. Adding `cleaning` or `landscaping` catalogs without expanding the picker schema would create JSON the existing validator rejects. Catalog edits in this issue are limited to the four supported industries; cleaning and landscaping defer to a separate picker-schema expansion issue.

10. **Runtime enforcement owner and meta-skill upkeep gate are distinct roles.** Runtime enforcement of the Local-Business Coverage Contract lives in `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` (a `skill-gate-script`). The meta-skill upkeep gate `meta-update-skill-subroutines` covers subroutine/skill-shape upkeep when this issue's changes touch subroutine boundaries; it is not the runtime enforcement owner.

## Judge Synthesis

The two consultant files overlap on the central shape — canonical-section bundle (reference template + coverage contract + composition binding + writer copy + executable verifier) inside existing skill surfaces — and disagreed on four points worth resolving here.

**Fork 1 — Framing copy + canonical inventory schema shape.** Codex proposed a new `framing_source` field allowed alongside `dataSource` to represent writer-authored copy on canonical-inventory sections. Claude rebutted that this re-opens the live single-content-authority invariant (composition `contracts.md` lines 68, 176, 296) and proposed two alternatives that preserve the invariant: `content_source` with framing-only semantics when `dataSource` is present, or hydrate framing strings into the existing optional `props` field via the writer-copy unit spec. Synthesis judges the `props`-hydration path the smallest-shape fix: it reuses an existing optional field, requires no new authority concept, requires no overloading of `content_source` semantics, and adds load only to the writer-copy template emission shape (which already varies per page type). The composition validator hydrates `props` from the writer-copy unit spec for `dataSource`-bound sections. The fallback (`content_source` framing-only semantics) is held in reserve if implementation discovers `props` cannot carry the load. The `framing_source` authority is rejected.

**Fork 2 — Section catalog deliverable scope.** Codex argued for narrowing or demoting the catalog deliverable because the picker schema rejects industries beyond the locked four. Claude rebutted that the catalog files are the canonical registration point for section names and that "demote" overshoots — the fix is to narrow the scope, not remove the deliverable. Synthesis sides with Claude's narrower fix: catalog edits in this issue are limited to the four picker-schema-supported industries (`plumbing`, `hvac`, `electrical`, `roofing`); the catalog deliverable stays; cleaning and landscaping defer to a separate picker-schema expansion issue that can do schema + catalogs + tests in one coherent change.

**Fork 3 — Runtime owner vs upkeep gate.** Codex's rebuttal correctly flagged that the runtime enforcement owner must be the component/composition verification surface, not the meta-skill. Claude's original wording was ambiguous on this. Both consultants reached the same answer once it was framed cleanly: runtime enforcement = `skill-gate-script` evidence at `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`; meta-skill upkeep gate (for subroutine/skill-shape upkeep when this issue's changes touch subroutine boundaries) = `meta-update-skill-subroutines`. The two roles are not the same row.

**Fork 4 — Slice decision + URL-transform variant ownership.** Codex argued that `service-area-grid` should not ship until the `dataSource.variant` vocabulary is represented in docs, validator rules, production projection resolver, and coverage verification. Claude's refinement proposed a tactical slice (gallery first, grid after variant work). Both agree the variant must be represented across all four surfaces. Synthesis decides this issue takes end-to-end ownership of the URL-transform variant work — the sibling canonical-data-source machinery has already merged in this worktree, so there is no upstream to wait on. Workstream 6 expands accordingly: extend the projection resolver, document the variant vocabulary in `canonical-data-sources.md`, add validator awareness, extend the coverage script and fixtures. Both bundles ship together; the tactical gallery-first slice remains available as an implementation-time sequencing aid if execution complexity demands it.

**Phase Contracts row tense.** Both rebuttals converged: the brief's "currently carries an advisory row" wording was aspirational, not factual. The live Advisory table in `.claude/workspaces/website/blueprints/local-business-website.md` is empty in this worktree. Synthesis rewrites the tense throughout: implementation must add the advisory row, then promote it to blocking in the same change that lands the verifier and fixtures.

## Decision

Proceed with the merged plan above. Both planning consultants have converged on all four forks. Planning is approval-ready; implementation can begin once the user signs off.

## Dependencies

- **Live canonical-data-source contract surfaces (already merged in this worktree).** This issue depends on `.claude/docs/canonical-data-sources.md`, the live `dataSource` field in `.claude/skills/design-create-compositions/kit/contracts.md`, the production projection resolver in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, Gate 8 (Canonical Source Coherence) in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, and the `local-business-canonical-data-source-coverage` blocking row (PCC-LBW-906) in `.claude/workspaces/website/blueprints/local-business-website.md`. No unmerged sibling issue.
- **HALT-code naming reconciliation.** Coordinate `CANONICAL_SECTION_DATA_EMPTY` and `CANONICAL_SECTION_LINKS_EMPTY` with the existing `CANONICAL_DATASET_EMPTY` so the validator surface is coherent. The two new codes are section-scoped; the existing code is dataset-scoped.
- **No schema-version bump.** `composition-v1` gains only additive optional fields (`mediaSource`, `dataSource.variant`); backward compatibility preserved.
- **No dependency on `P-draft-nav-rendering-layer`**, but coordinate any shared canonical-data-source doc additions.

## Workstreams

### Workstream 1 — Section Catalog Entries
- Add `ClientGallery` to each of the four picker-schema-supported industry catalogs at `.claude/shared/section-catalogs/{plumbing,hvac,electrical,roofing}/sections.json` with `compatible_page_kinds: ["*"]` and `variants: [standard, masonry, featured-tile]`.
- Add `ServiceAreaGrid` to each of the same four catalogs with `compatible_page_kinds: ["*"]` and `variants: [standard, compact-grid, county-stack]`. New named entry; leave existing `ServiceArea` and `ServiceGrid` untouched for backward compatibility.
- Document in `.claude/shared/section-catalogs/README.md` (or create if absent) that `ClientGallery` and `ServiceAreaGrid` are canonical sections bound to reference templates under `design-create-components/libraries/canonical-sections/`, and that the catalog is currently scoped to the four picker-schema-supported industries.
- Defer `cleaning` and `landscaping` catalog additions to a separate picker-schema expansion issue.

### Workstream 2 — Reference Templates
- Create `.claude/skills/design-create-components/libraries/canonical-sections/` folder with two reference docs:
  - `client-gallery.md`: prop interface (typed `PhotoManifest = { src, alt, caption?, tags? }[]`), accessibility contract (alt text required, semantic `<figure>` + `<figcaption>`, focus-visible states), responsive layout (mobile single-column, tablet 2-col, desktop 3-col with 2x2 featured-tile pattern), hover treatment, lazy-loading default (`loading="lazy"` on non-first-fold images), example `pageComposition` entry showing `content_source` + `mediaSource`.
  - `service-area-grid.md`: prop interface (`CountyGroup = { county, cities: { name, url, isFeatured? }[] }[]`), accessibility contract (semantic landmarks, keyboard navigation, descriptive link text), per-county card pattern, bottom CTA configurability, URL-transform variant explanation cross-linking to the projection resolver in `content-extraction.md`, example `pageComposition` entry showing `dataSource.variant` + `props`-hydrated framing copy.
- Both templates include a "Verifiers" subsection naming the composition-validator HALT codes the section is bound to.
- Both templates include a "Per-project adaptation" subsection naming what the per-project extraction is expected to vary (visual treatment, color tokens, spacing tokens) and what stays canonical (HTML structure, prop interface, accessibility contract, lazy-loading default).

### Workstream 3 — Local-Business Coverage Contract
- Append the Local-Business Coverage Contract table to `.claude/skills/design-create-components/kit/contracts.md` mirroring the E-commerce table shape. Columns: `Trigger | Required Component ID | Taxonomy Category | Reference Template`.
- Trigger: `business_scope ∈ {PLB, SAB}` AND project industry ∈ {`plumbing`, `hvac`, `electrical`, `roofing`} AND `pages` contains homepage AND at least one of `[service-detail, industry-detail]`.
- Required: `comp-section-client-gallery` (`data-display`), `comp-section-service-area-grid` (`data-display`).
- HALT: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated missing comp_ids]`.
- Wire through `subroutines/analysis/gap-analysis.md` and `subroutines/build/component-construction.md` exactly as `ECOMMERCE_COVERAGE_FAILED` is wired today.

### Workstream 4 — Composition Wiring + Validator
- Extend the `composition-v1` section schema in `.claude/skills/design-create-compositions/kit/contracts.md`:
  - `service-area-grid` sections declare `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities", variant?: "<page-type-key>" }`. Framing copy hydrates into the existing optional `props` field via the writer-copy unit spec; `content_source` is NOT used on these sections (single-content-authority invariant preserved).
  - `client-gallery` sections declare `content_source` (framing-copy authority, as today) plus a new optional `mediaSource: { kind: "manifest", manifest_path: "<resolved-path>" }`. `mediaSource` is media-assignment metadata akin to the existing `images` field, not a third content authority.
- Extend `dataSource` in both `composition-v1` and `template-composition-v1` schemas with the optional `variant` key.
- Add validator gates to `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`:
  - `CANONICAL_SECTION_DATA_EMPTY` for `client-gallery` `mediaSource` resolving to empty manifest.
  - `CANONICAL_SECTION_LINKS_EMPTY` for `service-area-grid` `dataSource` projection resolving to zero canonical links.
  - HALT on unknown `dataSource.variant`.
- Extend the composition validator to hydrate the writer-copy framing block into the existing `props` field for `dataSource`-bound `service-area-grid` sections.
- Coordinate naming with the live Gate 8 `CANONICAL_DATASET_EMPTY` so the validator surface stays coherent.

### Workstream 5 — Writer-Copy Templates
- Extend `.claude/skills/write-content/kit/templates.md` with per-page-type named subsections for both section types: `client-gallery.eyebrow / .headline / .subhead / .cta` and `service-area-grid.eyebrow / .headline / .subhead / .cta`. Page-type variants: homepage, service-detail, industry-detail, geo-page.
- Extend `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to emit those subsections in the unit-spec output when the IA has the matching page types AND `business_scope ∈ {PLB, SAB}` AND project industry ∈ {`plumbing`, `hvac`, `electrical`, `roofing`} AND the Local-Business Coverage Contract has triggered.
- For `service-area-grid` (a `dataSource`-bound section), the unit-spec emission shape hydrates into the composition entry's `props` field via the composition validator; for `client-gallery` (a `content_source`-bound section), it is emitted in the usual content-section form.
- Add the new subsections to `.claude/skills/write-content/kit/contracts.md` manifest schema if needed.
- Confirm the new subsections flow through `test-content-quality` and the humanizer validator without rule changes.

### Workstream 6 — URL-Transform Variant Ownership (End-to-End)
- Extend the production projection resolver in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` to accept and resolve a `variant` key on `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }`.
- Document the variant vocabulary in `.claude/docs/canonical-data-sources.md` (Production Projection table for supported variants, Extension Points table for reserved ones).
- Initial variant set: `default` (general routes → primary canonical service), per-service-slug variants derived from the IA's service taxonomy. Future variants register through the same projection-config surface.
- Add validator awareness in `design-create-compositions/subroutines/finalize/composition-validator.md` so an unknown variant HALTs with a clear code.
- Extend `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` and the fixture harness to cover variant resolution (pass and fail cases).
- Cross-link from the reference template at `design-create-components/libraries/canonical-sections/service-area-grid.md` to the projection-resolver section in `content-extraction.md`.

### Workstream 7 — Reference Index + LLM Context + Migration + Phase Contracts Row
- Add a row to `.claude/docs/reference-index.md` Skills table for `.claude/skills/design-create-components/libraries/canonical-sections/`.
- Add a Key Rules bullet in `.claude/docs/llm-context.md` naming the Local-Business Coverage Contract and the two canonical sections.
- Add a migration note under the reference templates: how a consumer with hand-rolled gallery/grid sections retires writer-side enumeration fields, deletes the local section component, and adopts the canonical wiring.
- Add the advisory Phase Contracts row to `.claude/workspaces/website/blueprints/local-business-website.md` (Advisory table) with `reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`.
- In the same change that lands `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` and its fixtures, promote the row to the Blocking table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at the verifier.

## Detailed Checklist

### Section Catalog Entries

- [ ] Add `ClientGallery` entry to `.claude/shared/section-catalogs/{plumbing,hvac,electrical,roofing}/sections.json` with `compatible_page_kinds: ["*"]` and `variants: [standard, masonry, featured-tile]`.
- [ ] Add `ServiceAreaGrid` entry to the same four catalogs with `compatible_page_kinds: ["*"]` and `variants: [standard, compact-grid, county-stack]`.
- [ ] Document in `.claude/shared/section-catalogs/README.md` (or create if absent) that `ClientGallery` and `ServiceAreaGrid` are canonical sections bound to reference templates under `design-create-components/libraries/canonical-sections/`, and that the catalog is scoped to the four picker-schema-supported industries.
- [ ] Confirm picker-schema validation still passes against the modified catalogs (`design-pick-from-pool/schemas/section-catalog.schema.json`).
- [ ] Do NOT add `cleaning` or `landscaping` industry folders in this issue.

### Reference Templates

- [ ] Create `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` with: purpose, prop interface (`PhotoManifest = { src, alt, caption?, tags? }[]`), accessibility contract, responsive layout rules with 2x2 featured-tile diagram, hover treatment spec, lazy-loading default, example `pageComposition` entry with `content_source` + `mediaSource`, example writer-copy subsection wiring.
- [ ] Create `.claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md` with: purpose, prop interface (`CountyGroup = { county, cities: { name, url, isFeatured? }[] }[]`), accessibility contract, per-county card pattern, bottom CTA configurability, URL-transform variant explanation cross-linking to `dev-build-astro/subroutines/phases/content-extraction.md`, example `pageComposition` entry with `dataSource.variant` + `props`-hydrated framing copy.
- [ ] Both templates include a "Verifiers" subsection naming the composition-validator HALT codes the section is bound to.
- [ ] Both templates include a "Per-project adaptation" subsection naming what the per-project extraction is expected to vary and what stays canonical.

### Local-Business Coverage Contract

- [ ] Append the Local-Business Coverage Contract section to `.claude/skills/design-create-components/kit/contracts.md`. Table columns: `Trigger | Required Component ID | Taxonomy Category | Reference Template`.
- [ ] HALT code: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`.
- [ ] Update `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` to apply the trigger rule (industry ∈ four supported) and append required components to the gap table when triggered.
- [ ] Update `.claude/skills/design-create-components/subroutines/build/component-construction.md` to honor the new required components when constructing the library.

### Composition Wiring + Validator

- [ ] Extend `composition-v1` section schema in `.claude/skills/design-create-compositions/kit/contracts.md` with the optional `mediaSource` field for `client-gallery` sections; document that `mediaSource` is media-assignment metadata akin to `images`, not a content authority.
- [ ] Extend `dataSource` in `composition-v1` and `template-composition-v1` schemas with the optional `variant` key.
- [ ] Add Gate 9 (Canonical Section Coherence) or extend the live Gate 8 in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` with `CANONICAL_SECTION_DATA_EMPTY`, `CANONICAL_SECTION_LINKS_EMPTY`, and unknown-variant HALT. Reconcile naming with `CANONICAL_DATASET_EMPTY`.
- [ ] Extend the composition validator to hydrate the writer-copy framing block into the existing `props` field for `dataSource`-bound `service-area-grid` sections.
- [ ] Document the validator gates in `kit/contracts.md` and in the composition-validator's subroutine doc.

### Writer-Copy Templates

- [ ] Extend `.claude/skills/write-content/kit/templates.md` with per-page-type writer-copy subsections for both section types. Page-type variants: homepage, service-detail, industry-detail, geo-page.
- [ ] Extend `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to emit the subsections when the IA has the matching page types AND `business_scope ∈ {PLB, SAB}` AND project industry ∈ {`plumbing`, `hvac`, `electrical`, `roofing`} AND the Local-Business Coverage Contract has triggered.
- [ ] Add the new subsections to `.claude/skills/write-content/kit/contracts.md` manifest schema if needed.
- [ ] Confirm the new subsections flow through `test-content-quality` and the humanizer validator without rule changes.

### URL-Transform Variant Ownership

- [ ] Extend `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` projection resolver to accept and resolve a `variant` key on `county-grouped-cities`.
- [ ] Document variant vocabulary in `.claude/docs/canonical-data-sources.md` (Production Projection table for supported variants, Extension Points for reserved ones).
- [ ] Initial variant set: `default`, per-service-slug variants derived from the IA's service taxonomy.
- [ ] Add validator awareness for unknown variants in `design-create-compositions/subroutines/finalize/composition-validator.md` (HALT on unknown variant).
- [ ] Extend `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` and the fixture harness to cover variant resolution (pass and fail cases).
- [ ] Cross-link reference template `service-area-grid.md` to the projection-resolver section.

### Reference Index + LLM Context + Migration + Phase Contracts Row

- [ ] Add a row to `.claude/docs/reference-index.md` Skills table for `.claude/skills/design-create-components/libraries/canonical-sections/`.
- [ ] Add a Key Rules bullet in `.claude/docs/llm-context.md` naming the Local-Business Coverage Contract and the two canonical sections.
- [ ] Add a migration note to one of the reference templates describing: how a consumer with hand-rolled sections retires writer-side enumeration fields, deletes the local section component, and adopts the canonical wiring.
- [ ] Add the advisory Phase Contracts row to `.claude/workspaces/website/blueprints/local-business-website.md` Advisory table with the literal `reason_blocking_not_owned` and `Promotion criterion` strings named in the User Intent Snapshot.
- [ ] In the same change that lands `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, promote the row to the Blocking table with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at the verifier.

### Verification

- [ ] Dry-run a fixture local-business project (PLB, industry `plumbing`) with homepage + one service-detail page + one industry-detail page. Confirm: (a) gap analysis includes both required components, (b) writer copy emits eyebrow/headline/subhead for both sections per page type, (c) compositions wire both sections (with `props`-hydrated framing for the grid, `content_source` + `mediaSource` for the gallery), (d) validator passes, (e) per-project extracted components render with real data.
- [ ] Dry-run a fixture where `dataSource` projection resolves to zero links. Confirm composition validator HALTs with `CANONICAL_SECTION_LINKS_EMPTY`.
- [ ] Dry-run a fixture where `mediaSource` manifest is empty. Confirm composition validator HALTs with `CANONICAL_SECTION_DATA_EMPTY`.
- [ ] Dry-run a fixture with an unknown `dataSource.variant`. Confirm composition validator HALTs cleanly.
- [ ] Dry-run a fixture exercising both `default` and per-service-slug variants. Confirm URL transforms resolve correctly through the projection resolver.
- [ ] Dry-run a fixture without a service-detail or industry-detail page. Confirm the Local-Business Coverage Contract is inert (no false-positive HALT).
- [ ] Dry-run a non-local-business project (B2B). Confirm the Local-Business Coverage Contract is inert.
- [ ] Dry-run a local-business project with an industry outside the picker-schema-supported four. Confirm coverage and writer-copy emission are inert.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the repo root.
- [ ] Run `contracts:verify` with the advisory row in place, and again after promotion to blocking.

### Regression

- [ ] Confirm `ECOMMERCE_COVERAGE_FAILED` still triggers as before for e-commerce pageTypes.
- [ ] Confirm existing section-catalog consumers (`design-pick-from-pool`) still see the same catalog entries plus the new canonical entries without breakage; picker-schema validation passes.
- [ ] Confirm `_navigation-spec.json` production flow unchanged.
- [ ] Confirm the live `local-business-canonical-data-source-coverage` blocking row (PCC-LBW-906) and the live Gate 8 (`CANONICAL_DATASET_EMPTY`) still fire correctly when this issue's additions are layered on.
- [ ] Confirm the `composition-v1` single-content-authority invariant still rejects sections that declare both `content_source` and `dataSource`.

## Acceptance Criteria

- A fresh local-business blueprint run (any of the four picker-schema-supported industries) produces a homepage and per-service-detail / per-industry-detail pages where both canonical sections render with real data.
- The `service-area-grid`'s URL-transform vocabulary is configurable via the projection-resolver `variant` field, end-to-end (resolver, validator, docs, coverage fixtures), not hard-coded.
- Both reference templates document the canonical structure, prop interface, accessibility contract, and verifier bindings.
- Writer copy for both sections is part of the standard `write-content` deliverable for the relevant page types; framing copy on `dataSource`-bound sections hydrates into the composition entry's `props` field, preserving the single-content-authority invariant.
- All validator HALT codes (`LOCAL_BUSINESS_COVERAGE_FAILED`, `CANONICAL_SECTION_DATA_EMPTY`, `CANONICAL_SECTION_LINKS_EMPTY`, unknown-variant HALT) fire on their negative test cases.
- The Local-Business Coverage Contract triggers iff the local-business scope + picker-schema-supported industry + matching page-type preconditions hold.
- `bun run framework:verify` passes.
- `contracts:verify` passes with the advisory row in place, and again after promotion to blocking.
- The new reference templates are reachable from `reference-index.md`.

## Done Means

The merge ships the section-catalog entries (four supported industries), the two reference templates, the Local-Business Coverage Contract with its HALT, the composition validator gates (including unknown-variant HALT), the writer-copy templates with the `props`-hydration shape for `dataSource`-bound sections, the URL-transform `variant` field wired through projection resolver + validator + docs + coverage fixtures, the new advisory Phase Contracts row on the local-business blueprint promoted to blocking in the same change that lands the verifier, and the reference-index + llm-context + migration documentation — and the fixture dry-runs above pass.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — Universal Rules, Prohibited Operations, gap-analysis dispatch.
- `.claude/skills/design-create-components/kit/contracts.md` — gap-analysis schema, E-commerce Coverage Contract precedent.
- `.claude/skills/design-create-components/libraries/component-taxonomy.md` — 10-category taxonomy placement.
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md` — variant-preserving doctrine that constrains the canonical pattern shape.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — where the coverage rule wires in.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — where the canonical components get built per project.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema extension surface; live single-content-authority invariant at lines 68, 176, 296; existing optional `props` field at line 74.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — validator gate surface; live Gate 8.
- `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` — picker industry enum (locked to four).
- `.claude/skills/design-pick-from-pool/kit/quickref.md` — picker scope documentation.
- `.claude/skills/write-content/SKILL.md` — kit/templates.md and prep/extract-unit-specs.md as the writer-copy template surfaces.
- `.claude/skills/write-content/kit/templates.md` — per-page-type writer-copy template surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — per-page-type unit-spec emission surface.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — projection-resolver surface; URL-transform variant work owned end-to-end by this issue.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — live evidence for the existing `local-business-canonical-data-source-coverage` blocking row (PCC-LBW-906).

### Documentation

- `.claude/docs/reference-index.md` — Skills table addition for `libraries/canonical-sections/`.
- `.claude/docs/llm-context.md` — Key Rules bullet for the Local-Business Coverage Contract.
- `.claude/docs/framework-overview.md` — vocabulary anchoring (blueprint, skill, subroutine, deliverable).
- `.claude/docs/canonical-data-sources.md` — live `dataSource` rule, production projection table, extension-points table; URL-transform variant vocabulary to be added by this issue.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — dispatch and subroutine-execution contract; Phase Contracts row enforcement vocabulary.

### Workspaces

- `.claude/workspaces/website/blueprints/local-business-website.md` — Phase Contracts tables (Advisory currently empty; this issue adds and promotes).

### Principles

- `.claude/skills/_principles/principles-design.md` — design quality bar reference.
- `.claude/skills/_principles/principles-dev.md` — Simplicity is Maintainability; weighs against new schema fields when an existing field can carry the load.

### Root Artifacts

- `package.json` — `bun run framework:verify`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `contracts:verify`.

## Doc/Code Tensions

- **Advisory row tense.** The previous brief said the local-business blueprint "currently carries" an advisory Phase Contracts row. The live `.claude/workspaces/website/blueprints/local-business-website.md` Advisory table is empty in this worktree (header row only). Synthesis resolves: implementation must add the row; the row does not yet exist.
- **Sibling dependency.** The previous brief named a hard dependency on `P-draft-canonical-geo-source`. That issue root does not exist in this worktree's `issues/`; the canonical-data-source machinery (`.claude/docs/canonical-data-sources.md`, the `dataSource` field in composition contracts, the `county-grouped-cities` projection, Gate 8, the blocking row PCC-LBW-906) is already merged. Synthesis resolves: depend on the live contract surfaces directly.
- **Picker schema constraint.** The previous brief proposed adding `cleaning` and `landscaping` catalogs if missing. `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` enums `industry` to four values; adding catalogs outside that enum would create schema-invalid data. Synthesis resolves: scope catalog edits to the four supported industries; defer cleaning and landscaping to a separate picker-schema expansion issue.
- **Framing copy + canonical inventory.** The live `composition-v1` schema enforces a single content authority (`content_source` xor `dataSource`). The need for writer-authored framing copy on `dataSource`-bound sections is real. Synthesis resolves: hydrate framing strings into the existing optional `props` field via the writer-copy unit spec; no new `framing_source` authority.
- **Runtime owner vs upkeep gate.** Earlier wording conflated the runtime enforcement owner with the meta-skill upkeep gate. Synthesis resolves: runtime enforcement = `skill-gate-script` evidence at `verify-local-business-coverage.ts`; meta-skill upkeep gate = `meta-update-skill-subroutines` (subroutine/skill-shape upkeep only).

## Addendum Log

- 2026-05-20: Initial planning brief seeded from `issues/P-draft-canonical-local-business-sections.md`. Slug shortened from `canonical-local-business-sections` (4 words) to `canonical-business-sections` (3 words) to match the sibling `canonical-geo-source` slug pattern and the 3-word issue-name rule.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-23: Codex independent planning position written; Claude rebuttal addendum written against Codex's independent position; Codex rebuttal addendum written against Claude's independent position. Planning synthesis pass folded both consultant positions and rebuttals into this rewritten plan. Four real forks resolved: (1) framing copy hydrates into existing `props` field (rejected new `framing_source` authority), (2) catalog scope narrowed to four picker-schema-supported industries (rejected demotion of catalog deliverable), (3) runtime enforcement owner vs meta-skill upkeep gate clarified, (4) URL-transform variant work owned end-to-end by this issue since the sibling canonical-data-source machinery has already merged. Issue root advanced from `P-draft` to `P-synth`.
