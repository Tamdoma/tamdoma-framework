---
name: phases/media-asset-integration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Consume a media manifest JSON and map user-provided photos to service,
  location, and general page data files. Includes security validation,
  semantic safety checks, and photo treatment application.
inputs:
  optional:
    - key: media_manifest_path
      type: path
      description: "Path to media manifest JSON (media-manifest-v1 schema)"
    - key: media_manifest_mode
      type: enum
      values: [require, skip]
      description: "require or skip. Controls behavior when manifest is absent; absent manifest defaults to skip."
    - key: component_library_path
      type: path
      description: "Path to component library directory (contains _component-map.json). Required for image variant selection."
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. Used for image variant selection only; the site-media publisher owns all byte provisioning."
    - key: design_system_path
      type: path
      description: "Path to design system directory (contains tokens.yaml). Used for photo treatment token precedence. Its recorded logo path overrides the brand-assets lane."
    - key: site_media_map_path
      type: path
      description: "Path to the committed site-media-map.json from phases/site-media-map. Manifest src/hero/gallery values are source identities resolved through this map at publish."
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, data files resolve under src/offers/<slug>/data/; when absent, paths are unchanged."
outputs:
  - key: service_data_files
    type: array
    description: "Service data files updated with galleryImages field"
  - key: location_data_files
    type: array
    description: "Location data files updated with facility gallery images"
  - key: page_data_files
    type: array
    description: "General page data files updated with hero/background and gallery image fields"
  - key: validation_report
    type: string
    description: "Media asset integration validation report"
---

# Subroutine: phases/media-asset-integration

## Purpose

Consume a media manifest JSON and map user-provided photos to service, location, and general page data files. This is Phase 4D of dev-build-astro, executed after content extraction (Phase 4C).

Supplied manifest `src`, `hero`, and `gallery` values are `source_identity` strings (pool `source_path` or bundle `delivered_path`) — never literal `/images/` or `/media/` paths. `phases/site-media-publish` resolves each identity to a `site-media-map.json` `url` when it publishes bytes; this subroutine records the identities.

## When to Use

Invoke during content extraction or as a standalone subroutine dispatch. Controlled by `media_manifest_mode` (default: `skip`).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `media_manifest_path` | string | No | Path to media manifest JSON (media-manifest-v1 schema); `src`/`hero`/`gallery` values are source identities resolved through `site-media-map.json` |
| `media_manifest_mode` | enum | No | `require` or `skip`. Controls behavior when manifest is absent. `skip` (default) proceeds without photo integration. |
| `component_library_path` | string | No | Path to component library directory (contains `_component-map.json`). Required for Step 0.5 image variant selection. Inherited from the parent dev-build-astro handoff. |
| `media_path` | string | No | Path to user-provided photos directory. Used by Step 0.5 to determine which sections get image variants. Inherited from the parent dev-build-astro handoff. |
| `design_system_path` | string | No | Path to design system directory (contains `tokens.yaml`). Used by Step 3C for photo treatment token precedence. Its recorded logo path overrides the brand-assets lane resolved by the publisher. Inherited from the parent dev-build-astro handoff. |
| `site_media_map_path` | string | No | Path to the committed `site-media-map.json` from `phases/site-media-map`. The identities this subroutine records resolve through it at publish. |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, data files resolve under `src/offers/<slug>/data/`. |

## Process

### Offer-Scoped Outputs

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/`. Consequences for the steps below:

- Every data-file resolution that would be `src/data/<family>/<slug>` resolves to `src/offers/<slug>/data/<family>/<slug>` instead. A manifest key that collides with a hub file of the same name updates the offer file only; the hub file stays byte-identical.
- Manifest `src`/`hero`/`gallery` values are recorded as source identities exactly as supplied; the publisher scopes their destinations under `public/offers/<slug>/media/` at publish.
- `src/data/` and `public/` are byte-identical before and after this subroutine's run; this subroutine writes offer data files only, never `public/` bytes. All media byte provisioning, including brand assets, is owned by `phases/site-media-publish`.

When `offer_slug` is absent, every path resolves exactly as written.

### Step 0.5: Image Variant Selection (when `_component-map.json` has image variants)

Before processing the media manifest, check `_component-map.json` for image variant metadata:

1. Read `_component-map.json` from `component_library_path`
2. Identify components with `imageVariant` or `imageVariantOf` fields
3. For each section that has both a base and image variant:
   - If `media_path` is available and a suitable image exists for this section's purpose: select the image variant (e.g., `comp-section-{root}-image`)
   - Otherwise: select the base variant (e.g., `comp-section-{root}`)
   - Build ONLY the chosen version as an Astro component, not both
4. When selecting the image variant, apply `imageTreatment` metadata from the component map entry to the built component's image styling (object-fit, overlay, filter, aspect ratio, crop gravity)

Document the variant selection decisions in the execution log.

Video uses arrive typed via the bundle adapter's `video_groups[]` (`resolveReviewedBundle`), never through `media_path` or `images[]`; component markup for video uses follows `design-create-mockup/kit/video-playback.md` role rules (`background` deferred-load + reduced-motion poster, `content` native controls + `<track kind="captions">`).

### Step 1: Condition Check (Fail-Closed)

| `media_manifest_path` | `media_manifest_mode` | Behavior |
|------------------------|-----------------------|----------|
| Present + valid file | any | Proceed to Step 2 |
| Present but file missing | any | **HALT: INVALID_INPUT: media_manifest_path - file not found** |
| Present but invalid JSON | any | **HALT: INVALID_INPUT: media_manifest_path - invalid JSON** |
| Absent/null | `require` | **HALT: MISSING_INPUT: media_manifest_path - manifest is required (media_manifest_mode=require). Set mode to 'skip' to proceed without photos** |
| Absent/null | `skip` (default) | **No-op** for photo integration + emit `INFO: media_manifest_mode=skip - skipping photo integration` |

**Default mode is `skip`:** when no manifest is provided, the subroutine emits the INFO line and proceeds without photo integration. Handoffs that require the halt behavior must explicitly set `require`.

**Provisioning:** none. The site-media publisher (`phases/site-media-map` + `phases/site-media-publish`) owns all media byte destinations and brand assets; this subroutine writes data-file fields only.

### Step 2: Validate Manifest

1. Parse JSON from `media_manifest_path`
2. Verify `$schema` is `media-manifest-v1`
3. Verify top-level keys exist: `services`, `locations`, `shared`
4. If `pages` key is present, validate its entries
5. If validation fails -> **HALT** with specific error describing what's missing

### Step 3: Security Validation (BLOCKING)

Scan ALL `src`, `hero`, and `alt` values in `manifest.services`, `manifest.locations`, `manifest.shared`, and `manifest.pages` (if present).

**HALT** if any value matches:
- `https?:` (external HTTP/HTTPS)
- `//` (protocol-relative URLs)
- `data:` (data URIs)
- `javascript:` (script injection)
- `../` (path traversal)

Only safe local identity strings are permitted (pool `source_path`, bundle `delivered_path`, or composition `media_path` values).

**Validation command:**
```bash
grep -E '"(hero|src|alt)"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <manifest_path>
```
Must return empty (exit code 1). Any match is a **blocking failure**.

### Step 3B: Semantic Safety Validation

After security validation passes, check semantic safety fields:

1. **`needs_photography` consistency check:**
   - For each service where `needs_photography: true`:
     - If `hero` or `gallery` paths are also present -> emit `WARN: Service '<slug>' has needs_photography=true but also has photo paths - photo paths will be ignored`
     - Ensure this service will NOT receive any photo assignments in Step 4

2. **`confidence` flagging:**
   - For each service where `confidence` is `"category-only"` -> emit `WARN: Service '<slug>' has category-only confidence - photos may not match this specific service. Review recommended.`
   - For each service where `confidence` is `"fallback"` -> emit `WARN: Service '<slug>' has fallback confidence - generic/stock photos assigned. Review recommended.`

3. **Filename-based provenance detection:**

   | Keyword in filename | Meaning | Action |
   |---------------------|---------|--------|
   | `generic`, `stock`, `placeholder` | Non-specific imagery | Emit `WARN` if `confidence` is not set to `fallback` |

### Step 3C: Apply Photo Treatment Fields from Manifest

When manifest entries include optional treatment fields (`objectFit`, `aspectRatio`, `overlay`, `filter`, `objectPosition`), apply them to the built Astro component's image styling.

**Precedence rules** (highest to lowest):
1. **Manifest-level treatment fields** - per-service/per-location/per-page overrides from the manifest (e.g., a specific hero needs `objectPosition: "top"` to frame the subject)
2. **Component-map `imageTreatment`** - from `_component-map.json` image variant entries (design-phase defaults)
3. **Design system `photo_treatment` tokens** - brand-level defaults from `tokens.yaml` (read from `design_system_path`, if `photo_treatment` section exists)
4. **CSS defaults** - `object-fit: cover`, no overlay, no filter

For each image in the built output:
1. Start with component-map `imageTreatment` values (if the component has them)
2. Override with any manifest-level treatment fields present on that entry
3. Apply the result to the `<img>` element and its container (overlay as absolute-positioned layer, filter on the img, object-fit/position as inline styles or Tailwind classes)
4. Log which treatment source was used per image in the validation report

### Step 4: Map Photos to Service Pages

Lane rule: website-lane derived page data is never written here. The derivation (prep/derive-page-data) owns every file in its census, so Steps 4, 4B and 5 write only where `offer_slug` is bound (files under `src/offers/<slug>/data/`) or the lane keeps hand-written data outside the derivation census. In derivation-owned lanes the existence checks, warnings, INFO lines and report counts below still run against the derived files read-only.

For each service slug in `manifest.services`:

1. **If `needs_photography: true`:**
   - Write `galleryImages` as `[]` in the data file
   - Clear `heroImage` (set to `null` or remove)
   - Emit `INFO: Service '<slug>' - needs_photography=true, no photos assigned`
   - **Skip** all photo assignments for this service (manifest-wins authority)

2. **If service has photos (normal case):**
   - Check if corresponding data file exists: `src/data/services/<slug>.ts`
   - If exists:
     - `galleryImages` takes the manifest gallery entries
     - If the manifest supplies `hero`, the `heroImage` field takes its value
   - If data file doesn't exist: emit `WARN: Service '<slug>' in manifest but no data file at src/data/services/<slug>.ts - skipping`

3. **Manifest-wins authority:** If a service data file already has `galleryImages` or `heroImage` from a previous step, the manifest values **override** them. The manifest is the single source of truth for photo assignments.

### Step 5: Map Photos to Location Pages

The lane rule of Step 4 applies: writes only in offer or hand-written lanes.

For each location slug in `manifest.locations`:
1. Check if corresponding data file exists: `src/data/locations/<slug>.ts`
2. If exists: the facility gallery takes the manifest entries
3. Apply `manifest.shared.facility` photos as fallback for locations without specific entries

### Step 4B: Map Photos to General Pages

The lane rule of Step 4 applies: writes only in offer or hand-written lanes.

For each `family/slug` key in `manifest.pages`:

1. Parse the key to extract `family` and `slug` (for example, `"resources/my-article"` -> family=`resources`, slug=`my-article`)
2. Determine the data file path:
   - If family is `pages`: `src/data/pages/<slug>.json`
   - Otherwise: `src/data/<family>/<slug>.ts`
   - If neither path exists, try the alternate extension (`.json` <-> `.ts`)
3. Determine the hero field name:
   - If family is `pages`: use `backgroundImage`
   - Otherwise: use `heroImage`
4. If the data file exists:
   - The hero field takes the manifest `hero` value (if present)
   - `galleryImages` takes the manifest `gallery` entries (if present)
   - Apply manifest-wins authority (override any prior values)
5. If the data file does not exist: emit `WARN: Page '<family>/<slug>' in manifest but no data file found - skipping`
6. After all pages are processed, emit `BREADCRUMB: Step 4B page mapping completed. Pages updated: [count].`

**Note:** Step 4B adds manifest-driven image fields alongside any existing content in the data file. It does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern.

### Step 6: Provenance Review

After mapping is complete, review manifest-owned identity strings: if any contain non-specific provenance tokens such as `placeholder`, `stock`, or `generic`, emit a WARN for review. Destination existence is owned by `phases/site-media-publish` (hash-verified copy, `SITE_MEDIA_DERIVATIVE_MISSING`); `test-verify` image coverage remains the authoritative render provenance gate.

### Step 7: Validation Report

Emit a structured summary report:

```
MEDIA ASSET INTEGRATION REPORT
================================
Manifest: <media_manifest_path>
Mode: <media_manifest_mode>

Services:
  Matched (exact):       [N]
  Category-only:         [N]  (review recommended)
  Needs photography:     [N]  (no photos assigned)
  Not in project:        [N]  (manifest entries without data files)

Locations:
  Matched:               [N]
  Fallback (shared):     [N]

Pages:
  Matched:               [N]
  Not in project:        [N]  (manifest entries without data files)

Assets:
  Total identity paths mapped:  [N]

Warnings: [N]
Errors: [N]

Status: [PASS / FAIL]
```

## Output

- In lanes where this subroutine still writes (offer lanes, hand-written data outside the derivation census): service data files carrying `galleryImages` (or emptied for `needs_photography` services), location data files carrying facility gallery images, general page data files carrying `galleryImages` plus `heroImage` or `backgroundImage` (family-dependent), and `heroImage` from manifest `hero` values (or cleared for `needs_photography` services). In derivation-owned lanes the derived files are read-only; the derivation is the only writer.
- Validation report emitted to execution log

## Validation

- [ ] No external URLs in any image path (security check passed)
- [ ] No path traversal in any image path
- [ ] `needs_photography` services have empty `galleryImages` and no `heroImage`
- [ ] All manifest-referenced values recorded as source identities (never literal `/images/` or `/media/` paths)
- [ ] In writing lanes, service data files carry `galleryImages` where manifest had entries
- [ ] In writing lanes, location data files carry facility gallery where manifest had entries
- [ ] In writing lanes, general page data files carry `galleryImages` and hero/background image fields where `manifest.pages` had entries
- [ ] In derivation-owned lanes no page-data file under `src/data/` was written
- [ ] Existing manifests without `pages` remain valid
- [ ] Validation report emitted with accurate counts
- [ ] When `offer_slug` is bound, data-file matches land under `src/offers/<slug>/data/` and `src/data/` plus `public/` are byte-identical before and after the run

## From the Finalize Wrapper

- Step 2 executes `phases/media-asset-integration` with `offer_slug` forwarded, so its writes follow the bound scoping in that subroutine.
- Brand and photo byte delivery is owned by `phases/site-media-publish`, which runs immediately after this subroutine on the `data-extraction-finalize` route; under `offer_slug` its destinations scope to `public/offers/<slug>/media/`.

### Step 2: Media Asset Integration

Execute `phases/media-asset-integration` with inputs:
- `media_manifest_path`
- `media_manifest_mode`
- `media_path`
- `site_media_map_path`

This subroutine writes to shared page data surfaces such as `src/data/services/<slug>.ts`, `src/data/locations/<slug>.ts`, and general page data files. These operations require single-writer access because multiple pages can reference the same shared data files.

See: `phases/media-asset-integration.md` for full process.

**Skip if:** `media_manifest_mode` is `skip` or no media inputs provided.

- [ ] Media integration runs in single-writer context (not parallel)
- [ ] Per-service/per-location data files updated atomically

## Schema Reference

See: [`_shared/schemas/media-manifest.md`](../../../_shared/schemas/media-manifest.md)
