# Implementation Plan — Canonical Business Sections

## Inherited Intent Snapshot

**Requested change:** Ship canonical implementations of two near-universal local-business section patterns — `client-gallery` (photo gallery) and `service-area-grid` (geo-route grid) — through the framework's existing section-catalog, component-extraction, composition, writer-copy, projection-resolver, and verification surfaces.

**Execution outcome sought:** A fresh local-business blueprint run produces a homepage and per-service-detail / per-industry-detail pages where both canonical sections render with real data through (a) section-catalog entries declaring the canonical surface (four picker-schema-supported industries only), (b) reference templates capturing prop interface + accessibility contract + responsive layout, (c) a Local-Business Coverage Contract that mirrors the existing E-commerce Coverage Contract precedent, (d) composition-map creation (in `design-create-compositions`) that hydrates writer-owned framing copy into the existing `props` field from the writer-copy unit spec, (e) composition-validator gates that refuse empty manifests, empty link projections, unknown variants, or missing framing props — without mutating composition state, (f) writer-copy templates that emit per-page-type variants, (g) deterministic `projection + variant` dataset identity through `dev-build-astro` with variant proof landed in canonical-data-source / dev-build verification surfaces, and (h) an executable Local-Business coverage verifier gated through the local-business blueprint Phase Contracts row.

**Why this implementation matters now:** Every consumer rebuilds these two patterns from scratch today (~200 lines of Astro + Tailwind, 7+ writer-copy JSON variants, and integration changes across 11+ page templates). Shipping the canonical patterns once recovers that cost across every future consumer and removes the variance that currently breaks the framework's "blueprint" value proposition.

**Constraints and exclusions:**
- Pure Astro + Tailwind; no new dependencies.
- Additive only: no schema-version bumps; `composition-v1` gains optional `mediaSource` and optional `dataSource.variant`. `template-composition-v1` gains optional `dataSource.variant`.
- Per-project variant-preserving aesthetic doctrine stays intact; canonical patterns ship as reference templates, not pre-built Astro components.
- Live canonical-data-source contract surfaces — `.claude/docs/canonical-data-sources.md`, the `dataSource` field in `.claude/skills/design-create-compositions/kit/contracts.md`, the `county-grouped-cities` production projection in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, Gate 8 (`CANONICAL_DATASET_EMPTY`) in the composition-validator, the `local-business-canonical-data-source-coverage` blocking row PCC-LBW-906 on `.claude/workspaces/website/blueprints/local-business-website.md` — are already merged. This issue inherits them directly; no unmerged sibling dependency.
- Single-content-authority invariant preserved (`content_source` xor `dataSource` for `composition-v1`; `content_mapping` xor `dataSource` for `template-composition-v1`). Writer framing copy on `dataSource`-bound sections hydrates into the existing optional `props` field at composition-map creation time inside `design-create-compositions`, not at validation time inside the finalize composition-validator.
- Section-catalog edits limited to four picker-schema-supported industries (`plumbing`, `hvac`, `electrical`, `roofing`); cleaning and landscaping defer to a separate picker-schema expansion issue.
- HALT-code names reconciled with Gate 8's `CANONICAL_DATASET_EMPTY` precedent: `CANONICAL_MEDIA_MANIFEST_EMPTY`, `CANONICAL_LINKS_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_FRAMING_MISSING`. The planning brief's earlier `CANONICAL_SECTION_DATA_EMPTY` / `CANONICAL_SECTION_LINKS_EMPTY` literals are superseded throughout this brief; references retained only in the Addendum Log.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse the E-commerce Coverage Contract pattern, the existing `dataSource` authority model, the existing `props` field, the existing Gate 3 path-safety surface, and the existing skill-boundary split (write-content emits, design-create-compositions maps, finalize validator validates) rather than introducing parallel paths or extending the validator beyond its stated role.

**Execution trigger:** Implementation synthesis is complete (this brief). Seven implementation-level forks resolved. Approval gate: user signs off; issue root advances `I-synth → I-ready`; executor opens the PR.

## Implementation Scope

- **Section catalog entries** for `ClientGallery` and `ServiceAreaGrid` under the four picker-schema-supported industry catalogs at `.claude/shared/section-catalogs/{plumbing,hvac,electrical,roofing}/sections.json`, declaring `compatible_page_kinds` and a `variants` array of objects with the live `{ id, declared_in, default }` shape (NOT the planning checklist's earlier string shorthand).
- **Reference templates** for both sections under `.claude/skills/design-create-components/libraries/canonical-sections/` documenting canonical HTML/Tailwind structure, typed prop interface, accessibility contract, responsive layout rules, lazy-loading defaults, and verifier bindings.
- **Local-Business Coverage Contract** in `.claude/skills/design-create-components/kit/contracts.md`, mirroring the live E-commerce Coverage Contract (marker comment + markdown table + HALT code), wired through `subroutines/analysis/gap-analysis.md` and `subroutines/build/component-construction.md`. HALT: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated missing comp_ids]`.
- **Coverage verifier** `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` mirroring the live `verify-ecommerce-coverage.ts` precedent. Scope: trigger preconditions + required component IDs + inert cases only. Variant proof lives in canonical-data-source / dev-build verification surfaces (see Workstream 6).
- **Composition-v1 schema extension** in `.claude/skills/design-create-compositions/kit/contracts.md`: optional `mediaSource: { kind: "manifest", manifest_path: "<resolved-path>" }` documented as media-assignment metadata (akin to `images`), not a content authority; optional `variant` key on `dataSource` in both `composition-v1` and `template-composition-v1`. Single-content-authority invariant (constraint #13) preserved.
- **Composition-map creation hydration** in the `design-create-compositions` composition-map creation step (NOT the finalize composition-validator): for `dataSource`-bound `service-area-grid` sections, the composition-map creator reads the writer-copy unit spec and places the framing block (`eyebrow`, `headline`, `subhead`, optional `cta`) into the section's `props` field as part of normal composition-map construction. The composition skill is the writer↔composition merge engine; the finalize validator only validates the result.
- **Composition-validator gates** in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 9 (Canonical Section Coherence): `CANONICAL_MEDIA_MANIFEST_EMPTY` (gallery `mediaSource` resolves to empty manifest), `CANONICAL_LINKS_EMPTY` (grid `dataSource` projection resolves to zero links), `CANONICAL_VARIANT_UNKNOWN` (unknown `dataSource.variant`), `CANONICAL_FRAMING_MISSING` (required `props` framing fields absent or malformed on a `dataSource`-bound `service-area-grid` section). All four codes are read-only validator gates; the validator does not mutate composition state.
- **Gate 3 path-safety extension** to scan `mediaSource.manifest_path` alongside `media_path`, `image.media_path`, `images[].media_path`. Define manifest-path resolution rule (project-relative under `/.spec/...`). Add unsafe-path fixtures.
- **Writer-copy unit-spec templates** in `.claude/skills/write-content/kit/templates.md` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: per-page-type framing variants (homepage, service-detail, industry-detail, geo-page) for both section types. Output shape: `eyebrow`, `headline`, `subhead`, optional `cta`. For `client-gallery` (a `content_source`-bound section), emit in the conventional content-section form. For `service-area-grid` (a `dataSource`-bound section), emit a named-prop block keyed by `{ section_id: { props: { eyebrow, headline, subhead, cta? } } }` that the composition skill consumes at composition-map creation.
- **Deterministic `projection + variant` dataset identity** in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` projection resolver. Key shape: `county-grouped-cities` (default) and `county-grouped-cities--<service-slug>` (per-service variant). Generated dataset files: `src/data/shared/county-grouped-cities.json` (default) and `src/data/shared/county-grouped-cities--<service-slug>.json` (per variant). Vocabulary-manifest entries updated to carry the variant key. Variant proof landed across `verify-composition-coverage.js`, `verify-canonical-data-source-fixtures.js`, the `bun run test:canonical-data-sources` suite, and `.claude/docs/canonical-data-sources.md` — NOT in the local-business component coverage verifier.
- **URL-transform variant configuration surface** parsed from the project IA's `_navigation-spec.json` per-service geo URL convention (preferred). If `_navigation-spec.json` does not expose per-service geo URLs cleanly, a new optional `projection_variants` map in the project IA config is the fallback. Decision deferred to Landing 6 execution against the live fixture IA.
- **Local-business blueprint Phase Contracts row.** Advisory row added (currently empty Advisory table in this worktree) and promoted to Blocking in the same final change set that lands `verify-local-business-coverage.ts` and its fixtures. `contracts:verify` must pass against the final state.
- **Reference-index + LLM context + migration note** updates.

## Non-Goals

- Not designing every possible local-business section. Hours, Map, ContactBlock, Testimonial, ReviewCard, etc. stay out of scope.
- Not changing the per-project variant-preserving aesthetic doctrine.
- Not consolidating writer copy and canonical data into a single source.
- Not introducing a new "shared component library" delivery zone.
- Not adding a `framing_source` field. Single-content-authority invariant preserved.
- Not expanding the picker schema. `cleaning` and `landscaping` industries defer to a separate issue.
- Not bumping `composition-v1` or `template-composition-v1` schema versions.
- Not turning the finalize composition-validator into a mutating cross-skill integrator. Hydration belongs in composition-map creation; validation belongs in the finalize gate.
- Not parking variant verification in the Local-Business component coverage verifier. The component coverage verifier proves component coverage; canonical-data-source / dev-build verification surfaces prove dataset identity and reverse-coverage.

## Deliverables

1. Section catalog entries (Workstream 1, Landing 1).
2. Reference templates (Workstream 2, Landing 2).
3. Writer-copy unit-spec templates + extract-unit-specs framing block emission (Workstream 5, Landing 3).
4. Local-Business Coverage Contract + verifier + atomic Phase Contracts row promotion (Workstreams 3 + 7-row, Landing 4).
5. Composition-v1 schema extension (`mediaSource`, `dataSource.variant`) + composition-map hydration + composition-validator Gate 9 + Gate 3 path-safety extension (Workstream 4, Landing 5).
6. URL-transform variant ownership end-to-end with deterministic `projection + variant` dataset identity, across canonical-data-source / dev-build verification surfaces (Workstream 6, Landing 6).
7. Reference-index + LLM context + migration note (Workstream 7-docs, Landing 7).

## Risks

1. **Handoff schema for `business_scope` and `industry`** (`.claude/workflow/skill-shape-contract.md`). The live `verify-ecommerce-coverage.ts` reads only `handoff.inputs.pages[].pageType`. The local-business verifier needs `business_scope` (PLB/SAB/B2B) and project `industry` (plumbing/hvac/electrical/roofing). Treated as a blocking pre-PR audit item below (not a deferred risk).
2. **HALT-code naming collision.** Synthesis adopts `CANONICAL_MEDIA_MANIFEST_EMPTY` / `CANONICAL_LINKS_EMPTY` / `CANONICAL_VARIANT_UNKNOWN` / `CANONICAL_FRAMING_MISSING`. If any of these names already exists in the live composition-validator for a different concept, reconcile before writing — name collision silently changes existing semantics. Mitigation: greppable check during Landing 5 pre-write.
3. **`mediaSource.manifest_path` path-safety drift.** Gate 3 must scan the new field. If Gate 3 extension is missed, the new media lane bypasses an established safety surface. Mitigation: Gate 3 extension is a blocking acceptance criterion for Landing 5.
4. **`projection + variant` dataset identity propagation.** The dev-build coverage script currently keys datasets by `projection` alone (`src/data/shared/${projection}.json`). Adding variant identity requires synchronized updates across `content-extraction.md`, `_vocabulary-manifest.json` emission, `verify-composition-coverage.js`, `verify-canonical-data-source-fixtures.js`, and `.claude/docs/canonical-data-sources.md`. A partial update leaves the framework in an internally inconsistent state. Mitigation: Landing 6 lands all five surfaces in one commit; the canonical-data-source test suite is the gate.
5. **Variant URL-transform configuration surface ambiguity.** Landing 6 deferred the choice between parsing `_navigation-spec.json` (preferred) and introducing a new `projection_variants` IA-config surface (fallback) to execution time. Mitigation: execute Landing 6 against the live fixture IA first; pick (a) unless the navigation spec lacks per-service geo URL cleanliness.
6. **Verify-aggregator registration.** If the framework's verify-aggregator (the runner invoked by `bun run framework:verify`) is not updated, the new verifier file exists on disk but never runs inside the framework gate. Mitigation: aggregator registration is a blocking acceptance criterion for Landing 4.
7. **Reference-template prescriptiveness vs variant doctrine.** Over-specifying HTML structure in the reference templates breaks the variant-preserving aesthetic doctrine. Mitigation: reference templates lead with prop interface + accessibility contract (must-have); responsive layout rules as patterns with rationale (should-have); color/spacing tokens explicitly marked variant-derived (must-vary).
8. **E-commerce coverage regression.** Adding a sibling coverage contract could break the existing `ECOMMERCE_COVERAGE_FAILED` rule. Mitigation: regression fixture exercised inside `bun run framework:verify`; both HALT codes must fire on their respective negative fixtures.

## Ordered Execution Structure

The PR is single-branch and merged once `bun run framework:verify`, `contracts:verify`, the new `verify-local-business-coverage.ts`, and `bun run test:canonical-data-sources` all pass. The commit ordering ensures no intermediate commit leaves the framework with a failing `contracts:verify` or `bun run framework:verify`. The execution divides into one Pre-PR audit gate + seven Landings.

### Pre-PR audit gate (blocking — must complete before Landing 4 lands)

Audit the upstream handoff schema (`.claude/workflow/skill-shape-contract.md` plus the skill that produces the handoff consumed by `design-create-components/subroutines/analysis/gap-analysis.md`) to confirm `business_scope` and `industry` are reachable at the point the verifier consumes the handoff. Three outcomes:

- **Both fields already present.** No precursor edit. Proceed.
- **One field present, one missing.** Add the missing field to the handoff schema as the first commit of Landing 4 (before the verifier). Record the addition in the Addendum Log.
- **Both fields missing.** Add both fields to the handoff schema as the first commit of Landing 4. Record the addition in the Addendum Log.

If the audit surfaces an upstream skill edit that is materially larger than a narrow field-add, fall back to the gallery-first slice (Rollout Notes below) and reassess the audit with a smaller surface area.

### Landing 1 — Section catalog entries (zero-contract change)

- Add `ClientGallery` and `ServiceAreaGrid` entries to `.claude/shared/section-catalogs/{plumbing,hvac,electrical,roofing}/sections.json`.
- Each section: `compatible_page_kinds: ["*"]` and a `variants` array of objects with the live `{ id, declared_in, default }` shape (NOT string shorthand).
- `ClientGallery` variants: `{ id: "standard", declared_in: "shared", default: true }`, `{ id: "masonry", declared_in: "shared", default: false }`, `{ id: "featured-tile", declared_in: "shared", default: false }`.
- `ServiceAreaGrid` variants: `{ id: "standard", declared_in: "shared", default: true }`, `{ id: "compact-grid", declared_in: "shared", default: false }`, `{ id: "county-stack", declared_in: "shared", default: false }`.
- Update or create `.claude/shared/section-catalogs/README.md` documenting the canonical-section binding and the four-industry scope.
- Acceptance: picker-schema validation passes against the modified catalogs; no `cleaning` or `landscaping` folders touched.

### Landing 2 — Reference templates (zero-contract change)

- Create `.claude/skills/design-create-components/libraries/canonical-sections/` folder.
- Write `client-gallery.md`: Purpose; Prop Interface (`type PhotoManifest = Array<{ src: string; alt: string; caption?: string; tags?: string[] }>`); Accessibility Contract (alt-text required, semantic `<figure>` + `<figcaption>`, focus-visible states); Responsive Layout (mobile single-column, tablet 2-col, desktop 3-col with 2x2 featured-tile pattern); Hover Treatment; Lazy-Loading Default (`loading="lazy"` on non-first-fold images); Verifiers (cites `CANONICAL_MEDIA_MANIFEST_EMPTY`); Per-project Adaptation (cites `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`); example `composition-v1` section entry showing `content_source` + `mediaSource`.
- Write `service-area-grid.md`: Purpose; Prop Interface (`type CountyGroup = Array<{ county: string; cities: Array<{ name: string; url: string; isFeatured?: boolean }> }>`); Accessibility Contract (semantic landmarks, keyboard navigation, descriptive link text); Per-County Card Pattern; Bottom CTA Configurability; URL-Transform Variant Explanation cross-linking to the projection-resolver section (Landing 6); Verifiers (cites `CANONICAL_LINKS_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_FRAMING_MISSING`); Per-project Adaptation; example `composition-v1` section entry showing `dataSource.variant` + `props`-hydrated framing.
- Both templates: lead with prop interface + accessibility contract (must-have); responsive layout as patterns with rationale (should-have); color/spacing tokens explicitly marked variant-derived (must-vary).

### Landing 3 — Writer-copy templates + extract-unit-specs framing emission

- Extend `.claude/skills/write-content/kit/templates.md` with two named subsections (`client-gallery`, `service-area-grid`). Each carries per-page-type variants (`homepage`, `service-detail`, `industry-detail`, `geo-page`) emitting `eyebrow`, `headline`, `subhead`, optional `cta`.
- Extend `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to emit the framing block.
  - For `client-gallery` (a `content_source`-bound section): emit framing in the conventional content-section form.
  - For `service-area-grid` (a `dataSource`-bound section): emit a named-prop block keyed by `{ section_id: { props: { eyebrow, headline, subhead, cta? } } }` when the trigger preconditions hold (`business_scope ∈ {PLB, SAB}` AND project industry ∈ {plumbing, hvac, electrical, roofing} AND IA carries matching page types AND Local-Business Coverage Contract has triggered).
- Edit `.claude/skills/write-content/kit/contracts.md` manifest schema only if its current shape does not already permit unknown keys.
- Confirm `test-content-quality` and the humanizer validator flow through unchanged.
- **Note:** Landing 3 emits the framing block. Hydration into the composition section's `props` field happens in Landing 5 inside `design-create-compositions` (NOT in the finalize validator).

### Landing 4 — Local-Business Coverage Contract + verifier + Phase Contracts row promotion (atomic PR final-state)

This PR change set lands as a coherent unit. Within the PR, commits may be split for git-history clarity, but the final PR state must pass `contracts:verify` against the Blocking-row state with the verifier evidence file on disk.

**4a. Append the Local-Business Coverage Contract section to `.claude/skills/design-create-components/kit/contracts.md`** directly under the E-commerce Coverage Contract section. Include the marker comment, table, and HALT-code definition:

```
<!-- verifier-contract: column-order Business Scope Trigger | Industry Trigger | Page Type Trigger | Required Component ID | Taxonomy Category | Reference Template -->
| Business Scope Trigger | Industry Trigger | Page Type Trigger | Required Component ID | Taxonomy Category | Reference Template |
| --- | --- | --- | --- | --- | --- |
| PLB\|SAB | plumbing\|hvac\|electrical\|roofing | homepage AND (service-detail OR industry-detail) | comp-section-client-gallery | data-display | libraries/canonical-sections/client-gallery.md |
| PLB\|SAB | plumbing\|hvac\|electrical\|roofing | homepage AND (service-detail OR industry-detail) | comp-section-service-area-grid | data-display | libraries/canonical-sections/service-area-grid.md |
```

HALT: `LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated missing comp_ids]`. Wire through `subroutines/analysis/gap-analysis.md` and `subroutines/build/component-construction.md` mirroring `ECOMMERCE_COVERAGE_FAILED`.

**4b. Land `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`** mirroring `verify-ecommerce-coverage.ts`:
- Marker-comment parser pulling `<!-- verifier-contract: column-order ... -->` out of `kit/contracts.md`.
- Markdown table parser (reuse `splitMarkdownRow`-style helper from e-commerce; copy is acceptable on first landing — a shared-helper DRY pass is a follow-up after two coverage verifiers exist).
- Handoff input shape: reads `handoff.inputs.business_scope`, `handoff.inputs.industry`, and `handoff.inputs.pages[].pageType`.
- Fixture pairs under `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/`:
  - `plb-plumbing-positive` — PLB + plumbing + homepage + service-detail → both `comp-section-*` IDs required
  - `plb-plumbing-negative-no-detail` — PLB + plumbing + homepage only → empty required list
  - `plb-cleaning-negative-industry` — PLB + cleaning + homepage + service-detail → empty required list (industry outside the four)
  - `b2b-negative-scope` — B2B + plumbing + homepage + service-detail → empty required list (scope mismatch)
- `assertArrayEquals` harness; final `console.log` summary line — identical pattern to e-commerce.
- **Scope:** trigger preconditions + required component IDs + inert cases only. Variant pass/fail fixtures land in Landing 6 inside canonical-data-source / dev-build verification surfaces, not here.
- Register the script in the framework's verify-aggregator so `bun run framework:verify` invokes it.

**4c. Add the advisory Phase Contracts row to `.claude/workspaces/website/blueprints/local-business-website.md` Advisory table, then promote it to a Blocking row in the same PR final state.**
- Advisory row: `reason_blocking_not_owned: owner created by issue P-draft-canonical-business-sections. Promotion criterion: Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates.`
- Blocking row literals: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`.
- Final state: row sits on the Blocking table; not on Advisory.
- `contracts:verify` must pass against the final state (evidence file on disk; no malformed-row codes fire).

### Landing 5 — Composition-v1 schema extension + composition-map hydration + validator Gate 9 + Gate 3 path-safety extension

**5a. Extend `.claude/skills/design-create-compositions/kit/contracts.md`:**
- Add optional `mediaSource` field documentation under Optional Fields (per section), adjacent to existing `images` documentation. State explicitly: media-assignment metadata akin to `images`, not a third content authority. Shape: `mediaSource: { kind: "manifest", manifest_path: "<resolved-path>" }`. Manifest-path resolution rule: project-relative paths rooted at `/.spec/...`; absolute filesystem paths and external URLs forbidden.
- Add optional `variant` key under the existing `dataSource` field. Shape: `dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities", variant?: "<page-type-key>" }`. Apply to both `composition-v1` and `template-composition-v1`.
- Constraint #13 (single-content-authority) unchanged — `mediaSource` is not a content authority.

**5b. Composition-map creation hydration in `design-create-compositions`.** During composition-map construction (the composition skill's main authoring step, NOT the finalize validator), for each `dataSource`-bound `service-area-grid` section:
- Read the writer-copy unit-spec output (the named-prop block keyed by `section_id`).
- Place `unit_spec.{section_id}.props.{eyebrow, headline, subhead, cta?}` into the section's `props` field as part of the composition-map JSON written to disk.
- If the unit-spec block is absent at composition-map creation time, the composition skill emits the composition-map with no `props` and the finalize validator HALTs in Landing 5c. The composition-map creator does not synthesize fallback framing copy.
- Identify the existing handoff field that names the unit-spec path (or the existing convention for locating it). If no such field exists, this is a blocking item: surface it during Landing 5b pre-write and add the narrow field-add inside the composition skill's handoff schema in the same commit.

**5c. Composition-validator Gate 9 (Canonical Section Coherence) in `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`.** Place immediately after Gate 8. The validator is read-only — it inspects composition-map state and emits HALTs; it does not mutate. Four HALT codes:
- `CANONICAL_MEDIA_MANIFEST_EMPTY: [section_id]` — `client-gallery` `mediaSource` resolves to an empty photo manifest.
- `CANONICAL_LINKS_EMPTY: [section_id]` — `service-area-grid` `dataSource` projection resolves to zero links.
- `CANONICAL_VARIANT_UNKNOWN: [section_id, variant_value]` — `dataSource.variant` not in the production variant set declared in `.claude/docs/canonical-data-sources.md`.
- `CANONICAL_FRAMING_MISSING: [section_id, missing_field_list]` — required `props` framing fields absent or malformed on a `dataSource`-bound `service-area-grid` section.

Update the validation report template in the subroutine to add a `## Canonical Section Coherence` block alongside `## Canonical Source Coherence`.

Pre-write greppable check: confirm none of the four HALT-code names already exist in the live validator surface with a different meaning.

**5d. Extend Gate 3 path-safety** to scan `mediaSource.manifest_path` alongside the existing `media_path`, `image.media_path`, `images[].media_path`. Apply the same safety checks (no `../`, no external URLs, no `data:`, no `javascript:`). Add fixtures for unsafe `mediaSource.manifest_path` values that trigger Gate 3 HALTs.

### Landing 6 — URL-transform variant ownership end-to-end (deterministic dataset identity)

**6a. Extend `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` projection resolver** to accept and resolve a `variant` key on `county-grouped-cities`:
- Default variant (`variant` absent or literally `default`): generates `src/data/shared/county-grouped-cities.json` (existing behavior preserved).
- Per-service-slug variant (`variant: "<service-slug>"`): generates `src/data/shared/county-grouped-cities--<service-slug>.json` with URLs rewritten per the IA's per-service geo-page convention.
- Variant URL-rewrite configuration: parse per-service geo URLs from `_navigation-spec.json` (preferred); fall back to a new optional `projection_variants` map in the project IA config if `_navigation-spec.json` does not expose per-service geo URLs cleanly. Decision made at Landing 6 execution time against the live fixture IA.

**6b. Vocabulary-manifest emission.** Update `_vocabulary-manifest.json` emission so each canonical dataset entry carries its `(projection, variant)` key pair, not just `projection`. Default variant keys as `{ projection: "county-grouped-cities", variant: "default" }`; per-service variants as `{ projection: "county-grouped-cities", variant: "<service-slug>" }`.

**6c. Reverse-coverage extension.** Update `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` to read `dataSource.variant` from compositions and verify the corresponding `src/data/shared/county-grouped-cities--<variant>.json` exists. Existing PCC-LBW-906 reverse-coverage behavior preserved for default-variant compositions.

**6d. Canonical-data-source fixture coverage.** Extend `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (and the `bun run test:canonical-data-sources` suite) with three fixture pairs:
- `variant-default-positive` — `dataSource: { ..., variant: "default" }` resolves to `county-grouped-cities.json` with projection URLs unchanged.
- `variant-service-slug-positive` — `dataSource: { ..., variant: "plumbing" }` resolves to `county-grouped-cities--plumbing.json` with URLs rewritten per IA convention.
- `variant-unknown-negative` — `dataSource: { ..., variant: "nonexistent" }` triggers `CANONICAL_VARIANT_UNKNOWN` at the composition-validator (Landing 5c) AND fails dev-build reverse-coverage (Landing 6c).

**6e. Documentation.** Document variant vocabulary in `.claude/docs/canonical-data-sources.md`:
- Production Projection table: add a `variant` column showing the supported variants (`default`, `<service-slug>`).
- Extension Points table: add `<service-slug>` as a reserved-but-extensible variant slot.

**6f. Cross-link** from `client-gallery.md` and `service-area-grid.md` reference templates back to the projection-resolver section in `content-extraction.md`.

**Important scope boundary:** `verify-local-business-coverage.ts` (Landing 4b) is NOT extended with variant fixtures. Variant pass/fail proof lives in the canonical-data-source / dev-build verification surfaces (6c, 6d) and in the composition-validator (5c). The component-coverage verifier proves component coverage; canonical-data-source / dev-build verifiers prove dataset identity and reverse-coverage.

### Landing 7 — Reference index + LLM context + migration note (pure docs)

- Add a row to `.claude/docs/reference-index.md` Skills table for `.claude/skills/design-create-components/libraries/canonical-sections/`.
- Add a Key Rules bullet in `.claude/docs/llm-context.md` naming the Local-Business Coverage Contract and the two canonical sections.
- Add a migration-note subsection at the bottom of `client-gallery.md` (or a sibling file `migration-from-hand-rolled.md` under `libraries/canonical-sections/`) describing how a consumer with hand-rolled gallery/grid sections retires writer-side enumeration fields, deletes the local section component, and adopts the canonical wiring. Include explicit guidance for migrating existing compositions: drop `content_source` city/photo enumeration, add `dataSource: { ..., variant: "default" }` (or a service-slug variant), regenerate writer copy so the framing block lands in unit spec.

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-canonical-business-sections
- Summary: Contract review found no blocking findings. The latest C-fix repair and prior repair items are verified by targeted gates and the full `framework:verify` aggregate.

### Fix Checklist

- [x] No blocking contract findings remain after Codex review.
- [x] Align the `mediaSource.manifest_path` path-safety contract across validator docs and executable fixture checks.
  - [x] Update `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` so the broad Gate 3 `/public/` allowance does not apply to `mediaSource.manifest_path`, or explicitly split the general media-path rule from the manifest-specific `/.spec/...` rule.
  - [x] Update `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` so `mediaSource.manifest_path` values outside `/.spec/...` halt with `PATH_SAFETY`.
  - [x] Add or extend a canonical-section-coherence negative fixture proving `/public/...` manifest paths halt, then rerun `bun run test:canonical-section-coherence`.
- [x] Prior C-fix repairs remain covered: `ServiceAreaGrid`/`county-grouped-cities` use `label`/`href`, and the external-URL unsafe manifest fixture is wired.

### Advisory observations (non-blocking, surfaced by Claude review pass)

The five items below were captured by an independent Claude check pass that ran in parallel with the Codex check pass. They do not gate merge but are worth folding into the same fix cycle if cheap.

- [x] (Optional, low) `extract-unit-specs.md` Step 2.6c gates on `business.type ∈ {PLB, SAB}` while `gap-analysis.md` Step 3.7 and `verify-local-business-coverage.ts` gate on `business_scope`. Both expressions name the same source value via two different field paths; consider one cross-reference line documenting the equivalence to harden against future handoff-projection drift.
- [x] (Optional, low) `verify-canonical-section-coherence-fixtures.js` declares each fixture's `productionVariants` inline rather than parsing the production vocabulary from `canonical-data-sources.md`. Consider parsing the doc once so a fixture cannot drift from the documented variant set.
- [x] (Optional, cosmetic) `content-extraction.md` Step 2.6 prose flipped one em-dash (`—`) to a double-hyphen (`--`); Windows editor save artifact. Restore em-dash on next touch.
- (Optional, traceability) Phase Contracts row landed directly on the Blocking table without an intermediate Advisory→Blocking commit. Final-state contract is honored; plan's "final state" wording explicitly permits this; flagging for awareness only.
- (Out of scope) `legacy-full-snapshots/dev-build-astro.txt` gains a "Canonical Projection Outputs" block that already exists in `dev-build-astro/libraries/content-separation-patterns.md`. Appears to be an unrelated snapshot-drift fix opportunistically included; no blocking concern.

## Regression Checklist

- [x] E-commerce Coverage Contract still triggers correctly for FUNCTIONAL cart and FUNCTIONAL checkout pageTypes (run the e-commerce fixture pair).
- [x] `_navigation-spec.json` production flow produces the same output for an unchanged fixture IA.
- [x] Existing `design-pick-from-pool` catalog selection still matches the four-industry enum without errors against the modified catalogs.
- [x] Live `local-business-canonical-data-source-coverage` blocking row (PCC-LBW-906) and live Gate 8 (`CANONICAL_DATASET_EMPTY`) still fire correctly when layered with this issue's additions.
- [x] `composition-v1` single-content-authority invariant (constraint #13) still rejects sections that declare both `content_source` and `dataSource`.
- [x] `composition-v1` `images: Array<{ slot, media_path }>` slot-uniqueness (constraint #9) still enforced.
- [x] `bun run hooks:typecheck` passes on `verify-local-business-coverage.ts`.
- [x] `bun run skills:scan --json` passes.

## Verification path (final commit before merge)

- [x] Dry-run a fixture local-business project (PLB, industry `plumbing`) with homepage + one service-detail page + one industry-detail page. Confirm: (a) gap analysis includes both `comp-section-*` IDs; (b) writer copy emits framing for both sections per page type; (c) compositions wire both sections (gallery with `content_source` + `mediaSource`, grid with `dataSource.variant` + `props`-hydrated framing); (d) composition-validator passes Gate 9; (e) per-project extracted components render with real data.
- [x] Dry-run a fixture where `dataSource` projection resolves to zero links. Confirm Gate 9 HALTs with `CANONICAL_LINKS_EMPTY`.
- [x] Dry-run a fixture where `mediaSource` manifest is empty. Confirm Gate 9 HALTs with `CANONICAL_MEDIA_MANIFEST_EMPTY`.
- [x] Dry-run a fixture with an unknown `dataSource.variant`. Confirm Gate 9 HALTs with `CANONICAL_VARIANT_UNKNOWN` AND dev-build reverse-coverage fails for the missing `county-grouped-cities--<variant>.json`.
- [x] Dry-run a fixture exercising both `default` and per-service-slug variants. Confirm projection resolver generates both dataset files; vocabulary manifest carries both `(projection, variant)` pairs.
- [x] Dry-run a fixture exercising `mediaSource.manifest_path` with an unsafe path (`../escape`, external URL). Confirm Gate 3 HALTs.
- [x] Dry-run a fixture where the writer-copy unit spec is missing the `service-area-grid` framing block. Confirm Gate 9 HALTs with `CANONICAL_FRAMING_MISSING` (because composition-map creation produced no `props`, the validator sees the absence).
- [x] Dry-run a fixture without service-detail or industry-detail pages. Confirm Local-Business Coverage Contract is inert (no false-positive HALT).
- [x] Dry-run a non-local-business project (B2B). Confirm Local-Business Coverage Contract is inert.
- [x] Dry-run a local-business project with an industry outside the four (e.g., `cleaning`). Confirm Local-Business Coverage Contract is inert and writer-copy emission is inert.
- [x] Run `bun run framework:verify`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run test:canonical-data-sources`, `contracts:verify` (against final Blocking-row state). All pass.
- [x] Confirm the new `verify-local-business-coverage.ts` is invoked by `bun run framework:verify` (verify-aggregator registration check).

## Rollout Notes

- Single-PR merge after planning approval. No staged release — the canonical bundle ships in one PR.
- Phase Contracts row promotion happens within the merge commit; downstream consumers of `contracts:verify` see the Blocking row immediately on merge.
- **Gallery-first slice (fallback only).** The planning synthesis authorized a gallery-first slice as an implementation-time sequencing aid if execution complexity demands it. The implementation synthesis preserves this fallback under three trigger conditions:
  - Pre-PR audit gate discovers `business_scope` / `industry` requires a non-trivial upstream skill edit (Risk 1 escalates).
  - Landing 5 HALT-code collision check surfaces a name collision (Risk 2 escalates).
  - Landing 6 projection-resolver edit touches the `dev-build-astro/subroutines/phases/content-extraction.md` hot path in a way that breaks an adjacent regression fixture (Risk 4 escalates).

  If any one fires, fall back to: PR #1 ships Landings 1, 2 (gallery template only), 3 (gallery writer copy only), 4 (LBCC single-row variant for gallery + verifier + Phase Contracts row promotion), and 5a/5d (`mediaSource` schema + Gate 3 path-safety). PR #2 ships the grid half of Landings 2 and 3, the grid half of 4 (LBCC second row), Landings 5b/5c (composition-map hydration + Gate 9), Landing 6 (URL-transform variant work), and Landing 7. The atomicity property still holds within each PR.
- The new `CANONICAL_FRAMING_MISSING` HALT will surface for any existing local-business project that has a `service-area-grid`-style composition but no writer-copy unit-spec framing block. Such consumers must regenerate writer copy. Landing 7 migration note covers this.

## Done Means

The merge ships:

1. Section-catalog entries for `ClientGallery` and `ServiceAreaGrid` across the four picker-schema-supported industry catalogs (object-shaped variants, not string shorthand).
2. Two reference templates under `.claude/skills/design-create-components/libraries/canonical-sections/`.
3. Local-Business Coverage Contract (table + HALT code + gap-analysis + component-construction wiring) in `.claude/skills/design-create-components/kit/contracts.md`.
4. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` with four fixture pairs covering trigger preconditions + required component IDs + inert cases, registered in the verify-aggregator.
5. Composition-v1 schema extension (`mediaSource` field + `dataSource.variant` key) with single-content-authority invariant preserved.
6. Composition-map creation hydration in `design-create-compositions` that places writer-owned framing into `props` for `dataSource`-bound `service-area-grid` sections.
7. Composition-validator Gate 9 (Canonical Section Coherence) with four read-only HALT codes (`CANONICAL_MEDIA_MANIFEST_EMPTY`, `CANONICAL_LINKS_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_FRAMING_MISSING`).
8. Gate 3 path-safety extended to scan `mediaSource.manifest_path`.
9. Writer-copy unit-spec templates emitting per-page-type framing for both section types (conventional content-section form for gallery; named-prop block for grid).
10. Deterministic `projection + variant` dataset identity across `content-extraction.md`, `_vocabulary-manifest.json`, `verify-composition-coverage.js`, `verify-canonical-data-source-fixtures.js`, and `.claude/docs/canonical-data-sources.md`. Variant fixtures land in canonical-data-source / dev-build verification, NOT in the component coverage verifier.
11. Local-business blueprint Phase Contracts row: advisory added + promoted to Blocking in the same PR final state with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`.
12. `.claude/docs/reference-index.md` and `.claude/docs/llm-context.md` updates plus migration note for consumers with hand-rolled gallery/grid sections.

All fixture dry-runs pass; `bun run framework:verify`, `bun run test:canonical-data-sources`, and `contracts:verify` all pass.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — Universal Rules, Prohibited Operations, gap-analysis dispatch.
- `.claude/skills/design-create-components/kit/contracts.md` — gap-analysis schema, E-commerce Coverage Contract precedent at lines 74-104.
- `.claude/skills/design-create-components/libraries/component-taxonomy.md` — 10-category taxonomy placement (both sections fit `data-display`).
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md` — variant-preserving doctrine constraining the canonical pattern shape.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — coverage rule wiring point.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — per-project component construction.
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` — verifier blueprint to mirror.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema extension surface; single-content-authority invariant at lines 68, 176, constraint #13 at line 296; existing optional `props` field at line 74; existing `images: Array<{ slot, media_path }>` field at lines 38-41, 75; constraint #9 enforcing slot-uniqueness at line 292; existing `dataSource` field at line 72.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — validator gate surface; live Gate 3 path-safety at line 72; live Gate 8 (`CANONICAL_DATASET_EMPTY`); Gate 4 step 8 enforcing slot uniqueness for `images`.
- `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` — picker `industry` enum locked to four values.
- `.claude/skills/design-pick-from-pool/kit/quickref.md` — picker four-industry scope documentation.
- `.claude/skills/write-content/SKILL.md` — kit/templates.md and prep/extract-unit-specs.md roles.
- `.claude/skills/write-content/kit/templates.md` — per-page-type writer-copy template surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — per-page-type unit-spec emission surface.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — projection-resolver surface; URL-transform variant ownership end-to-end target.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — live evidence for PCC-LBW-906; extend for variant-keyed reverse-coverage.
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — variant fixture lane.

### Documentation

- `.claude/docs/reference-index.md` — Skills table addition for `libraries/canonical-sections/`.
- `.claude/docs/llm-context.md` — Key Rules bullet for the Local-Business Coverage Contract.
- `.claude/docs/framework-overview.md` — framework vocabulary (skill, subroutine, handoff, deliverable, blueprint, workspace).
- `.claude/docs/canonical-data-sources.md` — live `dataSource` rule; Production Projection table; Extension Points table; URL-transform variant vocabulary to add.
- `.claude/docs/validation.md` — skill-gate-script accepted validation layer.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — dispatch and subroutine-execution contract; Phase Contracts row enforcement vocabulary; handoff schema surface for `business_scope` / `industry` audit.

### Workspaces

- `.claude/workspaces/website/blueprints/local-business-website.md` — Phase Contracts tables (Advisory currently empty; this issue adds and promotes).

### Principles

- `.claude/skills/_principles/principles-design.md` — design quality bar reference.
- `.claude/skills/_principles/principles-dev.md` — Simplicity is Maintainability; weighs against new schema fields and against expanding the validator's role.

### Root Artifacts

- `package.json` — `bun run framework:verify`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run test:canonical-data-sources`, `contracts:verify`.

## Doc/Code Tensions

- **HALT-code naming reconciliation.** Planning brief Deliverable 5 / Deliverable 6 (Workstream 4 checklist) listed `CANONICAL_SECTION_DATA_EMPTY` and `CANONICAL_SECTION_LINKS_EMPTY` and also said "Reconcile naming with the live Gate 8 `CANONICAL_DATASET_EMPTY`." Implementation synthesis exercised that authorization and reconciled to `CANONICAL_MEDIA_MANIFEST_EMPTY`, `CANONICAL_LINKS_EMPTY`, `CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_FRAMING_MISSING`. Resolution: implementation brief (this document) and any downstream artifact (reference templates, validator docs, fixtures, acceptance criteria) use the reconciled names throughout. Planning brief's earlier literals are stale and superseded; the Addendum Log captures the transition.
- **Props-hydration responsibility.** Planning brief Deliverable 4 described writer-copy "hydrates into the composition entry's `props` field via the composition validator" — wording that places hydration inside the finalize validator. Implementation synthesis resolved this against the skill-boundary intent (`.claude/workflow/skill-shape-contract.md`): hydration belongs in `design-create-compositions` composition-map creation (the composition skill is the writer↔composition merge engine); the finalize validator only validates the result. Resolution: Landing 5b places hydration in composition-map creation; Landing 5c keeps the validator read-only.
- **Variant verification lane.** Planning brief Deliverable 7 and Workstream 6 said `verify-local-business-coverage.ts` would cover variant resolution (pass and fail cases). Implementation synthesis resolved this against the existing verifier ownership boundaries (`.claude/docs/validation.md`): `verify-local-business-coverage.ts` covers component coverage (trigger preconditions, required component IDs, inert cases); variant pass/fail lives in canonical-data-source / dev-build verification surfaces (`verify-composition-coverage.js`, `verify-canonical-data-source-fixtures.js`, `bun run test:canonical-data-sources`). Resolution: Landing 4b explicitly excludes variant fixtures; Landing 6 lands them in the canonical-data-source surfaces.
- **`mediaSource` path-safety coverage.** Planning brief named `mediaSource` as new media-assignment metadata akin to `images` without explicitly extending Gate 3 path-safety to the new field. Implementation synthesis resolved this against the live Gate 3 surface (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` line 72): Landing 5d extends Gate 3 to scan `mediaSource.manifest_path` and adds unsafe-path fixtures.
- **`projection + variant` dataset identity.** Planning brief Workstream 6 named the `variant` field but did not specify the dataset-identity scheme. The live dev-build coverage script keys datasets by `projection` alone (`src/data/shared/${projection}.json`). Implementation synthesis resolved this against the live coverage script surface: Landing 6 adopts deterministic `(projection, variant)` keying with per-variant dataset files (`county-grouped-cities--<service-slug>.json`); vocabulary-manifest entries carry the variant key; `verify-composition-coverage.js` and `verify-canonical-data-source-fixtures.js` extended in lockstep.
- **Pre-PR handoff audit elevation.** Claude's independent position framed `business_scope` / `industry` handoff schema reachability as a deferred risk. Implementation synthesis resolved this against execution-flow reality: the verifier cannot read fields the upstream handoff does not provide; the audit is a blocking pre-PR gate, not a risk note. Resolution: pre-PR audit gate at the top of Ordered Execution Structure.
- **Phase Contracts row atomicity precision.** Claude's independent position required "every intermediate commit must pass `contracts:verify`." Codex correctly pointed out that the durable framework requirement is `contracts:verify` against the final PR state (advisory + Blocking landed in the same final change set with evidence on disk), not per-commit. Resolution: this brief mandates final-PR-state atomicity, not per-commit.
- **Catalog variant object shape.** Planning brief Workstream 1 / Detailed Checklist used string shorthand (`variants: [standard, masonry, featured-tile]`); live catalogs require objects (`{ id, declared_in, default }`). Resolution: Landing 1 explicitly uses object shape; planning checklist literal is stale and the implementation brief overrides.

## Addendum Log

- 2026-05-23: Independent Claude (Opus 4.7) re-check pass converges with the parallel Codex review and confirms `D-merge` is correct. Verified live surfaces: `kit/contracts.md` line 73 holds `/.spec/...`-only contract for `mediaSource.manifest_path`; `composition-validator.md` line 81 keeps the general `media_path`/`image.media_path`/`images[].media_path` rule admitting `/.spec/` or `/public/`, while line 82 narrows `mediaSource.manifest_path` to `/.spec/` only; Gate 4 step 10 at line 98 mirrors the `/.spec/`-only shape; `verify-canonical-section-coherence-fixtures.js` line 61 enforces the `/.spec/`-only check in code; `unsafe-manifest-public-path-negative.json` exercises the `/public/...` negative case end-to-end. Verified plan-cited evidence surfaces: `reference-index.md` line 43 carries the `libraries/canonical-sections/` row; `llm-context.md` line 61 carries the Local-Business Coverage Contract Key Rule; `local-business-website.md` line 1102 carries PCC-LBW-907 on the Blocking table with `skill-gate-script` / `skill-gate-script` literals and evidence pointing at `verify-local-business-coverage.ts`. Targeted gates pass: `bun run test:canonical-section-coherence` (PASS), `bun run test:local-business-coverage` (2 positive components, 0 inert components), `bun run test:canonical-data-sources` (PASS), `bun run contracts:verify` (ok; only pre-existing unrelated `test-audit-backlink-portfolio` outputs_written warnings). Issue-folder state synced: this pass staged main checkout's `C-fix-` → `C-ready-` rename to match its filesystem, then advanced main from `C-ready-` to `D-merge-` to match the worktree.
- 2026-05-23: Review by Codex (Checker LLM: Codex (GPT-5); Addendum authored by Codex). No blocking findings remained after checking the implementation plan, framework anchors, changed surfaces, and live verification. `bun run test:canonical-section-coherence`, `bun run test:canonical-data-sources`, `bun run test:local-business-coverage`, `bun run contracts:verify`, `bun run framework:verify`, and `git --no-pager diff --check` pass. Issue advanced to `D-merge-canonical-business-sections`.
- 2026-05-23: Latest C-fix repair completed by Codex. `composition-validator.md` now splits ordinary media-path roots from manifest-specific roots, `verify-canonical-section-coherence-fixtures.js` rejects `mediaSource.manifest_path` values outside `/.spec/`, and `unsafe-manifest-public-path-negative.json` proves `/public/...` manifest paths halt with `PATH_SAFETY`. `bun run framework:verify`, `bun run test:canonical-section-coherence`, `bun run test:canonical-data-sources`, `bun run test:local-business-coverage`, `bun run contracts:verify`, and `git --no-pager diff --check` pass. Issue advanced to `C-ready-canonical-business-sections` for independent check.
- 2026-05-23: Independent Claude re-check pass after Codex's prior C-fix repairs verified Codex's new merge blocker on `mediaSource.manifest_path` path-safety drift. Confirmed: `kit/contracts.md` line 73 declares `manifest_path` must be project-relative under `/.spec/...` (external URLs and absolute filesystem paths forbidden); Gate 4 step 10 at composition-validator.md line 97 repeats the `/.spec/...`-only shape; but Gate 3 at line 81 admits any path starting with `/.spec/` OR `/public/`, and `verify-canonical-section-coherence-fixtures.js` line 61 mirrors that loose check. Contract surface says `/.spec/`-only; gate + verifier admit `/public/`. The fix should narrow Gate 3 and the verifier rather than loosen the contract, since the contract reflects the plan's manifest-path resolution rule (line 151). Also independently re-verified Codex's prior C-fix repairs landed cleanly (label/href shape coherent across reference template + canonical-data-sources doc + projection function; unsafe-manifest-external-url-negative fixture wired into verify-canonical-section-coherence-fixtures.js line 131 and triggers PATH_SAFETY; three of five Claude advisory items folded: handoff-field cross-reference at extract-unit-specs.md line 192, productionVariants() parses canonical-data-sources.md, em-dashes preserved). `bun run test:canonical-section-coherence` and `bun run test:local-business-coverage` both PASS — but the new blocker is invisible to those scripts because no `/public/...` manifest_path fixture exists. Issue remains at `C-fix`.
- 2026-05-23: QA reviewer pass by Codex verified the latest C-fix repair: Gate 3 now splits ordinary `media_path` allowance (`/.spec/` or `/public/`) from manifest-specific `mediaSource.manifest_path` allowance (`/.spec/` only); the executable coherence fixture verifier rejects manifest paths outside `/.spec/` with `PATH_SAFETY`; `unsafe-manifest-public-path-negative.json` proves `/public/...` manifests halt under `bun run test:canonical-section-coherence`. No remaining scoped blocker found.
- 2026-05-23: Review by Codex (Checker LLM: Codex (GPT-5)). Found one remaining merge-blocking repair item: `mediaSource.manifest_path` is `/.spec/...`-only in the implementation plan, composition contracts, and Gate 4, but Gate 3 and `verify-canonical-section-coherence-fixtures.js` still allow `/public/...` for that field. Issue routed to `C-fix`.
- 2026-05-23: Independent Claude check pass verified Codex's two C-fix findings as legitimate blockers. Confirmed projection `projectCountyGroupedCities` emits `{ county, cities: [{ label, href }] }` while `service-area-grid.md` reference template declares `cities: [{ name, url, isFeatured? }]` — Props/dataset shape mismatch is real. Confirmed `unsafe-manifest-path-negative.json` exercises only the `../` traversal case; the external-URL branch in Gate 3 has no fixture coverage despite the plan's verification path naming it explicitly. Five additional low-severity advisory observations recorded under the active Fix Checklist (handoff-field naming consistency between writer and design lanes, fixture-vs-doc variant vocabulary parity, em-dash regression, advisory→blocking paper trail, snapshot-drift fix scope). Issue remains at `C-fix`.
- 2026-05-23: Review by Codex (Checker LLM: Codex session; model label not exposed). Found two merge-blocking repair items: `ServiceAreaGrid` city-link Props mismatch live canonical dataset item keys, and the external-URL `mediaSource.manifest_path` fixture promised by the verification path is missing. Issue routed to `C-fix`.
- 2026-05-23: Implementation completed by Codex. QA findings were fixed in the same worktree; `framework:verify`, `skills:scan --json`, `test:canonical-data-sources`, `test:canonical-section-coherence`, `test:local-business-coverage`, `verify-ecommerce-coverage.ts`, and `git diff --check` pass. Issue ready for check phase after root rename.
- 2026-05-23: QA reviewer pass by Codex verified the C-fix repairs: `ServiceAreaGrid`/`county-grouped-cities` now use `label`/`href` consistently with executable fixture assertions, `mediaSource.manifest_path` has an external-URL PATH_SAFETY fixture wired into `test:canonical-section-coherence`, and the three cheap Claude advisory items were folded. Traceability and snapshot-drift advisory notes remain non-blocking and intentionally open.
- 2026-05-23: C-fix repair implementation completed by Codex and issue advanced to `C-ready-canonical-business-sections` for independent check.
- 2026-05-20: Seeded as part of issue creation. Will be expanded after planning synthesis completes.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface.
- 2026-05-23: Initial independent implementation positions written by both consultants. Claude's position framed six landings with atomic Landing 4 + validator-as-hydrator + reconciled HALT names + variant fixtures parked in LBCC verifier. Codex's position framed catalog-faithful execution + reject validator-as-hydrator + `mediaSource` conditional on path-safety + deterministic `projection + variant` identity + variant proof in canonical-data-source / dev-build surfaces + planning brief HALT names preserved or synchronously rewritten.
- 2026-05-23: Claude rebuttal addendum written against Codex's independent position. Codex rebuttal addendum written against Claude's independent position.
- 2026-05-23: Implementation synthesis pass folded both consultant positions and rebuttals into this rewritten brief. Seven implementation-level forks resolved: (1) props-hydration → composition-map creation (Codex wins on skill-boundary intent); (2) `mediaSource` kept (planning decision) with Codex's path-safety extensions mandated (Merged); (3) `projection + variant` deterministic dataset identity adopted across five surfaces (Codex wins on dev-build-coverage-script reality); (4) HALT-code names reconciled per Claude's proposal with Codex's mandated synchronous rewrite of plan + acceptance criteria + checklist (Merged); (5) variant proof lives in canonical-data-source / dev-build verification, not in LBCC verifier (Codex wins on verifier ownership boundary); (6) pre-PR audit elevated from Risk to blocking checklist item (Codex wins on execution-flow reality); (7) Phase Contracts row final-PR-state atomicity, not per-commit (Codex wins on `contracts:verify` actual semantics). Issue root advanced from `I-draft` to `I-synth`. Awaiting user approval before `I-synth → I-ready`.
