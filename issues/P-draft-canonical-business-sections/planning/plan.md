# Planning Brief — Canonical Business Sections

## User Intent Snapshot

**Requested change:** Ship canonical implementations of two near-universal local-business section patterns — a `client-gallery` photo-gallery section and a `service-area-grid` geo-route section — through the framework's existing component-extraction, composition, writer-copy, and verification surfaces, so every future local-business consumer drops them in instead of designing them from scratch.

**Outcome sought:** A fresh local-business blueprint run produces a homepage and per-service-detail / per-industry-detail pages where (a) the client-gallery section renders from a typed photo manifest, with eyebrow + headline + subhead writer copy and an accessible responsive grid with a 2x2 featured-tile pattern, and (b) the service-area-grid section renders per-county cards of filtered cities with page-type-aware URL transforms (e.g., office-cleaning pages link to office-cleaning geo pages, general pages link to commercial-cleaning geo pages), reading from `navigation-spec-v1` per the canonical-geo-source contract.

**Why this matters now:** A real consumer project for a local-business website built both surfaces from scratch — ~200 lines of Astro + Tailwind, 7+ writer-copy JSON variants, and integration changes across 11+ page templates. The seed reports both patterns as obviously canonical for the domain the framework explicitly targets (plumber, cleaner, contractor, landscaper, HVAC). Their absence forces every consumer to reinvent the structure, the visual idiom, the URL-transform logic, and the writer-copy variants — producing variance and breaking the framework's "blueprint" value proposition.

**Constraints and exclusions:**
- Not a new dependency. Both patterns stay pure Astro + Tailwind.
- Not a one-size-fits-all freeze: canonical components must accept enough props to be useful in many projects without breaking the design system.
- Not a full library promotion. Scope is exactly these two patterns; the standard "near-universal patterns for the target domain" is the only addition criterion.
- Not duplicate of canonical-geo-source. That issue defines the `dataSource` projection contract; this issue defines the consumer that uses it.
- Not a per-project flexibility removal. Per-project component flexibility stays — these are canonical patterns layered on top of, not in place of, per-project extraction.

**Decision trigger:** Both consultants agree on (a) what "canonical" means inside the framework's per-project component-extraction model, (b) which framework surfaces carry the canonical patterns (catalog vs reference template vs prebuilt component vs writer template), (c) how the service-area-grid binds to `navigation-spec-v1` through the sibling canonical-geo-source contract, and (d) how the writer-copy variants reach `write-content` without inviting a new per-project authoring task. Then planning synthesis can proceed.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md` carries an advisory row for `development-component-build` / `composition-maps` with `reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Define the canonical patterns for `comp-section-client-gallery` and `comp-section-service-area-grid` in the framework's existing surfaces: section catalog entries, reference templates inside `design-create-components/libraries/`, composition-side wiring contract, and writer-copy unit-spec templates inside `write-content/kit/templates.md`.
- Make `design-create-components`' gap analysis recognize that for local-business industries (`plumbing`, `cleaning`, `hvac`, `electrical`, `roofing`, `landscaping`, and any future SAB/PLB industry) both sections are coverage-required when the IA has the matching surfaces.
- Make `design-create-compositions` aware that the `service-area-grid` section is `dataSource`-bound (consuming `navigation-spec-v1` per the sibling canonical-geo-source contract) and that the `client-gallery` section is photo-manifest-bound.
- Make `write-content` emit per-page-type copy variants (homepage, service-detail, industry-detail, geo-page) for both section types so headline + subhead authoring is part of the standard copy deliverable, not a per-project authoring task.
- Add verifier rules: gallery refuses to render with an empty / unresolved photo manifest; service-area-grid refuses to render when the canonical projection it declares resolves to zero links.
- Add per-project bootstrap so a fresh blueprint run emits the components ready to wire — section-catalog entry recognized, composition slot reserved, writer-copy variant generated.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md` owns the advisory Phase Contracts row for `development-component-build` / `composition-maps`; promotion waits on `owner created by issue P-draft-canonical-business-sections` with `Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`

## Non-Goals

- Not designing every possible local-business section. Hours, Map, ContactBlock, Testimonial, ReviewCard, etc. stay out of scope. Two patterns clear the "near-universal for the target domain" bar; the others either already exist as section-catalog entries with adequate downstream support, or are per-project enough that canonicalizing them would reduce variance value.
- Not changing the per-project variant-preserving aesthetic doctrine. The canonical reference template defines structure, accessibility, and prop interface; the per-project visual treatment still derives from the chosen mockup variant.
- Not consolidating writer copy and canonical data into a single source. Editorial framing (eyebrow, headline, subhead, CTA copy) stays writer-authored; structural data (city list, photo manifest) stays canonical-source-bound.
- Not blocking on `P-draft-canonical-geo-source` for the `client-gallery` half of the work. The gallery half has no nav-spec dependency and can land independently.
- Not introducing a new "shared component library" delivery zone. Canonical patterns ship as catalog entries, reference templates, composition rules, and writer templates inside existing skill folders — not as a parallel deliverable.

## Deliverables

1. **Section catalog entries** for `ClientGallery` and `ServiceAreaGrid` under every local-business industry catalog (`plumbing`, `hvac`, `electrical`, `roofing`, plus net-new `cleaning` and `landscaping` if missing) at `.claude/shared/section-catalogs/<industry>/sections.json`, declaring `compatible_page_kinds` and variant set.
2. **Reference templates** for both sections under `.claude/skills/design-create-components/libraries/canonical-sections/` documenting: the canonical HTML/Tailwind structure, the prop interface (typed input shapes), the accessibility contract (alt text, semantic landmarks, focus states), the responsive layout rules (gallery: 2x2 featured-tile pattern; grid: per-county card grouping), and the lazy-loading defaults.
3. **Composition-side wiring contract** in `.claude/skills/design-create-compositions/kit/contracts.md`: a `service-area-grid` composition section declares `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }` (per sibling canonical-geo-source contract) plus an optional `variant` prop carrying the page-type-aware URL transform; a `client-gallery` composition section declares `mediaSource: { kind: "manifest", manifest_path: "<resolved>" }`.
4. **Writer-copy unit-spec templates** in `.claude/skills/write-content/kit/templates.md` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: per-page-type variants (homepage, service-detail, industry-detail, geo-page) for both section types. Output structure: each variant carries `eyebrow`, `headline`, `subhead`, optional `cta`.
5. **Gap-analysis coverage rule** in `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` (and a sibling `kit/contracts.md` Coverage Contract addition mirroring the existing E-commerce Coverage Contract pattern): for local-business `business_scope` (PLB, SAB) the gap table must include both `comp-section-client-gallery` and `comp-section-service-area-grid` when the IA has a homepage + at least one service-detail or industry-detail page.
6. **Composition-validator gate** in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`: HALT `CANONICAL_SECTION_DATA_EMPTY` when a `client-gallery` section resolves to an empty photo manifest; HALT `CANONICAL_SECTION_LINKS_EMPTY` when a `service-area-grid` section resolves to a canonical projection that produces zero links.
7. **Reference-index** entry pointing at the new reference-templates folder under Skills, plus a one-line bullet in `.claude/docs/llm-context.md` Key Rules.
8. **Migration note** explaining how an existing consumer with hand-rolled gallery/service-area-grid sections retires those and adopts the canonical wiring.

## Inputs Reviewed

- Seed report: `issues/P-draft-canonical-local-business-sections.md` (imported).
- Sibling seed and planning: `issues/P-draft-canonical-geo-source/planning/plan.md` and `planning/CLAUDE.md` — defines the consumer-facing contract `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" }` that this issue's `service-area-grid` consumes.
- `.claude/docs/reference-index.md` — skill, principle, and doc anchor map.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — framework vocabulary anchoring.
- `.claude/skills/design-create-components/SKILL.md` — Universal Rules (Content shape coverage, Navigation coverage, Image independence), Prohibited Operations (Placeholder content, Dropping content shapes), the existing E-commerce Coverage Contract precedent.
- `.claude/skills/design-create-components/kit/contracts.md` — gap-analysis table schema (`comp_id`, `category`, `status`, `source`, `imageEligible`, `pages`, `priority`), `_component-map.json` schema, the E-commerce Coverage Contract HALT pattern (`ECOMMERCE_COVERAGE_FAILED`).
- `.claude/skills/design-create-components/libraries/component-taxonomy.md` — 10-category Atomic Design taxonomy; `client-gallery` fits `data-display` or `layout` (image-grid); `service-area-grid` fits `data-display`.
- `.claude/skills/design-create-compositions/kit/contracts.md` (composition-v1 schema; the sibling issue's planned additive `dataSource` field).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — current gates and the planned Gate 8 (Canonical Source Coherence) from the sibling issue.
- `.claude/skills/write-content/SKILL.md` — kit/templates.md role, kit/contracts.md role, unit-spec extraction flow.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — where per-page-type unit specs are derived from IA + business data.
- `.claude/shared/section-catalogs/plumbing/sections.json` — confirmed: `ServiceArea` and `ServiceGrid` already exist as catalog name entries but no canonical implementation, gallery does not exist as a named entry. Catalogs already exist for `plumbing`, `hvac`, `electrical`, `roofing`.
- `.claude/skills/_principles/principles-design.md` (referenced for design quality bar via reference-index entry).
- `.claude/skills/_principles/principles-dev.md` — "Simplicity is Maintainability"; weighs against pre-building Astro components.

## Findings

1. **The framework's section catalog already names sections but does not ship implementations.** Catalogs at `.claude/shared/section-catalogs/<industry>/sections.json` list `ServiceArea`, `ServiceGrid`, and ~70 other section names with `variants: [standard, split, editorial]`, but the catalog only feeds `design-pick-from-pool` for pool selection. No reference Astro template, no canonical prop shape, no writer-copy template is bound to those names. The seed's "coverage gap" is precisely that: the catalog declares the surface but stops short of canonical implementation guidance.

2. **`design-create-components` is a per-project extraction skill, not a shared-library-shipping skill.** Per its SKILL.md: "Extract reusable design components from a chosen mockup variant." Per its `libraries/aesthetic-doctrine.md` (variant-preserving): per-project visual treatment derives from the chosen mockup. Pre-building Astro components and shipping them as a parallel zone would contradict this doctrine. The right canonical surface here is a **reference template** the per-project extraction can match-and-adapt against, plus a **gap-analysis coverage rule** that ensures the components are always built, plus a **writer-copy template** that ensures the copy variants are always emitted.

3. **There is a clean precedent for "always-build-this-component" coverage rules.** The E-commerce Coverage Contract in `design-create-components/kit/contracts.md` already ships exactly this pattern: a table mapping page-type triggers to required `comp_*` IDs, taxonomy category, and a HALT code (`ECOMMERCE_COVERAGE_FAILED`). Mirroring this for the local-business domain — a Local-Business Coverage Contract triggered when `business_scope ∈ {PLB, SAB}` — is the minimal-divergence canonical mechanism.

4. **The seed's `service-area-grid` is the sibling canonical-geo-source contract's exemplar consumer.** The sibling's `planning/CLAUDE.md` Risk #5 names this issue explicitly and warns: "If this sibling lands first, it will hard-code a parallel pattern." Synthesis sequencing must enforce that the sibling's `dataSource` field and `county-grouped-cities` projection exist before this issue wires the consumer. The sibling has already chosen the right contract; this issue inherits it.

5. **The seed's page-type-aware URL transform is a `variant` prop, not a hard-coded enum.** The seed example: "office cleaning routes link to office-cleaning geo pages while general routes link to commercial-cleaning geo pages." This is a projection-config concern, not a component-source-of-truth concern. The projection layer (declared in the sibling canonical-geo-source contract, resolved by `dev-build-astro`'s content-extraction step) is the right place to host the transform vocabulary. The component just consumes the resolved data.

6. **Writer copy for both sections is the most likely silent-suppression failure mode.** Today, without canonical writer-copy templates, a consumer either (a) hand-authors eyebrow/headline/subhead per page in a per-project way (the seed's "7+ variants"), or (b) leaves them empty and the section renders without headers. Adding per-page-type writer-copy variants to `write-content/kit/templates.md` and `prep/extract-unit-specs.md` closes this gap once for every future consumer.

7. **The gallery's photo manifest belongs in `media_path` plumbing, not in writer copy.** `design-create-components`' optional input `media_path` ("Path to user-provided photos directory") is the right place. The gallery's prop interface is a typed manifest input; the writer-copy template provides only the framing copy. This split mirrors the SEO image-asset contract elsewhere in the framework.

8. **The accessibility + lazy-loading bar belongs in the reference template, not in per-project verification.** Putting alt-text enforcement and lazy-loading defaults in the reference template under `design-create-components/libraries/canonical-sections/` makes them inherited by every per-project extraction. Bolting them on as runtime verifier rules would be brittle and would burden every consumer with regeneration noise.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md` carries an advisory row for `development-component-build` / `composition-maps` with `reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

Four real forks to resolve in synthesis:

1. **What does "canonical" mean for a section in the framework?**
   Option A: A section-catalog name entry only (declarative; downstream skills extract per project).
   Option B: A reference template under `design-create-components/libraries/canonical-sections/` (HTML skeleton + prop interface + accessibility contract) plus a coverage rule that requires the per-project extraction to produce it.
   Option C: A pre-built shared Astro component under a new `.claude/shared/components/` zone that compositions wire to directly, bypassing per-project extraction.
   Recommend **B**: reference template + coverage rule. A respects the per-project model but ships nothing usable to the consumer; C contradicts the variant-preserving aesthetic doctrine; B is the precedent set by the E-commerce Coverage Contract and matches the framework's existing per-project + canonical-coverage split.

2. **Where do the canonical writer-copy variants live?**
   Option A: A new unit-type in `write-content/subroutines/units/` (e.g., `units/canonical-section-copy`).
   Option B: Per-page-type extension to existing unit templates in `kit/templates.md`, emitted as named subsections inside the page output and consumed by composition.
   Option C: A separate `_canonical-copy.json` produced by `prep/extract-unit-specs` and consumed by `design-create-compositions`.
   Recommend **B**: extension to existing unit templates. A inflates the unit-type taxonomy for two sections; C splits writer-copy ownership into two artifacts and is brittle; B keeps copy with its page, lets the existing humanizer/validation flow apply uniformly, and is the smallest shape change.

3. **Where does the coverage rule live, and how is it triggered?**
   Option A: New "Local-Business Coverage Contract" table in `design-create-components/kit/contracts.md` (mirroring the E-commerce table), triggered on `business_scope ∈ {PLB, SAB}` and the presence of homepage + service-detail or industry-detail pages.
   Option B: A general "near-universal section" mechanism that any future canonical section can opt into.
   Option C: Hard-coded into `analysis/gap-analysis` as imperative checks.
   Recommend **A**: mirror the E-commerce precedent. The framework already has the pattern; this issue inherits it. B is premature abstraction (one consumer = one pattern); C splits the canonical-coverage shape across two surfaces.

4. **How does the `service-area-grid`'s URL-transform variant vocabulary stay configurable?**
   Option A: A new `variant` enum on the composition-side `dataSource` declaration (e.g., `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities", variant: "office-cleaning" }`), with the projection layer resolving the per-route URL pattern.
   Option B: Component-prop level URL-transform function passed by the consumer per page.
   Option C: A new sibling projection per variant (e.g., `county-grouped-cities-office-cleaning`).
   Recommend **A**: composition-side `variant` field. B pushes per-project logic back into component code, defeating canonicalization; C explodes the projection vocabulary linearly with variants and pollutes the canonical-geo-source contract. A keeps projection identity stable and parameterizes the URL transform inside the single projection resolver.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Workstreams

### Workstream 1 — Section Catalog Entries
- Add `ClientGallery` to every local-business industry catalog under `.claude/shared/section-catalogs/<industry>/sections.json` (extend existing `plumbing`, `hvac`, `electrical`, `roofing`; add `cleaning` and `landscaping` catalogs if missing — confirm via filesystem inspection during implementation).
- Confirm `ServiceArea` and `ServiceGrid` entries exist in each catalog; the seed's pattern maps onto a refined canonical `ServiceAreaGrid` entry. Decide during implementation whether the canonical name reuses the existing `ServiceArea`/`ServiceGrid` entry or adds a new `ServiceAreaGrid` entry. Default recommendation: add a new `ServiceAreaGrid` entry (semantic clarity: grid-of-counties is structurally distinct from a simple service-area block) and leave the existing entries untouched for backward compatibility.

### Workstream 2 — Reference Templates
- Create `.claude/skills/design-create-components/libraries/canonical-sections/` folder with two reference docs:
  - `client-gallery.md`: prop interface (typed `PhotoManifest[]`), accessibility contract (alt text required, semantic `<figure>` + `<figcaption>`, focus-visible states), responsive layout (mobile single-column, tablet 2-col, desktop 3-col with 2x2 featured-tile pattern), hover treatment, lazy-loading default (`loading="lazy"` on non-first-fold images).
  - `service-area-grid.md`: prop interface (typed `CountyGroup[]` with cities[]), accessibility contract (semantic landmarks, keyboard navigation, descriptive link text), per-county card pattern, bottom CTA configurability.
- Both templates document: the canonical HTML/Tailwind structure with placeholder design tokens, the prop interface, the verifier contracts the section is bound to, and an example pageComposition entry showing how compositions wire it.

### Workstream 3 — Coverage Contract
- Add Local-Business Coverage Contract table in `.claude/skills/design-create-components/kit/contracts.md` mirroring the E-commerce table shape:
  - Trigger: `business_scope ∈ {PLB, SAB}` AND `pages` contains homepage AND at least one of `[service-detail, industry-detail]`.
  - Required: `comp-section-client-gallery` (`data-display`), `comp-section-service-area-grid` (`data-display`).
  - HALT: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated missing comp_ids]`.
- Wire the contract through `analysis/gap-analysis` and `build/component-construction` exactly as `ECOMMERCE_COVERAGE_FAILED` is wired today.

### Workstream 4 — Composition Wiring + Validator
- Extend the composition-v1 section schema in `design-create-compositions/kit/contracts.md`:
  - `service-area-grid` sections declare `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities", variant?: "<page-type-key>" }` per the sibling canonical-geo-source contract. The optional `variant` field selects the URL-transform key inside the projection resolver.
  - `client-gallery` sections declare `mediaSource: { kind: "manifest", manifest_path: "<resolved-path>" }`. This is a new field, mutually exclusive with `content_source` for the same section.
- Add validator gates to `design-create-compositions/subroutines/finalize/composition-validator.md`:
  - `CANONICAL_SECTION_DATA_EMPTY` for `client-gallery` resolving to empty manifest.
  - `CANONICAL_SECTION_LINKS_EMPTY` for `service-area-grid` resolving to zero canonical links.
- Coordinate naming with the sibling canonical-geo-source issue's Gate 8 so the two issues do not collide on HALT-code names.

### Workstream 5 — Writer-Copy Templates
- Extend `.claude/skills/write-content/kit/templates.md` with named subsections per page-type for both section types: `client-gallery.eyebrow / .headline / .subhead / .cta` and `service-area-grid.eyebrow / .headline / .subhead / .cta`. Provide page-type variants for homepage, service-detail, industry-detail, geo-page.
- Extend `subroutines/prep/extract-unit-specs.md` to emit those subsections in the unit spec output when the IA has the matching page types AND `business_scope ∈ {PLB, SAB}`.
- Ensure the writer-copy variants flow through the existing humanizer + paragraph-validation gates unchanged.

### Workstream 6 — URL-Transform Variant Resolution
- Document the `variant` vocabulary inside the canonical-geo-source projection layer (which lives under `dev-build-astro/subroutines/phases/content-extraction.md` per the sibling issue's Workstream 3). This issue contributes the consumer-side declaration; the projection-side resolution belongs to the sibling.
- Define the initial variant set: `default` (general routes → primary canonical service), `<service-slug>` (per-service routes → service-specific canonical pages). Future variants register through the same projection-config surface.

### Workstream 7 — Reference Index + LLM Context + Migration Note
- Add a row to `.claude/docs/reference-index.md` Skills table for `.claude/skills/design-create-components/libraries/canonical-sections/`.
- Add a Key Rules bullet in `.claude/docs/llm-context.md` naming the Local-Business Coverage Contract and the two canonical sections.
- Add a migration note under the reference templates: how a consumer with hand-rolled gallery/grid sections retires writer-side enumeration fields, deletes the local section component, and adopts the canonical wiring.

## Dependencies

- **Hard dependency on `P-draft-canonical-geo-source`**: this issue's `service-area-grid` consumes the sibling's `dataSource` field, `county-grouped-cities` projection, and projection-side `variant` resolution. The sibling must merge first. (This sibling already exists in `issues/P-draft-canonical-geo-source/` in `P-draft` state.)
- **Coordination with sibling on Gate 8 HALT-code naming.** The sibling's planned `CANONICAL_DATASET_EMPTY` and this issue's `CANONICAL_SECTION_DATA_EMPTY` / `CANONICAL_SECTION_LINKS_EMPTY` must not collide. Synthesis should reconcile names so the validator surface is coherent.
- **No schema-version bump.** Both `composition-v1` and `component-map-v1` gain only additive optional fields; backward compatibility preserved.
- **No dependency on `P-draft-nav-rendering-layer`**, but coordinate any shared canonical-data-sources doc additions.

## Detailed Checklist

### Section Catalog Entries

- [ ] Inspect `.claude/shared/section-catalogs/` for existing industry folders. Confirmed today: `plumbing`, `hvac`, `electrical`, `roofing`. Decide whether to add `cleaning` and `landscaping` catalogs or to defer those until a consumer needs them.
- [ ] Add `ClientGallery` entry to each existing local-business industry catalog with `compatible_page_kinds: ["*"]` and `variants: [standard, masonry, featured-tile]` (visual variants matched to the reference template's responsive patterns).
- [ ] Add `ServiceAreaGrid` entry to each existing local-business industry catalog with `compatible_page_kinds: ["*"]` and `variants: [standard, compact-grid, county-stack]`.
- [ ] Document in `.claude/shared/section-catalogs/README.md` (or create if absent) that `ClientGallery` and `ServiceAreaGrid` are canonical sections bound to reference templates under `design-create-components/libraries/canonical-sections/`.

### Reference Templates

- [ ] Create `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` with: purpose, prop interface (TypeScript-style `PhotoManifest = { src, alt, caption?, tags? }[]`), accessibility contract, responsive layout rules with 2x2 featured-tile diagram, hover treatment spec, lazy-loading default, example `pageComposition` entry, example writer-copy subsection wiring.
- [ ] Create `.claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md` with: purpose, prop interface (`CountyGroup = { county, cities: { name, url, isFeatured? }[] }[]`), accessibility contract, per-county card pattern, bottom CTA configurability, URL-transform variant explanation referencing the sibling canonical-geo-source projection layer, example `pageComposition` entry.
- [ ] Both templates include a "Verifiers" subsection naming the composition-validator HALT codes the section is bound to.
- [ ] Both templates include a "Per-project adaptation" subsection naming what the per-project extraction is expected to vary (visual treatment, color tokens, spacing tokens) and what stays canonical (HTML structure, prop interface, accessibility contract, lazy-loading default).

### Coverage Contract

- [ ] Append a Local-Business Coverage Contract section to `.claude/skills/design-create-components/kit/contracts.md` mirroring the E-commerce Coverage Contract shape. Table columns: `Trigger | Required Component ID | Taxonomy Category | Reference Template`.
- [ ] HALT code: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]`.
- [ ] Update `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` to apply the trigger rule and append required components to the gap table when triggered.
- [ ] Update `.claude/skills/design-create-components/subroutines/build/component-construction.md` to honor the new required components when constructing the library.

### Composition Wiring + Validator

- [ ] Extend composition-v1 section schema in `.claude/skills/design-create-compositions/kit/contracts.md` with the optional `mediaSource` field (mutually exclusive with `content_source`) for `client-gallery` sections.
- [ ] Confirm with sibling canonical-geo-source synthesis that the `dataSource` field already supports the optional `variant` key. If not, add it.
- [ ] Add Gate 9 (Canonical Section Coherence) or extend the sibling's Gate 8 in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` with the two new HALT codes (`CANONICAL_SECTION_DATA_EMPTY`, `CANONICAL_SECTION_LINKS_EMPTY`). Reconcile naming with sibling.
- [ ] Document the validator gates in `kit/contracts.md` and in the composition-validator's subroutine doc.

### Writer-Copy Templates

- [ ] Extend `.claude/skills/write-content/kit/templates.md` with per-page-type writer-copy subsections for both section types. Page-type variants: homepage, service-detail, industry-detail, geo-page.
- [ ] Extend `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to emit the subsections when the IA has the matching page types AND `business_scope ∈ {PLB, SAB}` AND the Local-Business Coverage Contract has triggered.
- [ ] Add the new subsections to `.claude/skills/write-content/kit/contracts.md` manifest schema if needed.
- [ ] Confirm the new subsections flow through `test-content-quality` and the humanizer validator without rule changes.

### URL-Transform Variant Resolution

- [ ] Coordinate with sibling canonical-geo-source implementation: document the `variant` vocabulary inside the projection resolver in `dev-build-astro/subroutines/phases/content-extraction.md`.
- [ ] Initial variant set: `default`, per-service-slug variants derived from the IA's service taxonomy.
- [ ] Cross-link from the reference template at `design-create-components/libraries/canonical-sections/service-area-grid.md` to the projection-resolver section in `content-extraction.md`.

### Reference Index + LLM Context + Migration

- [ ] Add a row to `.claude/docs/reference-index.md` Skills table for `.claude/skills/design-create-components/libraries/canonical-sections/`.
- [ ] Add a Key Rules bullet in `.claude/docs/llm-context.md` naming the Local-Business Coverage Contract and the two canonical sections.
- [ ] Add a migration note to one of the reference templates describing: how a consumer with hand-rolled sections retires writer-side enumeration fields, deletes the local section component, and adopts the canonical wiring.

### Verification

- [ ] Dry-run a fixture local-business project (PLB) with homepage + one service-detail page + one industry-detail page. Confirm: (a) gap analysis includes both required components, (b) writer copy emits eyebrow/headline/subhead for both sections per page type, (c) compositions wire both sections, (d) validator passes, (e) per-project extracted components render with real data.
- [ ] Dry-run a fixture where `dataSource` projection resolves to zero links. Confirm composition validator HALTs with `CANONICAL_SECTION_LINKS_EMPTY`.
- [ ] Dry-run a fixture where `mediaSource` manifest is empty. Confirm composition validator HALTs with `CANONICAL_SECTION_DATA_EMPTY`.
- [ ] Dry-run a fixture without a service-detail or industry-detail page. Confirm the Local-Business Coverage Contract is inert (no false-positive HALT).
- [ ] Dry-run a non-local-business project (B2B). Confirm the Local-Business Coverage Contract is inert.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the repo root.

### Regression

- [ ] Confirm `ECOMMERCE_COVERAGE_FAILED` still triggers as before for e-commerce pageTypes.
- [ ] Confirm existing section-catalog consumers (`design-pick-from-pool`) still see the same catalog entries plus the new canonical entries without breakage.
- [ ] Confirm `_navigation-spec.json` production flow unchanged.
- [ ] Confirm sibling canonical-geo-source contract additions still apply cleanly when this issue's additions are layered on.

## Acceptance Criteria

- A fresh local-business blueprint run produces a homepage and per-service-detail / per-industry-detail pages where both canonical sections render with real data.
- The service-area-grid's URL-transform vocabulary is configurable via the projection-resolver `variant` field, not hard-coded.
- Both reference templates document the canonical structure, prop interface, accessibility contract, and verifier bindings.
- Writer copy for both sections is part of the standard `write-content` deliverable for the relevant page types.
- All four validator HALT codes fire on their negative test cases.
- The Local-Business Coverage Contract triggers iff the local-business scope + matching page-type preconditions hold.
- `bun run framework:verify` passes.
- The new reference templates are reachable from `reference-index.md`.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

The merge ships the section-catalog entries, the two reference templates, the Local-Business Coverage Contract with its HALT, the composition validator gates, the writer-copy templates, the projection-resolver `variant` vocabulary (coordinated with sibling canonical-geo-source), and the reference-index + llm-context + migration documentation — and the fixture dry-runs above pass.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`, `development-component-build` / `composition-maps`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — Universal Rules, Prohibited Operations, gap-analysis dispatch.
- `.claude/skills/design-create-components/kit/contracts.md` — gap-analysis schema, E-commerce Coverage Contract precedent.
- `.claude/skills/design-create-components/libraries/component-taxonomy.md` — 10-category taxonomy placement.
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md` — variant-preserving doctrine that constrains the canonical pattern shape.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — where the coverage rule wires in.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — where the canonical components get built per project.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema extension surface.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — validator gate surface.
- `.claude/skills/write-content/SKILL.md` — kit/templates.md and prep/extract-unit-specs.md as the writer-copy template surfaces.
- `.claude/skills/write-content/kit/templates.md` — per-page-type writer-copy template surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — per-page-type unit-spec emission surface.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — projection-resolver surface (owned by sibling canonical-geo-source; this issue contributes consumer-side declaration only).
- `.claude/skills/design-pick-from-pool/` — section-catalog consumer.

### Documentation

- `.claude/docs/reference-index.md` — Skills table addition for `libraries/canonical-sections/`.
- `.claude/docs/llm-context.md` — Key Rules bullet for the Local-Business Coverage Contract.
- `.claude/docs/framework-overview.md` — vocabulary anchoring (blueprint, skill, subroutine, deliverable).
- Sibling planning brief: `issues/P-draft-canonical-geo-source/planning/plan.md`.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — dispatch and subroutine-execution contract for the touched skills.

### Principles

- `.claude/skills/_principles/principles-design.md` — design quality bar reference.
- `.claude/skills/_principles/principles-dev.md` — Simplicity is Maintainability; weighs against pre-built Astro components.

### Root Artifacts

- `package.json` — `bun run framework:verify`, `bun run skills:scan --json`, `bun run hooks:typecheck`.

## Doc/Code Tensions

None observed during the planning grounding pass.

## Addendum Log

- 2026-05-20: Initial planning brief seeded from `issues/P-draft-canonical-local-business-sections.md`. Slug shortened from `canonical-local-business-sections` (4 words) to `canonical-business-sections` (3 words) to match the sibling `canonical-geo-source` slug pattern and the 3-word issue-name rule.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

