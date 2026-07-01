---
name: phases/content-extraction
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Extract all content from mockup to JSON data files. Includes writer content
  integration for local-business-website blueprint.
inputs:
  required:
    - key: component_map
      type: object
      description: "Output from mockup-analysis subroutine"
  optional:
    - key: mockup_path
      type: path
      description: "Path to HTML mockup (content source if no writer)"
    - key: writer_content_path
      type: path
      description: "Path to writer deliverables folder"
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (JSON files from design-create-compositions)"
    - key: meta_mapping_path
      type: path
      description: "Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)"
    - key: media_manifest_path
      type: path
      description: "Path to media manifest JSON (photo-to-page mapping)"
    - key: media_manifest_mode
      type: enum
      description: "auto (default), require, or skip. Passed through to media-asset-integration."
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. Passed through to media-asset-integration."
    - key: team_data_path
      type: path
      description: "Path to structured team JSON (provider-location assignments)"
outputs:
  - key: data_directory
    type: path
    description: "src/data/ directory populated with per-page JSON/TS content files, shared content files, type definitions, and registry"
  - key: coverage_report
    type: object
    description: "Content coverage report with per-page percentages"
---

# Subroutine: phases/content-extraction

## Purpose

Extract all content from mockup to JSON data files. Includes writer content integration for local-business-website blueprint.

## When to Use

Invoke after mockup-analysis (Phase 3). This covers Phase 4 and Phase 4C of dev-build-astro.

## Execution Model: Three-Phase Split

The sequential pre-pass consists of Steps 2.5, 1.6, 2.6, and 2.7.

Content extraction uses a pre-pass → batch → finalize model when processing multiple pages:

1. **Sequential pre-pass** (Steps 2.5, 1.6, 2.6, and 2.7 below): Navigation extraction, parity verification, derived canonical dataset generation, and meta-mapping lookup generation. Single-writer — produces `src/data/shared/navigation.json`, canonical `src/data/shared/<projection>.json` or `src/data/shared/<projection>--<variant>.json` datasets, and `src/data/shared/meta-lookup.json` when `meta_mapping_path` is present.
2. **Batch execution** (Steps 2, 3, 4): Per-page content extraction. Each batch agent processes a subset of pages, writing only page-local data files. Uses `prep/compute-content-batch-assignments` for partitioning and `batch/content-extraction-batch` for execution.
3. **Sequential finalize** (Steps 5 and 6): Media-asset-integration and team-data-integration. Single-writer — writes to shared artifacts (`team-directory.json`, per-service/per-location files). Uses `finalize/content-extraction-finalize`.

For small page counts (< 3 pages), all steps may run sequentially in a single agent context.

Canonical `dataSource` entries add Step 2.6 to the sequential pre-pass: after navigation extraction/parity and before page-parallel extraction, generate derived canonical datasets such as `src/data/shared/county-grouped-cities.json`, route projection datasets such as `src/data/shared/service-family-routes.json`, and variant files such as `src/data/shared/location-family-routes--plumbing.json`.

Meta mapping adds Step 2.7 to the sequential pre-pass: after canonical dataset generation and before page-parallel extraction, generate a route-keyed meta lookup from `meta_mapping_path`. Page workers MUST NOT rewrite shared artifacts produced by the pre-pass.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `mockup_path` | string | No | Path to HTML mockup (content source if no writer) |
| `writer_content_path` | string | No | Path to writer deliverables folder |
| `composition_maps_path` | string | No | Path to composition maps directory (JSON files from design-create-compositions) |
| `meta_mapping_path` | string | No | Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description) |
| `component_map` | object | Yes | Output from mockup-analysis subroutine |
| `media_manifest_path` | string | No | Path to media manifest JSON (photo-to-page mapping) |
| `media_manifest_mode` | enum | No | `auto` (default), `require`, or `skip`. Passed through to media-asset-integration. |
| `media_path` | string | No | Path to user-provided photos directory. Passed through to media-asset-integration for auto-mode resolver. |
| `team_data_path` | string | No | Path to structured team JSON (provider-location assignments) |

## Process

### Step 1: Determine Content Authority

**Authority Model:**
- If `mockup_path` provided: Mockup is canonical; writer deliverables are reference only
- If `mockup_path` is `none` and `writer_content_path` provided: Writer deliverables are canonical
- If both provided and disagree: HALT for reconciliation

**Composition Maps Consumption (when `composition_maps_path` provided):**

When composition maps are available, use them to guide content structure:
- **CUSTOM pages:** Read `composition_maps_path/custom/[slug].json` to understand section-to-component mapping. Structure the data file to match composition section order.
- **Named template types:** Read `composition_maps_path/templates/[type].json` to understand content area structure. Structure data files to match template content sections.
- **SECONDARY pages:** No composition map — extract content as a single prose block.

The composition JSON's `content_source` or `content_mapping` fields indicate which written content sections map to which data keys. Use these to structure the JSON data files so page assembly can wire them directly to component props.

### Step 2.5: Navigation Structure Extraction

When `composition_maps_path` is provided, check for `_navigation-spec.json`:

**If `_navigation-spec.json` exists:**
Generate `src/data/shared/navigation.json` with full hierarchy:
```json
{
  "logo": { "src": "/images/logo.svg", "alt": "Business Name" },
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      {
        "label": "Services", "href": "/services/", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/services/plumbing/" }
            ]
          }
        ]
      },
      { "label": "Contact", "href": "/contact/", "type": "cta" }
    ]
  },
  "mobile": { "strategy": "accordion", "items": "inherit" },
  "cta": { "text": "Get Started", "href": "/contact/" }
}
```

**CRITICAL:** Structured navigation JSON must preserve:
- Dropdown groupings with non-clickable headers
- Mega-menu categories with featured flags
- CTA button designation
- Mobile treatment strategy
- All labels verbatim from the IA (no renaming or truncation)

**If `_navigation-spec.json` absent:**
If `navigation.md` exists alongside `ia_path` (or `require_navigation_spec: true` is set in handoff options):
`HALT: NAV_SPEC_MISSING — _navigation-spec.json not found in composition_maps_path. Structured navigation is required to preserve IA hierarchy.`

If no navigation source exists, legacy fallback is allowed only when BOTH conditions are met:
1. `allow_flat_navigation_fallback: true` is explicitly set in handoff options.
2. `ia_path` is present and readable for fallback extraction.

If legacy fallback is explicitly enabled, emit:
`WARN: NAV_SPEC_MISSING_LEGACY_FALLBACK — using flat link extraction from ia_path. Navigation hierarchy (dropdowns, mega-menus, mobile strategy) will be lost.`
Then fall back to flat link extraction from IA pages:
```json
{
  "logo": { "src": "/images/logo.svg", "alt": "Business Name" },
  "links": [
    { "text": "Home", "href": "/" },
    { "text": "Services", "href": "/services/" }
  ],
  "cta": { "text": "Get Started", "href": "/contact/" }
}
```

### Step 1.6: Verify Navigation Parity

When `_navigation-spec.json` was used as the source (non-fallback path), compare the generated `navigation.json` against the source `_navigation-spec.json`:

1. **Href completeness:** Every `href` in `_navigation-spec.json` must appear in `navigation.json`
2. **Hierarchy preservation:** Dropdown groups and mega-menu categories must be structurally preserved (not flattened)
3. **Label fidelity:** All labels must be verbatim — no renaming, truncation, or case changes
4. **Mobile strategy match:** `mobile.strategy` in output must match the source spec
5. **Href safety:** reject unsafe href schemes (`javascript:`, `data:`, `vbscript:`, `file:`, `//`) and control characters

Mismatches -> `HALT: NAV_PARITY_DRIFT — [summary of differences]` with a diff of the specific fields that diverge.

> **Concurrency note:** Generate `src/data/shared/navigation.json` in a single-writer pre-pass before page-parallel extraction begins. Page workers MUST NOT rewrite shared navigation artifacts.

### Step 2.6: Derived Canonical Datasets

When `composition_maps_path` is provided, read `_vocabulary-manifest.json` after navigation parity succeeds and before page-parallel extraction begins.

1. If the manifest has zero entries with `source: "canonical"`, no-op and log `INFO: No canonical dataSource entries declared`.
2. For each canonical entry, dispatch by `projection` and `variant`.
3. Production projection: `county-grouped-cities`.
   - Source: `_navigation-spec.json` with `$schema: "navigation-spec-v1"`.
   - Input slice: county-parent `desktop.items[].groups[]` from dropdown navigation, or `footer.columns[]` with county labels.
   - Output: `src/data/shared/county-grouped-cities.json` for the default variant, or `src/data/shared/county-grouped-cities--<service-slug>.json` for a per-service variant.
   - Shape: array of county groups, each with county label and city link items, assignable to the consuming component's Props interface.
4. Production projection: `service-family-routes`.
   - Source: `_navigation-spec.json` with `$schema: "navigation-spec-v1"`.
   - Input slice: service-family navigation items, optionally narrowed by a `<location-slug>` variant when the spec exposes service availability under that location route.
   - Output: `src/data/shared/service-family-routes.json` for the default variant, or `src/data/shared/service-family-routes--<location-slug>.json` for a per-location variant.
   - Shape: `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` with no body copy, SEO meta, image fields, or descriptions.
5. Production projection: `location-family-routes`.
   - Source: `_navigation-spec.json` with `$schema: "navigation-spec-v1"`.
   - Input slice: location-family navigation items, optionally narrowed by a `<service-slug>` variant when the spec exposes location availability under that service route.
   - Output: `src/data/shared/location-family-routes.json` for the default variant, or `src/data/shared/location-family-routes--<service-slug>.json` for a per-service variant.
   - Shape: `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` with no body copy, SEO meta, image fields, or descriptions.
6. Production projection: `related-page-routes`.
   - Source: `_navigation-spec.json` with `$schema: "navigation-spec-v1"`.
   - Demand-driven: generate only the per-page variants consumed by current compositions.
   - Mandatory per-consuming-page variant `--<page-route-slug>`, where `<page-route-slug>` is the consuming page's full route path with slashes stripped and segments kebab-joined (`/services/plumbing/` -> `services-plumbing`; the root route `/` uses `home`). A bare or `default` variant -> `HALT: CANONICAL_VARIANT_UNKNOWN`.
   - Input slice: the first navigation container whose normalized hrefs include the consuming page's route, resolved in order dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]`. A page resident in no container -> `HALT: CANONICAL_VARIANT_UNKNOWN`.
   - Exact normalized-href self-exclusion: the consuming page's own route is removed from its rail. Normalize hrefs by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.
   - Navigation order is preserved; `isFeatured` passes through.
   - Output: `src/data/shared/related-page-routes--<page-route-slug>.json`.
   - Shape: `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` with no body copy, SEO meta, image fields, or descriptions. `slug` is the final path segment of the linked route's normalized href; `id` is the linked route's kebab-joined full-route slug (same derivation as the variant stem).
   - Resolved slice empty after self-exclusion (family of one) -> `HALT: CANONICAL_DATASET_EMPTY` naming the consuming page that must move to conditional absence.
   - Two declaring pages whose route paths kebab-join to the same `<page-route-slug>` -> HALT at generation.
7. Default variant (`variant` absent or `"default"`) preserves existing URLs.
8. Per-service-slug and per-location-slug variants use explicit IA projection data from `_navigation-spec.json` or an optional project IA `projection_variants` map. Do not guess URL transforms from titles or slugs alone.
9. Extension points `flat-link-list` and `category-grouped-services` are documented in `.claude/docs/canonical-data-sources.md` but are not production dispatch targets in this step.
10. Unknown production projection names -> `HALT: UNKNOWN_CANONICAL_PROJECTION`.
11. Unknown production variants -> `HALT: CANONICAL_VARIANT_UNKNOWN`.
12. Empty resolved dataset -> `HALT: CANONICAL_DATASET_EMPTY` with the projection, variant, and `.claude/docs/canonical-data-sources.md`.

Run this inside the same single-writer pre-pass window as navigation generation. Page workers MUST NOT rewrite `src/data/shared/<projection>.json` or `src/data/shared/<projection>--<variant>.json`.

### Step 2.7: Meta-Mapping Lookup Generation

When `meta_mapping_path` is absent, no-op and log `INFO: meta_mapping_path absent - skipping meta-lookup generation`. Do not write `src/data/shared/meta-lookup.json`.

When `meta_mapping_path` is present, parse the seo-planning mapping before page-parallel extraction begins:

1. Parse the markdown Quick Reference Table whose columns are `Page URL`, `Title Tag`, and `Meta Description`.
2. If the Quick Reference Table is absent, parse the Page-by-Page Mapping tables with `URL`, `Title Tag`, and `Meta Description` rows.
3. Normalize each route key by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.
4. Write `src/data/shared/meta-lookup.json` as a route-keyed object whose values are `{ "title": "...", "description": "..." }`.

`meta-lookup.json` is a build-time intermediate. Keep the normalization rule in sync with `test-verify/subroutines/verify/meta-content-coverage.md`, which uses the same route-key comparison for render-layer assertions.

Run this inside the same single-writer pre-pass window as navigation generation and canonical dataset generation. Page workers MUST NOT rewrite `src/data/shared/meta-lookup.json`.

### Step 2: Extract Content to JSON

**Pattern:** One content file per output page route.

**Directory structure:**
```
src/data/
├── pages/
│   ├── home.json
│   ├── about.json
│   └── contact.json
├── services/
│   ├── _types.ts
│   ├── _registry.ts
│   ├── plumbing.ts
│   └── electrical.ts
└── shared/
    ├── navigation.json
    └── footer.json
```

**Rules:**
- One content file per output page route
- Use `src/data/pages/<routeKey>.json` for simple pages
- Use `src/data/<family>/<slug>.{ts,json}` for route families
- Shared content in `src/data/shared/*`
- Structure matches component props
- No hardcoded text in components
- Copy content verbatim (no paraphrasing)
- If `src/data/shared/meta-lookup.json` exists and the normalized output route matches a lookup entry, set `data.meta.title` and `data.meta.description` verbatim from that lookup entry. The lookup is the absolute authority for those two fields and overrides writer content, mockup content, composition values, or Step 1 content-authority outcomes. No lookup file or no normalized route match leaves current extraction behavior unchanged.
- Normalize the output route before lookup by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.
- Emit `WARN: META_PLAN_OVERRIDE:<route>` once per overridden field when the mapping value differs from the value extraction would otherwise have written. Continue execution; this is not a HALT path.

**TypeScript data module vocabulary contract:**
- When producing `.ts` data modules with `sections` bags, section keys MUST match the canonical vocabulary. If `_vocabulary-manifest.json` exists in the composition output, use its `canonicalDataKey` values as the authoritative key names. Data files that use different keys will fail the composition-coverage verification gate.
- Entries with `source: "canonical"` are not writer-content keys. Generate their `src/data/shared/<projection>.json` or `src/data/shared/<projection>--<variant>.json` files in Step 2.6 and do not expect page-local writer content for those sections.
- `as any` casts when accessing section data indicate a broken type contract between the composition declarations and the data file types. Fix the type definitions to match the canonical vocabulary instead of casting away the type system.
- Prefer explicit per-category interfaces over `Record<string, T>` for section data types. `Record<string, T>` accepts any key and defeats compile-time mismatch detection.

### Step 3: Writer Content Integration (if applicable)

When `writer_content_path` is provided:

1. **Verify Writer Deliverables**
   - Check path exists
   - Read `manifest.yaml`
   - Verify status is "complete"

2. **Scan Content Structure**
   - Process ALL pages in manifest
   - Resolve page markdown paths
   - Extract route, slug, page_type

3. **Parse Markdown Sections (Two-Level)**
   - Before parsing sections, truncate deliverable body at `<!-- METADATA -->` delimiter per the framework deliverable metadata boundary convention. Fallback: if no delimiter found, truncate at the first `## ` heading matching the canonical fallback patterns in `_shared/constants/metadata-boundary.json`. Writer metadata must never enter parsed sections.
   - Parse YAML frontmatter
   - **Level 1 — Section boundaries:** Parse `<!-- section: {id} -->` metadata markers (see `_shared/constants/section-markers.json`). Each marker starts a new section. The section ID is the canonical key.
   - **Level 2 — Content unit boundaries:** Within each section, identify content units using multiple signals: H3 headings (strongest), repeated list structures (3+ similar items), repeated blockquote + attribution patterns, markdown tables, bold-lead paragraph patterns, and numbered sequences. Each content unit is a structured block with optional heading text + body content.
   - Store in `sections` map: `sections[sectionId] = { blocks: [{ heading, content, shape }] }`
   - Hero sections treat the first H1 as the section heading source. Preserve that H1 text for projection into the structured entry's top-level `heading` field.

   **Mode A — Composition-Driven Extraction** (MANDATORY when `composition_maps_path` is provided):

   > When `composition_maps_path` is provided, this is the **only** extraction path. There is no fallback to raw-only extraction. Mode A and Mode B are mutually exclusive.

   1. Parse all sections via metadata markers into the two-level `sections` map first
   2. Read the composition JSON for this page, branching by schema:
      - `composition-v1` (CUSTOM): iterate `sections[]`, resolve via `content_source` (which is now a section ID like `"hero"`, `"faq"`)
      - `template-composition-v1` (TEMPLATE): iterate `contentArea.sections[]`, resolve via `content_mapping` (also a section ID), respect `conditional` flag
   3. For each composition section: resolve section ID → `sections[id]` → detect content shapes per content unit → project each detected unit into a `shape_kind` from `.claude/skills/_shared/schemas/section-shape-contract.ts` → apply parsers → store result by page type:
      - **CUSTOM pages** → `sections[sectionId]` with nested `blocks[]` array (e.g., `data.sections.hero.blocks`) when a `content_source` has exactly one consumer.
      - **CUSTOM N:1 writer sources** → before projection, group `sections[]` by `content_source`. When one source has multiple consumers, match each consumer's `props.eyebrow` first and `props.heading` second against that source section's H3 content-unit headings using the match-normalization rule in `kit/contracts.md` Section C. Project only the matched H3 unit into that consumer entry, store it at `<content_source>--<slug>`, and set `entry.sectionId` to the same derived key.
      - **TEMPLATE pages** → `data[sectionId]` with nested `blocks[]` array (e.g., `data.hero.blocks`)
      Every composition section must produce an entry with `sectionId`, `parseStatus` (`"structured"`), `blocks` array, and `component` (the `comp-*` ID from the composition). Each block has optional `heading`, `content`, and `shape`. For a section declared as role `hero`, project the section's H1 text into the structured entry's top-level `heading` field before required-field validation runs.
      Translate legacy detected `prose` to canonical `body-prose` before cross-checking. Then compare the projected `shape_kind` against the composition section's declared public role (`content_atoms[].role` in atom mode, top-level `shape` in legacy mode). Non-conditional sections and present conditional sections that mismatch HALT with `SECTION_SHAPE_MISMATCH: [page]/[sectionId] declared=[role] detected=[shape_kind] writer_pattern_hint=[pattern]`. Absent conditional sections keep the existing INFO skip path.
   3b. **Composition-override merge** (when the composition section has `props` or `images`):
      After the structured entry is produced from content parsing, apply composition overrides:
      - If the composition section has `props`: for each key in `props`, set or overwrite the corresponding key in the structured section entry. Precedence: `composition props > parsed content > component fallback`.
      - If the composition section has `images`: preserve the entire `images` array as a stable field on the structured section entry (for example, `entry.images = compositionSection.images`). Do not flatten or rename slots into synthetic top-level keys.
      - If neither `props` nor `images` is present on the composition section: no-op.
      This step is distinct from content parsing. It applies after the content-derived entry exists and before the data file is written. On the CUSTOM N:1 path, the `props.eyebrow`/`props.heading` value used for slice derivation is consumed once by Step 3 and must not be reinterpreted as a second content selector during override merge.
      **Logging:** When a composition-override merge is applied, record in the execution log: `COMPOSITION_OVERRIDE: Section [sectionId] on [page] - [N] prop overrides, [M] image slots preserved.`
   3c. **Required-field validation**:
      After the composition-override merge, read the composition section's declared public role from `content_atoms[].role` in atom mode or top-level `shape` in legacy mode. Resolve that role through `.claude/skills/_shared/schemas/section-shape-contract.ts`. For each `required_fields[]` entry on the role, inspect the structured section entry's top-level field of the same name. If the field is missing or normalizes to an empty string, HALT with `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>`.
      This check runs after composition overrides so approved composition `props` can satisfy required fields, and before Step 4 data-file write so invalid hero sections never reach `src/data/`. Exception: composition `props` cannot satisfy a dataSource-owned defining prop — for a section whose declared role is `related-links`, `props.links` never satisfies the required `links` field; `links` values come only from the `related-page-routes` canonical projection, and the composition-coverage verifier blocks `props.links` on both writer-bound and dataSource-bound sections.
   4. For unresolved non-conditional sections: **HALT** with `UNRESOLVED_CONTENT_SOURCE` error
   5. For unresolved conditional sections: skip with INFO log
   6. Emit WARN for parsed section IDs that no composition section references (orphan content)
   7. **HALT** with `COMPOSITION_IGNORED` if any composition-driven page produces zero structured entries. This catches the failure mode where an agent skips composition-driven extraction entirely.
   8. **Block Detection Gap Warning / HALT (deterministic):** After extracting content units for a section, if ALL of the following are true: (a) page is CUSTOM (composition JSON `pageType: "CUSTOM"`), (b) extraction found <= 1 content unit (no block structure), (c) raw markdown has paragraph_count >= 2 OR list_item_count >= 2 — emit: `WARNING: BLOCK_DETECTION_GAP: Section [sectionId] on [page] has [N] paragraphs / [M] list items but no block structure detected.` When the detected `shape_kind` is `paragraphs` and the declared role is structured (`list-items`, `faq`, `stats`, `process-steps`, `client-gallery`, `related-links`, or `service-area-grid`), escalate to `HALT: SECTION_SHAPE_MISMATCH` with declared role, detected shape, and writer pattern hint.
   9. For CUSTOM N:1 groups: if any consumer cannot be matched, if there are fewer H3 content units than consumers, or if two consumers derive the same key, **HALT** with `N1_SOURCE_UNRESOLVED` listing all unmatched consumers and the full available H3 heading set. If a source has extra H3 units after all consumers match, emit an orphan WARN. On success, emit `N1_SOURCE_SLICED` with source, consumer count, and derived keys.

   See `kit/contracts.md` for the component-to-parser registry, data file output schema, and key derivation precedence rules.

   **Mode B — Legacy Extraction** (only when `composition_maps_path` is NOT provided): `rawSections` only, current behavior unchanged. Mode B is for projects that do not use composition maps (e.g., simple blueprints without a design phase). It is NOT a fallback for composition projects.

4. **Create Per-Page Data Files**
   - One module per page/slug
   - NEVER create centralized bundles
   - Use `_registry.ts` for dynamic loading

### Step 4: Verify Content Coverage

After creating data files:
1. Count section blocks in source
2. Count keys in generated data
3. Calculate coverage percentage

**Thresholds:**
- Average < 90%: WARN but continue
- Any page < 50%: HALT and report

### Step 5: Media Asset Integration

Execute the `phases/media-asset-integration` subroutine with inputs `media_manifest_path`, `media_manifest_mode`, and `media_path`.

All three inputs are passed through from the parent `dev-build-astro` handoff. `media_path` is required by auto-mode to invoke the shared resolver when no pre-existing manifest is provided.

See: [`phases/media-asset-integration.md`](./media-asset-integration.md) for full process (auto-resolve, condition check, security validation, semantic safety, photo mapping, asset existence validation, and reporting).

### Step 6: Team Data Integration (if applicable)

When `team_data_path` is provided:

1. **Validate team data**
   - Check path exists and is valid JSON
   - Verify `$schema` is `team-data-v1`
   - If absent → no-op + `INFO: No team data provided — skipping provider integration`
   - If present but invalid → `HALT: INVALID_INPUT: team_data_path`

2. **PII denylist check (BLOCKING)**
   - Scan all keys and values in the JSON
   - **HALT** if any key matches (case-insensitive): `license`, `dea`, `npi`, `email`, `phone`, `ssn`
   - The Escribe CSV (clinical credentialing) MUST NOT be consumed

3. **Safe path check on imageSrc (BLOCKING)**
   - Scan all `imageSrc` values
   - **HALT** if any matches: `https?:`, `//`, `data:`, `javascript:`, `../`

4. **Map to page data**
   - Filter providers by `locations` array for each location data file
   - Write `src/data/shared/team-directory.json` with full provider arrays

**Subroutine:** `_shared/subroutines/prep/parse-team-csv.md`

## Output

- `src/data/` directory populated with:
  - Per-page JSON/TS content files
  - Shared content files
  - Type definitions
  - Registry for dynamic loading
- Coverage report

## Validation

- [ ] No `pages.json` centralized bundle
- [ ] No `services.ts` centralized bundle
- [ ] Per-page data files exist for all routes
- [ ] Content is verbatim from source (no paraphrasing)
- [ ] Coverage >= 90% average
- [ ] Media manifest consumed (if provided): `galleryImages` populated in service data files
- [ ] Media manifest security: no external URLs or path traversal in image paths
- [ ] Team data consumed (if provided): providers mapped to location data files
- [ ] Team data security: no PII denylist fields in output, no unsafe imageSrc paths

## Prohibited Patterns

**NEVER create:**
- `src/data/pages.json`
- `src/data/services.ts` or `services.json`
- `public/data/services.json`
- `src/data/<family>/index.ts` that re-exports all modules
