---
name: finalize/composition-validator
parent_skill: design-create-compositions
version: "1.0.0"
description: |
  Validate all composition files for correctness, completeness, and safety. Ensures every
  composition references valid components and every page has appropriate coverage.
inputs:
  required:
    - key: output_path
      type: path
      description: "Path to composition deliverables directory"
    - key: component_map
      type: path
      description: "Path to _component-map.json"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml; declared background names that string background/bodyBackground values resolve to"
    - key: business_data_path
      type: path
      description: "Shared business data root whose facts/gbp-profiles.yaml supplies the allowed office phone set for Gate 13 contact checks"
  optional:
    - key: component_root
      type: path
      description: "Component root a matched component-map astroComponent resolves under: <project>/src/components, or <project>/src/offers/<slug>/components when offer_slug is bound"
    - key: component_library_path
      type: path
      description: "Component library directory carrying _component-library.html; template compositions resolve fragment anchors against mounted-component ids from that file"
  variants:
    - when:
        blueprint:
          - advertising-landing-page
          - landing-pages/advertising-landing-page
      required:
        - key: landing_copy_path
          type: path
          description: "Landing copy deliverable dir; the census replaces the IA page table and the writer manifest"
        - key: offer_slug
          type: string
          description: "Bound offer slug; known link routes are the base page /<offer_slug> and its legal pages"
    - when:
        blueprint:
          - local-business-website
          - ecommerce-website
          - national-brand-website
          - website/local-business-website
          - website/ecommerce-website
          - website/national-brand-website
      required:
        - key: ia_path
          type: path
          description: "Path to the IA architecture.md whose page table carries pageType classifications"
        - key: content_path
          type: path
          description: "Path to writer deliverables root containing manifest.yaml and written page files"
        - key: meta_mapping_path
          type: path
          description: "Path to seo-planning meta-mapping.md; its H1s decide which heading lines the page data build uses"
        - key: page_plan_path
          type: path
          description: "Stamped page plan (page-plan.yaml); projections build from it"
outputs:
  - key: composition_notes
    type: path
    description: "_composition-notes.md — validation report with coverage, component references, path safety, and structural results"
  - key: vocabulary_manifest
    type: path
    description: "_vocabulary-manifest.json — canonical vocabulary artifact with section keys for all section types"
---

# Subroutine: finalize/composition-validator

## Purpose

Validate all composition files for correctness, completeness, and safety. Ensures every composition references valid components and every page has appropriate coverage.

## When to Use

Invoke during Step 5 of design-create-compositions (Round 3, sequential). Runs after all build subroutines complete.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | string | Yes | Path to composition deliverables directory |
| `component_map` | path | Yes | Path to `_component-map.json` |
| `ia_path` | path | Yes on the website blueprints | Path to the IA architecture.md; its page table carries the pageType classifications |
| `content_path` | string | Yes on the website blueprints | Writer deliverables root containing `manifest.yaml` and written page files |
| `meta_mapping_path` | path | Yes on the website blueprints | seo-planning `meta-mapping.md`; Gate 14 passes it to the page data check |
| `page_plan_path` | path | Yes on the website blueprints | Stamped page plan; Gate 14 passes it to the page data check |
| `landing_copy_path` | path | Yes on `advertising-landing-page` | Landing copy deliverable dir; its census replaces the IA page table and the writer manifest |
| `offer_slug` | string | Yes on `advertising-landing-page` | Bound offer slug; known link routes are `/<offer_slug>` and its legal pages |
| `component_root` | path | No | Component root a matched map entry resolves under: `<project>/src/components`, or `<project>/src/offers/<slug>/components` when `offer_slug` is bound |
| `component_library_path` | path | No | Component library directory carrying `_component-library.html`; template units pass it to Gates 12 and 13 |
| `design_system_path` | string | Yes | Design system tokens; the declared background names that string `background`/`bodyBackground` values must resolve to |
| `business_data_path` | path | Yes | Shared business data root; its `facts/gbp-profiles.yaml` `offices[].phone` entries supply the allowed office phone set for Gate 13 contact checks |

## Process

### Gate 0: Family Assignment Check

Run the shared family-membership resolver before any other gate:

```
bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <output_path> --writer-manifest <writer manifest.yaml> --secondary <secondary unit ids file>
```

- `--compositions` is `output_path` (the dir carrying `custom/` and `templates/`)
- `--writer-manifest` is `manifest.yaml` under `content_path`
- `--secondary` is `<output_path>/_secondary-units.txt`, a file of one writer `unit_id` per line built from `ia_path`'s page rows with `pageType: SECONDARY`. Write it every run at that fixed name, even when no SECONDARY row exists (empty or comment-only file)

On `blueprint: advertising-landing-page` the census and the SECONDARY list both come from the landing copy census, so the command takes no writer manifest and no secondary file:

```
bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <output_path> --landing-census <landing_copy_path> --offer-slug <offer_slug>
```

The census reader is `read-landing-census.ts` (`bun .claude/skills/_shared/scripts/read-landing-census.ts <landing_copy_path>`); never re-derive its rules. The base page must resolve through `custom/landing-page.json` and both legal pages must resolve SECONDARY.

Exit 0 prints `{families, custom, secondary, status}` on stdout. Exit 1 prints a JSON error list `{error, unit, producer, detail}[]` on stderr — any error is a **HALT** naming the error and routing to its producer:

| Error | Producer |
|-------|----------|
| `FAMILY_MEMBER_NO_WRITER_PAGE` | composer |
| `UNASSIGNED_PAGE` | planner |
| `UNIT_NO_ARTIFACT_NO_ASSIGNMENT` | writer |
| `UNIT_NO_ARTIFACT` | writer |
| `PAGE_IN_TWO_FAMILIES` | composer |
| `CUSTOM_AND_FAMILY` | composer |
| `SECONDARY_AND_COMPOSITION` | planner |
| `DUPLICATE_UNIT_ID` | writer |
| `DUPLICATE_ROUTE` | writer |
| `EMPTY_FAMILY` | composer |

The resolver's census is the writer `units[]`. Only the explicit `--secondary` list assigns a page as SECONDARY. Units marked `generated:`, such as `/404`, are excluded from assignment checks. Writer-authored `/thank-you` and `/form-error` routes with no family, custom, or secondary claim belong to `status` and need a writer artifact. An unassigned writer-authored page with an artifact fails `UNASSIGNED_PAGE`.

### Gate 1: Coverage Check

Verify composition coverage against IA:

1. **CUSTOM pages:** Every page with `pageType: CUSTOM` must have a file in `custom/[slug].json`
2. **Template types:** Every unique named template type must have a file in `templates/[type].json`
3. **SECONDARY pages:** Should NOT have composition files (prose wrapper only)

Missing compositions → **HALT** with explicit list.

### Gate 2: Component Reference Validation

For every composition file (custom + template):

1. Read the JSON
2. For each section, verify `component` value exists as a key in `_component-map.json`
3. Verify component IDs match `^comp-[a-z0-9]+(-[a-z0-9]+)*$` regex (kebab-case, comp- prefix, no uppercase or special chars)
4. For image variant sections, verify the component has an image variant in the map
5. Report any invalid references

Invalid component references → **HALT** with explicit list.

### Gate 3: Path Safety (BLOCKING)

Scan all `media_path`, `image.media_path`, `images[].media_path`, and `images[].by_page.*.media_path` values across all compositions:

**HALT if any path matches:**
- `../` (path traversal)
- `https?:` (external URLs)
- `data:` (data URIs)
- `javascript:` (script injection)
- Paths with URL-encoded traversal (e.g., `%2e%2e%2f`) after normalization
- Paths with mixed-case scheme bypass (e.g., `JavaScript:`, `DATA:`) — case-insensitive check
- `media_path`, `image.media_path`, `images[].media_path`, or `images[].by_page.*.media_path` values NOT starting with `/.spec/` or `/public/`

This gate reuses the same safety patterns as `dev-build-astro/subroutines/phases/media-asset-integration.md`.

### Gate 4: Structural Validation

For each composition file:
1. Verify `$schema` field is present (`composition-v1` or `template-composition-v1`)
2. Verify `sections` array is non-empty
3. Verify `order` values are sequential (1, 2, 3, ... with no gaps)
4. Verify every section has a `component` field
5. Verify every section in CUSTOM compositions declares exactly one authority branch: `content_source` (single writer section ID, ordered non-empty list of writer section IDs, or the literal `"props"` marker) or `dataSource`. A section declaring two branches — including `content_source` alongside `dataSource`, or `"props"` inside a list — -> `HALT: CONTENT_AUTHORITY_AMBIGUOUS: [page, section_order]`; an empty list -> `HALT: CONTENT_SOURCE_EMPTY_LIST: [page, section_order]` and a repeated list entry -> `HALT: CONTENT_SOURCE_DUPLICATE: [page, source_id]`.
6. Verify every section in template compositions declares exactly one authority branch: `content_mapping` (same ID, ID list, or `"props"` marker forms) or `dataSource`.
7. When `props` is present: verify it is a plain JSON object (not a string, array, or null)
8. When `images` is present: verify it is an array of objects each with `slot` (string) and `media_path` (string); on a custom composition every entry also requires `alt` — a missing `images[].alt` is a shape finding; on a `template-composition-v1` section an entry may instead carry `by_page`, an object keyed by `pages[]` member unit IDs with each member value a `{ media_path, alt }` record — a `by_page` key not in the template's `pages[]`, or a member value missing `media_path` or `alt` or not a record, is a shape finding; verify no duplicate `slot` values within a section
9. When `images` is present: every `media_path`, including each `by_page` member `media_path`, must pass the same path-safety checks as Gate 3
10. When `background` or `bodyBackground` carries a string value: verify it resolves to a background name declared in the design system at `design_system_path` — a legacy `bg-surface-<name>` value matches declared name `<name>`. `bodyBackground` accepts only a declared name. An unmatched string -> `HALT: BACKGROUND_UNDECLARED: [page, section_id or body]`. Omitted/empty `background` and `{ "component_owned": ... }` values need no name check.
11. When `videos` is present: verify it is an array of objects each with `slot` (string) and `use_id` (string); verify no duplicate `slot` values within a section; verify each `use_id` names a use declared in the project's `video-uses.json`/`video-map.json`. `use_id` is an identifier, not a path — Gate 3 does not apply to it. A video declared through `images[]` -> `HALT` listing the entry.

### Gate 4.5: Template Atom Validation

For each template composition file:

1. **Anti-pattern check:** If all content sections use the same generic content-body component and `_component-map.json` contains more specific block-level components that match identifiable content shapes, emit WARN: `Template [TYPE] maps all N content sections to [component] — consider atom decomposition using available components: [list]`
2. **Atom reference check:** When `content_atoms` is present, verify every `atom` value exists as a key in `_component-map.json`. Invalid references → **HALT** with explicit list.
3. **Atom structure check:** When `content_atoms` is present, verify each entry has `role` (string), `atom` (string matching `comp-*` pattern), and `condition` (`"always"` or `"when_present"`). Malformed entries → **HALT**.
4. **Role vocabulary check:** Verify each `role` resolves to `.claude/skills/_shared/schemas/section-shape-contract.ts`. Unregistered roles → `HALT: SECTION_SHAPE_UNDECLARED: [page]/[sectionId] role=[role]`.

### Gate 4.6: Section Shape Declaration

For every content-rendering composition section:

1. In atom mode, every `content_atoms[].role` value is the section-shape declaration for that atom.
2. In legacy non-atom mode, the section must declare top-level `shape: "<role>"`.
3. Every declared role must resolve to `.claude/skills/_shared/schemas/section-shape-contract.ts`.
4. Missing or unresolved roles → `HALT: SECTION_SHAPE_UNDECLARED: [page]/[sectionId] role=[missing-or-value]`.

### Gate 4.7: Component Shape Membership

Runs as its own command beside Gates 12/13 — never inside `check-candidate-bindings.js`:

```
bun .claude/skills/design-create-compositions/scripts/check-section-shape-membership.js <compositions> <component_map>
```

`<compositions>` is one composition file or the compositions output directory (compositions are read from its `custom/` and `templates/` directories). Pass the resolved `component_map` file path from the finalize handoff as `<component_map>`.

1. **Section pass:** For every section, collect role↔component pairs — `content_atoms[].{role, atom}` when the array is present (each role checks its own `atom` component, never the section wrapper's `component`), else `{roles: [shape], component: section.component}`; role-less or component-less pairs defer. For each pair whose component resolves to an entry in that map:
   - The entry must declare a non-empty `consumes_shape`; absent or empty → `HALT: COMPONENT_SHAPE_UNDECLARED: [page]/[sectionId] shape=[declared roles] component=[component]`.
   - Every declared role must appear in the entry's `consumes_shape`; any missing role → `HALT: COMPONENT_SHAPE_MISMATCH: [page]/[sectionId] shape=[missing roles] component=[component]`.
   - `[sectionId]` is the section's `consumer` id, else its scalar `content_mapping`/`content_source`, else `order:<n>`.
2. **Map sweep:** For every entry in the `_component-map.json` (the `component_map` input) that `componentRequiresShape` in `.claude/skills/_shared/schemas/section-shape-contract.ts` rules shape-required, `consumes_shape` must be present and non-empty. An absent or empty `consumes_shape` → `HALT: COMPONENT_SHAPE_UNDECLARED: [component]`.
3. **Deferrals:** An absent `_component-map.json` or a `component` with no map entry defers to the bindings check — this gate issues no refusal for them.

### Gate 5: Navigation Spec Validation

**Pre-check:** If `navigation.md` exists alongside the IA deliverable AND `_navigation-spec.json` is absent from the output directory → `HALT: MISSING_NAV_SPEC — navigation.md exists but _navigation-spec.json was not generated`. If `navigation.md` does NOT exist, skip this gate entirely.

When `_navigation-spec.json` exists in the output directory:

1. Verify `$schema` is `"navigation-spec-v1"`
2. Verify every `type: "link"` and `type: "cta"` item has a non-empty `href`
3. Verify every non-null `href` resolves to a URL in the IA site tree
4. Verify every non-null `href` passes scheme safety checks: reject `javascript:`, `data:`, `vbscript:`, `file:`, protocol-relative `//`, and control characters
5. Verify every `type: "dropdown"` has at least one group with at least one item
6. Verify every `type: "mega-menu"` has at least one category with at least one item
7. Verify non-clickable headers (`headerClickable: false`) do NOT appear as standalone pages in the IA
8. Verify each footer `columns[].links[]` entry is exactly one of `{label, href: string}` or `{label, href: null, action}` with `action` from the closed list `["consent-open"]` — refuse entries carrying both a route `href` and an `action`, neither, or an unlisted `action`, and refuse `action` on `desktop.items[]` entries and their nested items

Validation failures → **HALT** with explicit list.

### Gate 6: Consistency Check

Cross-reference compositions for consistency:
1. Image assignments should be semantically appropriate (no team photos on product pages)

Item 1 inconsistencies → WARN (not HALT) with list in validation report.

### Gate 7: Vocabulary Manifest Emission

Emit `_vocabulary-manifest.json` alongside composition deliverables. This is the **single authoritative vocabulary artifact** — no other skill emits competing vocabulary data. Downstream skills (`dev-build-astro`) validate their data files against this manifest; they do not produce their own.

Manifest rows are keyed by the **consumer ID** — the resolved `data[...]`/`data.sections[...]` key — never by a key derived from a heading. Normalize every section first: writer (`content_source`/`content_mapping` ID or ordered list), props-only (`"props"` marker), or canonical (`dataSource`); the consumer ID is the section's `consumer` field when present, else the bare source ID. Where several sections share one writer source, their binding refs pick each section's H3 slices, and each consumer ID is the data key, unique on a page.

**Process:**

1. For each composition file (custom + template), iterate all sections
2. For each section, emit one row keyed by its resolved consumer ID with `canonicalDataKey` equal to that ID: the section's `consumer` field when present, else the bare writer source ID (Gate 4 requires the field on multi-source and props-only sections). Writer rows carry `source: "wireframe"`; props-only rows carry `source: "props"`.
3. For each template section with `content_atoms`, include unique `role` values under a `roles` key on that section's manifest entry.
4. Run Gate 8 for each canonical or props-only section before manifest emission. Only canonical sections that pass Gate 8 may emit `source: "canonical"` entries with `projection`; only props-only sections that pass may emit `source: "props"` rows.
5. Write `_vocabulary-manifest.json` with schema:

```json
{
  "version": 2,
  "sections": {
    "hero": {
      "canonicalDataKey": "hero",
      "pages": ["homepage", "about"],
      "source": "wireframe"
    },
    "service-body": {
      "canonicalDataKey": "service-body",
      "pages": ["plumbing", "electrical"],
      "source": "wireframe",
      "sources": ["intro", "detail"]
    },
    "trust-stats": {
      "canonicalDataKey": "trust-stats",
      "pages": ["plumbing", "electrical"],
      "source": "props"
    },
    "specialty-body": {
      "canonicalDataKey": "specialty-body",
      "pages": ["plumbing", "electrical"],
      "source": "wireframe",
      "roles": ["section-intro", "body-prose", "callout", "related-links"]
    },
    "county-grouped-cities": {
      "canonicalDataKey": "county-grouped-cities",
      "pages": ["county-hub"],
      "source": "canonical",
      "projection": "county-grouped-cities",
      "variant": "default"
    }
  }
}
```

**Rules:**
- For N=1 sources, the manifest key IS the canonical data key — both are the kebab-case consumer ID (the bare section identifier by default)
- For a writer source shared by several sections, each section has its own row keyed by its consumer ID (`consumer` field, else bare source ID, unique on a page); there is no shadow row and no consumer count, and no key is derived from a heading prop
- Multi-source rows carry `sources` listing the ordered writer section IDs the consumer binds; props-only rows carry `source: "props"`
- `pages` lists every page slug that declares this consumer
- Canonical entries use `source: "canonical"` plus `projection` and `variant` fields. Absent `dataSource.variant` emits `"default"` — never for `related-page-routes`, whose rows always carry an explicit `--<page-route-slug>` variant because Gate 8 rejects an absent or `"default"` variant for that projection. `_vocabulary-manifest.json` remains `version: 2` unless a consumer hard-validates the `source` enum.
- When the same consumer ID appears across multiple compositions, merge `pages`
- No heading-text heuristic derivation is needed — the consumer ID is used directly
- `dataSource` and props-only manifest rows are emitted only after Gate 8 succeeds, so invalid rows cannot leak into downstream build steps.

**Failure mode:** Manifest emission failures are WARN (not HALT) — the manifest is a validation aid, not a structural dependency.

### Gate 8: Canonical Source Coherence

Normalize each section with `dev-build-astro/scripts/lib/composition/content-authority.js`. For props-only authority, run item 7. For canonical authority, run items 1–6 before Gate 7 writes any canonical manifest entry. Writer authority does not enter this gate:

1. **Mutual exclusion:** HALT if a `composition-v1` section has both `dataSource` and `content_source`, or a `template-composition-v1` section has both `dataSource` and `content_mapping`.
2. **Projection validation:** `dataSource.kind` must be `"canonical"`, `dataSource.source` must be `"navigation-spec-v1"`, and `dataSource.projection` must be a production projection in `.claude/docs/canonical-data-sources.md`: `county-grouped-cities`, `service-family-routes`, `location-family-routes`, or `related-page-routes`. Documented extension points are not production behavior.
3. **Variant validation:** `dataSource.variant` is optional. Absent or `"default"` uses the default dataset identity. A per-service-slug variant must match the production variant vocabulary in `.claude/docs/canonical-data-sources.md`. Unknown variants -> `HALT: CANONICAL_VARIANT_UNKNOWN: [section_id, variant_value]`. Exception: `related-page-routes` has no default identity — its per-consuming-page `--<page-route-slug>` variant is mandatory, and an absent or `"default"` variant -> `HALT: CANONICAL_VARIANT_UNKNOWN: [section_id, default]`.
4. **Nav-spec input presence:** For `county-grouped-cities`, `_navigation-spec.json` must expose a non-empty county slice: either `dropdown.groups[]` with at least one county-parent group, or `footer.columns[]` with county labels.
5. **Props compatibility:** Parse the consuming component's typed Props interface using the existing `dev-build-astro` Props parser surface where reusable. Extract a narrow shared helper only if no existing parser covers the need. HALT when the projection output shape cannot be assigned to the Props interface. Do not add a parallel `acceptedProjections` schema.
6. **Canonical link collections:** For a section with role `related-links`, `items` comes from the `related-page-routes` dataSource or a writer section's `binding.props.items: { "projection": "office-towns" }`. Reject a link collection supplied in composition `props`; the composition-coverage verifier makes the same check at build time.
7. **Props-only sections:** A section declared with the `"props"` marker (`content_source: "props"` or `content_mapping: "props"`) must still emit a normal component entry — its `consumer` key, the component, and resolved props. The resolved props must satisfy the component's required item fields and count (a stats band needs a non-empty `stats[]` with `value` and `label` per item). Use the shared `propsOnlyFieldErrors` helper in `dev-build-astro/scripts/lib/composition/section-contract.js` for required fields, stats count, and each stats item’s `value` and `label`. An empty stats payload or missing item field HALTs `SECTION_FIELD_EMPTY` naming the missing field or count.

Failures -> **HALT** with explicit projection, component, and source path details. Unknown projection names and empty source slices are blocking.

### Gate 9: Canonical Section Coherence

Run this read-only gate for canonical local-business sections after Gate 8:

1. `comp-section-service-area-grid` sections with `dataSource` must resolve at least one canonical city link for the selected projection and variant. Zero links -> `HALT: CANONICAL_LINKS_EMPTY: [section_id]`.
2. `dataSource.variant` must be known to the production variant vocabulary. Unknown variants -> `HALT: CANONICAL_VARIANT_UNKNOWN: [section_id, variant_value]`.

The validator does not mutate composition files. It only inspects the composition-map state written by the build subroutines.

### Gate 10: Composition Structure

Run this gate on every composition file, custom and template:

1. **One geo surface:** At most one geo surface per page, where a geo surface is a section with declared role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}` or a `binding.props` value `{ "projection": "<name>" }` with `<name>` a geo prop projection (`office-towns`). Otherwise -> `HALT: GEO_SURFACE_MULTIPLE: [page, section_ids]`.

Action position and presence follow the approved evidence — the composer never invents a closing CTA (see kit/contracts.md Candidate Binding, action-function rule).

### Gate 11: Orphan Section Coverage

On website blueprints Gate 14 covers this. On `blueprint: advertising-landing-page`, run these steps for every non-SECONDARY page:

1. Resolve the page's written file under `landing_copy_path` as the census names it.
2. Collect every `<!-- section: id -->` marker in the written file.
3. Require each marker id to match a source declared on a composition section — a scalar `content_mapping`/`content_source` value or any entry in its list, with conditional sections counting as receiving. A `"props"` marker declares no sources and is implicitly satisfied.
4. Require every declared writer source to resolve to a marker in the page's written file. A listed source with no matching marker -> `HALT: CONTENT_SOURCE_UNKNOWN: [page, source_id, section_order]`. Sources on conditional sections are exempt; conditional sections with no listed source present in the file are skipped only when all listed sources are absent — a partially present list -> `HALT: UNRESOLVED_CONTENT_SOURCE: [page, absent_source_id]`.

An unreferenced id or an unresolvable page file -> `HALT: ORPHAN_SECTION: [page, section_id]`.

### Gate 12: Candidate Bindings

Run the candidate-binding check over every composition file and every member page:

```
bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <content_path> <component_map> <asset_root> <ia_path> --component-root <component_root> --compositions <output_path> [--mockup <file>] [--component-library <file>]
```

Once per composition file (each `custom/[slug].json` and `templates/[type].json`); `<content_path>` is the content root, `<component_map>` is `_component-map.json`, `<asset_root>` is the filesystem root bound media values must exist beneath after the `/.spec/` or `/public/` prefix gate (a missing file fails `unresolved-ref`), `<component_root>` is the bound component root from the `component_root` input, and `<ia_path>` is the IA `architecture.md` path whose site tree supplies the known route set for link resolution (pass `-` when no IA file applies). A `matched` map entry's `astroComponent` resolves under `<component_root>` — never the map's folder; entries whose `status` is not `matched` are never read, and a `matched` entry that is empty, names a directory or a missing file, or has no bound `--component-root` reports `props-unavailable` as `<component>:unreadable` instead of reading a file. `--mockup` binds the composition unit's approved mockup markup: read `mockup_path` from `manifest.yaml` under `output_path` on the unit whose `path` equals this composition's relative path, resolve it repo-rooted, and pass it; `null` or absent means omit the flag (template units always carry `null`), and the flag is valid only on single-page compositions. `--component-library` binds the component library HTML for template units: pass `<component_library_path>/_component-library.html` on every `templates/[type].json` file; custom units omit it identically to `--mockup`, and the flag is valid only on template compositions. Each member page's `#frag` anchors then include the inner ids of the components that member mounts — the component map's `mount: "layout"` components, active-section components, and `always` content atoms. On each supplied website composition route, rendered consumer ids replace writer heading slugs as fragment anchors. Landing census keeps its existing anchor contract. `--compositions <output_path>` binds the compositions output root: every `custom/*.json` and `templates/*.json` under it adds the consumer ids of its active sections as `#frag` anchors on each page route it renders, the ids the build renders on section roots. A section offers `#<consumer id>` as its root anchor, so a sliced section whose consumer ID is the bare writer section id does offer `#<writer section id>` (a lock link to it resolves), and a section with a different consumer id never offers it, so a lock link to the writer id fails `unresolved-ref`.

On `blueprint: advertising-landing-page` the known route set and the content sources come from the landing copy census, so the IA positional is `-` and the census is passed by flag:

```
bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug <offer_slug>
```

`<landing_copy_path>` is both the content root (the census file's `##` headings supply the content sources) and the census dir, `<output_path>` is `<asset_root>`, and `--offer-slug` supplies the known routes: `/<offer_slug>` plus the legal pages.

Rules:

1. For template compositions the check runs once per `pages[]` member — the same `binding` is applied against each member page's own writer source inventory, so a blank `shown` prop fails on that page only.
2. A conditional section absent on a page is skipped for that page.
3. Each finding line names `page`, `consumerId`, `rule`, `target`, `producer`. Rules: `broken-relation`, `n1-unresolved`, `binding-invalid`, `props-misfit`, `blank-shown`, `unresolved-ref`, `id-collision`, plus the CLI-emitted `binding-missing`, `props-unavailable` and `error`. `binding-invalid` fires when the binding's consumer ID, component or ordered sources disagree with the normalized section authority, when a ref (or ref-list element) points at a source outside `binding.sources`, when a `binding.outside` declaration is malformed (not an object map of prop -> non-blank producer name), when a `binding.settings` declaration is malformed (not a list of non-blank strings), when a listed settings path is bound by a ref or a projection or names no composed value (a `binding.props` literal or a `section.props` value), or when a raw prop value carries `projection` together with `ref` or `literal` — one prop holds one source. `props-unavailable` fires when a `matched` component-map entry is unreadable — no bound component root, an empty `astroComponent`, a missing path, a directory, an unparseable file, or an `interface Props` yielding no props — as `<component>:unreadable`; a declared Props contract never silently disables. `id-collision` fires when an active section's consumer id equals an id in the page's bound markup (the `--mockup` file, or a template member's mounted component inner ids) on an element that is not a `data-section` root; the `data-section` root carrying that id is expected. It also fires when two non-canonical writer sections on one page resolve to one consumer ID (each section's `consumer` field, else its bare source ID). In landing-copy files (the `write-draft-landing-copy` contract's `Landing Page Copy:` title) `##` and `###` headings are structural labels, not required copy units. Findings route to `design-create-compositions`. Writer units no binding claims print as `EVIDENCE <page> <consumerId> unbound-unit <target> <producer>` — a record for the report, never a finding.

Any finding -> **HALT** listing every finding line. `EVIDENCE` lines never halt. Read them and decide per page whether required content is missing. Record each page's choice, reason and evidence targets in `_composition-notes.md`:

```
EVIDENCE-CHOICE <page> choice=<kept|missing> reason=<why> evidence=<comma-separated targets>
```

`kept` means the composition carries the content the page needs. For `missing`, repair the composition and rerun the check before completing validation, then update the record with the current choice and evidence. Carry the evidence lines into the report regardless of the choice. Findings are never HALT-skipped silently.

After writing the records, rerun each Gate 12 command with `--coverage-log <output_path>/_composition-notes.md`. This validates record presence, allowed keys and choice states, nonblank reasons and evidence references for that command’s pages with evidence. Repair any record errors before completing validation. It never judges the choice or the reason’s wording.

### Gate 13: Action Function

Reuse Gate 12's selected input shape over every composition file and every member page, adding the action-function flags. On website blueprints:

```
bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <content_path> <component_map> <asset_root> <ia_path> --component-root <component_root> --compositions <output_path> --business <business_data_path> [--phone V] [--email V] [--forms-config P] [--intake-root R] [--mockup F] [--component-library F]
```

On `blueprint: advertising-landing-page`, retain the census flags and the `-` IA positional:

```
bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug <offer_slug> --business <business_data_path> [--component-root <component_root>] [--phone V] [--email V] [--forms-config P] [--intake-root R] [--mockup F]
```

Beyond the Gate 12 rules, the CLI emits findings under rules `placeholder-target` (blank or placeholder link/form-action target), `contact-mismatch` (phone/email props and `tel:`/`mailto:` hrefs disagreeing with the business source), `action-missing` (a `cta`-role section showing no action prop, target suffixed `condition-resolved` when a conditional section's sources are present), `form-provenance` (a wired form action matching zero or 2+ `forms.yaml` entries on its page route + action — an entry matches when its `source` normalizes to the page route and its `action` equals the wired value — and a bound literal provider marker (`{ literal: "formspark" }`) matches entries on (`provider`, `source` route), resolving its `form_key` through the matched entry's receipt under `--intake-root`, where an unready receipt fails `form-provenance` — or a matched entry whose `source_ref` provision receipt does not resolve under `--intake-root`), and fragment `unresolved-ref` (a `#frag` or `/route#frag` target whose anchor is missing on a known page).

- `--phone` carries the main number. Use the main phone from `business/info.md` on website blueprints and the landing copy's phone on `advertising-landing-page` when the copy has one.
- `--business` carries `business_data_path`. Nonblank `offices[].phone` entries in `facts/gbp-profiles.yaml` join any `--phone` value in the allowed set. Phone checks run whenever either source supplies a number. A malformed record stops the check.
- `--email` enables email checks against the value from the business profile lane (for example, `email` in `business/info.md` under `/.spec/shared/business/`). See `_shared/business-data-discovery.md`.
- `--forms-config` points at `forms.yaml` (the forms provenance ledger per `_shared/schemas/forms-config.md`) and requires `--intake-root`, the root each matched entry's `source_ref` resolves under — the provision receipt path, resolved exactly as intake refs were. A wired form with absent or valid provenance prints `UNVERIFIED <page> <consumerId> delivery-unverified <action>` — a record, not a finding; delivery unproven is never an unwired form. Valid provenance does not prove delivery.
- `--mockup` binds the same approved mockup file as Gate 12 for this composition unit; pass it identically or omit it identically.
- `--component-library` binds the same component library file as Gate 12 for template units; pass `<component_library_path>/_component-library.html` identically or omit it identically.
- No provider call is made in this gate; the form-integration structure, provenance, consented-delivery and browser stages apply at their own boundaries.
- Conditional actions are checked where their condition applies: a conditional section absent on a page is skipped (Gate 12 rule 2); a required action missing after its condition resolves fails.

Any finding -> **HALT** listing every finding line. `UNVERIFIED` lines never halt.

### Gate 14: Page Data Check

On website blueprints, run the page data build in check mode over the whole set. Run it last, on the composition files this phase hands on:

```
bun .claude/skills/dev-build-astro/scripts/derive-page-data.ts --check --writer-content <content_path> --compositions <output_path> --component-map <component_map> --meta-mapping <meta_mapping_path> --page-plan <page_plan_path>
```

Run it from the repository root and pass each path relative to that root, so `/.spec/...` becomes `.spec/...`. It derives every page the way the build does and writes nothing. An image slot with no photo yet passes, since the next phase fills it.

Exit 1 -> **HALT** listing every printed line. `ORPHAN_CONTENT` names written copy no prop takes, by file and line. Bind it. A text field holds the writer's Markdown lines whole: paragraphs, lists, tables with header and separator, quotes and H3 headings, in writer order, on template and custom pages alike. A label field (`ctaText`, `submitLabel`, `formTitle`) never takes a list, table, quote or heading; such a line with no other field is named here. `SCALAR_CLAIM_TIE` names scalar props competing for the same writer lines (or link-pair halves resolving to different links). Split the competing refs so each line has one owner; never settle a tie by prop order.

## Output

Write `_composition-notes.md` at the output path. Include Orphan Section Coverage only on `advertising-landing-page` and Page Data Check only on website blueprints.

```markdown
# Composition Validation Report

## Coverage
- CUSTOM pages: N/N covered
- Template types: N/N covered
- SECONDARY pages: N excluded (prose wrapper)

## Component References
- All references valid: YES/NO
- Invalid references: [list if any]

## Path Safety
- All paths safe: YES/NO
- Unsafe paths: [list if any]

## Structural Validation
- All compositions well-formed: YES/NO
- Issues: [list if any]

## Atom Validation
- Templates with atom decomposition: N/N
- All-content-body anti-pattern: [list if any]
- Invalid atom references: [list if any]
- Unregistered roles: [list if any]

## Navigation Spec
- Navigation spec present: YES/NO
- All hrefs valid: YES/NO
- All dropdown/mega-menu groups non-empty: YES/NO

## Family Assignment
- Assignment check passed: YES/NO
- Errors: [list if any]

## Canonical Source Coherence
- dataSource sections checked: N
- All canonical projections valid: YES/NO
- Invalid canonical sources: [list if any]

## Canonical Section Coherence
- canonical local-business sections checked: N
- All canonical section data valid: YES/NO
- Invalid canonical sections: [list if any]

## Composition Structure
- Compositions checked: N
- All pages declare at most one geo surface: YES/NO
- Violations: [list if any]

## Orphan Section Coverage
- Written pages checked: N
- All written sections referenced by a composition: YES/NO
- Orphan sections: [list if any]

## Candidate Bindings
- Pages checked: N (every `pages[]` member and every custom page)
- All candidate bindings pass: YES/NO
- Findings: [one line each — page, consumerId, rule, target, producer]
- Evidence: [EVIDENCE lines]
- Coverage choices: [one EVIDENCE-CHOICE record per page with evidence]

## Action Function
- Pages checked: N (same pages as Gate 12)
- All action checks pass: YES/NO
- Findings: [one line each — page, consumerId, rule, target, producer]
- Delivery unverified: [UNVERIFIED lines, or none]

## Page Data Check
- Sets checked: N
- All sets derive clean: YES/NO
- Findings: [every printed line on exit 1, or none]

## Consistency Warnings
- [list of non-blocking warnings]
```

## Validation

- [ ] Family assignment check run with the resolver CLI; any error halted and routed to its producer
- [ ] All CUSTOM pages have composition files
- [ ] All template types have composition files
- [ ] All component references are valid
- [ ] All media paths pass safety check
- [ ] All composition files are structurally valid
- [ ] Atom references and role vocabulary validate when `content_atoms` is present
- [ ] Navigation spec validated (when present)
- [ ] Canonical Source Coherence validated for all `dataSource` sections
- [ ] Canonical Section Coherence validated for local-business canonical sections
- [ ] Composition Structure validated (one geo surface per page)
- [ ] Orphan Section Coverage validated against written section markers (landing blueprint only; website blueprints are covered by the Page Data Check)
- [ ] Candidate Bindings check ran over every composition file and every member page, all findings halted
- [ ] Action Function check ran with the flagged CLI over every composition file and every member page; findings halted, delivery-unverified lines recorded
- [ ] Page Data Check ran last with `--check` over the whole set on website blueprints; exit 1 halted with every printed line
- [ ] Vocabulary manifest written to `_vocabulary-manifest.json` with canonical keys for all section types
- [ ] Validation report written to `_composition-notes.md`
