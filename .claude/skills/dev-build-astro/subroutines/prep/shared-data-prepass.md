---
name: prep/shared-data-prepass
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer pre-pass for content extraction. Produces all shared
  data artifacts before any batch runs: navigation.json, site-chrome.json,
  derived canonical datasets, and meta-lookup.json.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
  optional:
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, all outputs write under src/offers/<slug>/data/ and src/data/shared/ stays read-only; when absent, paths are unchanged."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (JSON files from design-create-compositions)"
    - key: ia_path
      type: path
      description: "Path to project IA document (fallback navigation source)"
    - key: meta_mapping_path
      type: path
      description: "Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)"
    - key: design_system_path
      type: path
      description: "Path to design system deliverable. Its recorded logo path overrides the brand-assets lane."
    - key: site_media_map_path
      type: path
      description: "Path to the committed site-media-map.json from phases/site-media-map. logo.src and favicon resolve through its url entries (media/brand/<basename>); default <output_path>/public/site-media-map.json."
    - key: business_data_path
      type: path
      description: "Repo-root shared business data directory; passed through to emit-site-chrome's --business-root. Absent means the script default applies."
outputs:
  - key: navigation_json_path
    type: path
    description: "src/data/shared/navigation.json"
  - key: site_chrome_json_path
    type: path
    description: "src/data/shared/site-chrome.json carrying header, footer, logo, and contact chrome"
  - key: shared_datasets
    type: array
    description: "Paths of generated shared datasets under src/data/shared/ (<projection>.json, <projection>--<variant>.json, meta-lookup.json)"
---

# Subroutine: prep/shared-data-prepass

## Purpose

Produce every shared data artifact that page-parallel content extraction consumes. This subroutine is the single writer for `src/data/shared/`: navigation, site chrome, derived canonical datasets, and the meta-mapping lookup. Running it before any batch removes the multi-writer hazard on shared files.

## When to Use

Invoke before any content-extraction batch, in a single-writer context. Page workers spawned by `phases/content-extraction` consume these outputs read-only and MUST NOT rewrite them.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, all outputs write under `src/offers/<slug>/data/` and `src/data/shared/` stays read-only. |
| `composition_maps_path` | path | No | Path to composition maps directory (JSON files from design-create-compositions) |
| `ia_path` | path | No | Path to project IA document (fallback navigation source) |
| `meta_mapping_path` | path | No | Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description) |
| `design_system_path` | path | No | Path to design system deliverable. Its recorded logo path overrides the brand-assets lane. |
| `site_media_map_path` | path | No | Committed `site-media-map.json` from `phases/site-media-map`; logo/favicon resolve through its `url` entries |
| `business_data_path` | path | No | Repo-root shared business data directory; passed through to emit-site-chrome's `--business-root`; absent means the script default applies |

## Process

### Offer-Scoped Outputs

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/` and every output path below resolves under it: navigation goes to `src/offers/<slug>/data/navigation.json`, site chrome to `src/offers/<slug>/data/site-chrome.json`, canonical datasets to `src/offers/<slug>/data/<projection>.json` and `src/offers/<slug>/data/<projection>--<variant>.json`, and the meta lookup to `src/offers/<slug>/data/meta-lookup.json`. `src/data/shared/` is read-only for the offer run: read existing shared artifacts from it when needed, but write nothing there. When `offer_slug` is absent, every path below resolves under `src/data/shared/` exactly as written.

### Step 1: Navigation Structure Extraction

When `composition_maps_path` is provided, check for `_navigation-spec.json`:

**If `_navigation-spec.json` exists:**
Generate `src/data/shared/navigation.json` with full hierarchy:
```json
{
  "logo": { "src": "/media/brand/logo.svg", "alt": "Business Name" },
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      {
        "label": "Services", "href": "/services", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/plumbing" }
            ]
          }
        ]
      },
      { "label": "Contact", "href": "/contact", "type": "cta" }
    ]
  },
  "mobile": { "strategy": "accordion", "items": "inherit" },
  "cta": { "text": "Get Started", "href": "/contact" }
}
```

Structured navigation JSON must preserve:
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
  "logo": { "src": "/media/brand/logo.svg", "alt": "Business Name" },
  "links": [
    { "text": "Home", "href": "/" },
    { "text": "Services", "href": "/services" }
  ],
  "cta": { "text": "Get Started", "href": "/contact" }
}
```

### Step 2: Verify Navigation Parity

When `_navigation-spec.json` was used as the source (non-fallback path), compare the generated `navigation.json` against the source `_navigation-spec.json`:

1. **Href completeness:** Every `href` in `_navigation-spec.json` must appear in `navigation.json`
2. **Hierarchy preservation:** Dropdown groups and mega-menu categories must be structurally preserved (not flattened)
3. **Label fidelity:** All labels must be verbatim — no renaming, truncation, or case changes
4. **Mobile strategy match:** `mobile.strategy` in output must match the source spec
5. **Href safety:** reject unsafe href schemes (`javascript:`, `data:`, `vbscript:`, `file:`, `//`) and control characters

Mismatches -> `HALT: NAV_PARITY_DRIFT — [summary of differences]` with a diff of the specific fields that diverge.

> **Concurrency note:** `src/data/shared/navigation.json` is generated here in a single-writer pre-pass before page-parallel extraction begins. Page workers MUST NOT rewrite shared navigation artifacts.

### Step 3: Derived Canonical Datasets

When `composition_maps_path` is provided, read `_vocabulary-manifest.json` after navigation parity succeeds and before page-parallel extraction begins.

1. If the manifest has zero entries with `source: "canonical"`, no-op and log `INFO: No canonical dataSource entries declared`.
2. For each canonical entry, dispatch by `projection` and `variant`.
3. Production projection: `county-grouped-cities`.
   - Source: `_navigation-spec.json` with `$schema: "navigation-spec-v1"`.
   - Input slice: county-parent `desktop.items[].groups[]` from dropdown navigation, or `footer.columns[]` with county labels. Footer `action` entries (`href: null`) are skipped by the slice.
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
   - Mandatory per-consuming-page variant `--<page-route-slug>`, where `<page-route-slug>` is the consuming page's full route path with slashes stripped and segments kebab-joined (`/bed-bugs/amherst-ny` -> `bed-bugs-amherst-ny`; the root route `/` uses `home`). A bare or `default` variant -> `HALT: CANONICAL_VARIANT_UNKNOWN`.
   - Input slice: the first navigation container whose normalized hrefs include the consuming page's route, resolved in order dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]`. Footer `action` entries (`href: null`) are skipped by the slice. A page resident in no container -> `HALT: CANONICAL_VARIANT_UNKNOWN`.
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

### Step 4: Meta-Mapping Lookup Generation

When `meta_mapping_path` is absent, no-op and log `INFO: meta_mapping_path absent - skipping meta-lookup generation`. Do not write `src/data/shared/meta-lookup.json`.

When `meta_mapping_path` is present, parse the seo-planning mapping before page-parallel extraction begins:

1. Parse the markdown Quick Reference Table whose columns are `Page URL`, `Title Tag`, and `Meta Description`.
2. If the Quick Reference Table is absent, parse the Page-by-Page Mapping tables with `URL`, `Title Tag`, and `Meta Description` rows.
3. Normalize each route key by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.
4. Write `src/data/shared/meta-lookup.json` as a route-keyed object whose values are `{ "title": "...", "description": "..." }`.

`meta-lookup.json` is a build-time intermediate. Keep the normalization rule in sync with `test-verify/subroutines/verify/meta-content-coverage.md`, which uses the same route-key comparison for render-layer assertions.

Run this inside the same single-writer pre-pass window as navigation generation and canonical dataset generation. Page workers MUST NOT rewrite `src/data/shared/meta-lookup.json`.

### Step 5: Site Chrome Generation

Write `src/data/shared/site-chrome.json` as a plain JSON document with exactly four top-level keys: `header`, `footer`, `logo`, `contact`.

```json
{
  "header": {
    "logo": { "src": "/media/brand/logo.svg", "alt": "Business Name" },
    "items": [ /* desktop items from navigation.json */ ],
    "cta": { "text": "Get Started", "href": "/contact" }
  },
  "footer": {
    "columns": [ /* footer.columns[] from _navigation-spec.json when present */ ]
  },
  "logo": { "src": "/media/brand/logo.svg", "alt": "Business Name" },
  "contact": {
    "offices": [ /* one per recorded office; written by emit-site-chrome */ ],
    "phone": "...",  /* written by emit-site-chrome from offices[0] */
    "address": "...",  /* written by emit-site-chrome from offices[0] */
    "email": "...",
    "hours": "..."
  }
}
```

**Header chrome:** carry the resolved logo (below), the `desktop.items` hierarchy from `navigation.json`, and the `cta` entry.

**Footer chrome:** carry `footer.columns[]` from `_navigation-spec.json` when the spec provides them; otherwise carry the flat link list from `navigation.json`. Footer `action` entries (`{label, href: null, action}`) are carried unchanged into `site-chrome.json`.

**Logo resolution order:**
1. When `design_system_path` is provided and the deliverable's `design-system.md` frontmatter `logo:` records a file path, that recorded path wins and is used verbatim as `logo.src` (the site-media publisher declares the same file as a brand-lane member via `--design-system` and rewrites the recorded path at publish).
2. When the recorded logo value is the `"text logo"` flag, emit `{ "type": "text", "text": <business name> }` instead of a `src`.
3. Otherwise resolve from the brand-assets lane through the committed `site-media-map.json`: the brand-assets file's identity maps to a `media/brand/<basename>` url; set `logo.src` to that map `url`. The bytes are published under `public/media/brand/` by `phases/site-media-publish` at finalize; this step declares the URL only.
4. When no logo source resolves, emit `{ "type": "text", "text": <business name> }` and log `INFO: no logo asset resolved - using text logo`.

**Contact chrome:** in the initial write, the step writes the non-record `contact` fields from the business profile lane `/.spec/shared/business/` (per `_shared/business-data-discovery.md`, e.g. `business/info.md`): `email`, `hours`, `serviceArea`, `form` when sources exist; omit keys with no source value. The step then runs the script to fill the record-sourced fields:

```sh
bun .claude/skills/dev-build-astro/scripts/emit-site-chrome.ts --site-chrome <resolved site-chrome.json path> [--business-root <dir>]
```

`<resolved site-chrome.json path>` is `src/data/shared/site-chrome.json` unbound and `src/offers/<slug>/data/shared/site-chrome.json` when `offer_slug` binds. `--business-root` is passed only when `business_data_path` resolves; otherwise the script's own default applies. The script patches `contact.offices` with one entry per `.spec/shared/business/locations/*/` record (fields per the emitted shape), sets scalar `contact.phone`/`contact.address` from `offices[0]` (deleting the scalar keys when the list is empty), removes the contact block under `footer`, and exits `SITE_CHROME_MISSING` when the file is absent — so it runs after the file's first write, never as its creator. Zero recorded offices emits `contact.offices: []`; it is not a HALT.

**Favicon:** layouts declare the map's `favicon_url` value (the `media/brand/` destination for the `favicon*` asset); when the map's `favicon_url` is null, layouts omit the favicon link. This step declares no literal `/favicon.*` or `/images/brand/` path.

**Business name:** read from the same business profile lane; it feeds `logo.alt` and the text-logo `text` value.

## Output

Under `src/data/shared/` when unbound, under `src/offers/<slug>/data/` when `offer_slug` is bound:

- `src/data/shared/navigation.json` — structured navigation
- `src/data/shared/site-chrome.json` — header, footer, logo, contact chrome
- `src/data/shared/<projection>.json` / `src/data/shared/<projection>--<variant>.json` — canonical datasets declared by `_vocabulary-manifest.json`
- `src/data/shared/meta-lookup.json` — route-keyed meta lookup (only when `meta_mapping_path` was provided)

## Validation Checklist

- [ ] `navigation.json` written and parity-verified against `_navigation-spec.json` (non-fallback path)
- [ ] All canonical `dataSource` entries produced a dataset file or HALTed with the declared code
- [ ] `meta-lookup.json` written only when `meta_mapping_path` was provided
- [ ] `site-chrome.json` carries exactly `header`, `footer`, `logo`, `contact`
- [ ] Logo src came from the design-system recorded path, the brand-assets lane, or the text-logo fallback — never a hardcoded literal
- [ ] `contact.offices` written from `locations/*/` records (empty list when none); `footer.contact` absent; scalar `contact.phone`/`contact.address` match `offices[0]` when the list is non-empty
- [ ] All writes happened in this single-writer pre-pass; no page worker rewrites shared artifacts
- [ ] When `offer_slug` is bound, all outputs are under `src/offers/<slug>/data/` and `src/data/shared/` is byte-identical before and after the run

When `offer_slug` is bound, the default map is `<output_path>/public/offers/<slug>/site-media-map.json`. Forward the same `offer_slug` to map, publish and check. An explicit `site_media_map_path` overrides that default and must be forwarded as `--map-path` to all three commands.
