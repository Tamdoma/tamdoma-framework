---
name: phases/media-asset-integration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Consume a media manifest JSON and map user-provided photos to service,
  location, and general page data files. Includes auto-resolve, security
  validation, semantic safety checks, and photo treatment application.
inputs:
  optional:
    - key: media_manifest_path
      type: path
      description: "Path to media manifest JSON (media-manifest-v1 schema)"
    - key: media_manifest_mode
      type: enum
      values: [auto, require, skip]
      description: "auto (default), require, or skip. Controls behavior when manifest is absent."
    - key: component_library_path
      type: path
      description: "Path to component library directory (contains _component-map.json). Required for image variant selection."
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. Used for image variant selection."
    - key: design_system_path
      type: path
      description: "Path to design system directory (contains tokens.yaml). Used for photo treatment token precedence. Its recorded logo path overrides the brand-assets lane."
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, data files resolve under src/offers/<slug>/data/ and photo/brand outputs land under public/offers/<slug>/; when absent, paths are unchanged."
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

## When to Use

Invoke during content extraction or as a standalone subroutine dispatch. Controlled by `media_manifest_mode` (default: `auto`).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `media_manifest_path` | string | No | Path to media manifest JSON (media-manifest-v1 schema) |
| `media_manifest_mode` | enum | No | `auto` (default), `require`, or `skip`. Controls behavior when manifest is absent. `auto` generates manifest from photos via shared resolver. |
| `component_library_path` | string | No | Path to component library directory (contains `_component-map.json`). Required for Step 0.5 image variant selection. Inherited from the parent dev-build-astro handoff. |
| `media_path` | string | No | Path to user-provided photos directory. Used by Step 0.5 to determine which sections get image variants. Inherited from the parent dev-build-astro handoff. |
| `design_system_path` | string | No | Path to design system directory (contains `tokens.yaml`). Used by Step 3C for photo treatment token precedence. Its recorded logo path overrides the brand-assets lane in Step 1C. Inherited from the parent dev-build-astro handoff. |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, data files resolve under `src/offers/<slug>/data/` and photo/brand outputs land under `public/offers/<slug>/`. |

## Process

### Offer-Scoped Outputs

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/` and the offer public root is `public/offers/<slug>/`. Consequences for the steps below:

- Every data-file resolution that would be `src/data/<family>/<slug>` resolves to `src/offers/<slug>/data/<family>/<slug>` instead. A manifest key that collides with a hub file of the same name updates the offer file only; the hub file stays byte-identical.
- Manifest `hero`, `gallery`, and `src` values are recorded in offer data files prefixed with `/offers/<slug>` (for example `/images/x.webp` becomes `/offers/<slug>/images/x.webp`); values that already carry the `/offers/<slug>` prefix are recorded unchanged, and the corresponding bytes are copied under `public/offers/<slug>/`.
- Step 6 asset existence checks resolve under `public/offers/<slug>/`.
- Step 1C delivers offer-specific brand variants to `public/offers/<slug>/images/brand/` only. Bytes under `public/images/` are read-only inputs (shared brand assets already deployed).
- Steps 1A and 1B forward `offer_slug` to their delegated calls, so `media/resolve-assets` generates manifest values with the `/offers/<slug>` prefix and `prep/media-asset-preparation` copies the bytes into `public/offers/<slug>/images/`.
- `src/data/` and `public/images/` are byte-identical before and after the run; read them as inputs, never write them.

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
| Present + valid file | any | Proceed to Step 1B and Step 1C (if needed), then Step 2 |
| Present but file missing | any | **HALT: INVALID_INPUT: media_manifest_path - file not found** |
| Present but invalid JSON | any | **HALT: INVALID_INPUT: media_manifest_path - invalid JSON** |
| Absent/null | `auto` (default) | Invoke `_shared/subroutines/media/resolve-assets` (see Step 1A below), run Step 1C, then proceed to Step 2 with generated manifest |
| Absent/null | `require` | **HALT: MISSING_INPUT: media_manifest_path - manifest is required (media_manifest_mode=require). Set mode to 'auto' to generate, or 'skip' to proceed without photos** |
| Absent/null | `skip` | Run Step 1C, then **no-op** for photo integration + emit `INFO: media_manifest_mode=skip - skipping photo integration` |

**Default mode is `auto`:** when no manifest is provided, the subroutine auto-generates one from available photos instead of halting. Handoffs that require the halt behavior must explicitly set `require`.

**Provisioning paths:**
- Auto mode (no manifest): provisioning happens through Step 1A -> `media/resolve-assets` -> `prep/media-asset-preparation`
- Require mode (manifest provided) + `media_path` set: provisioning happens through Step 1B -> `prep/media-asset-preparation`
- Require mode (manifest provided) + no `media_path`: no provisioning; the manifest is assumed to reference pre-existing assets
- Skip mode: no photo provisioning and no mapping
- Every non-HALT path runs Step 1C brand asset copy; it has no manifest precondition

### Step 1A: Auto-Resolve (when `media_manifest_mode=auto` and no manifest provided)

1. **Guard:** Check if `media_path` is set and the directory contains image files. If `media_path` is absent, null, or the directory is empty -> emit `INFO: media_path not set or empty - no photos to resolve, proceeding without photo integration` -> skip all remaining photo steps (no error); Step 1C brand asset copy still runs. The orchestrator's Step 2.6 auto-sets `media_path` when photos exist, so an absent `media_path` means no photos are available.
2. **If photos exist:** **MUST invoke** `_shared/subroutines/media/resolve-assets` (file: `.claude/skills/_shared/subroutines/media/resolve-assets.md`). Read the subroutine file and execute it. Do NOT skip this invocation or inline its behavior - the subroutine delegates file copy to `prep/media-asset-preparation`, which must also be invoked by reading its file. Invoke it with:
   - `media_path` = `media_path` (from parent handoff)
   - `target_base_path` = project root
   - `offer_slug` = `offer_slug` (forwarded only when bound, so photo destinations scope under `public/offers/<slug>/images/` and manifest values carry the `/offers/<slug>` prefix)
   - `page_list` = derived from content data files in `src/data/`
   - `content_data_path` = `src/data/` (for keyword matching)
3. **If resolve-assets succeeds:** Emit `BREADCRUMB: resolve-assets completed. Files provisioned: [count]. Manifest: [path or "none"].` Set `media_manifest_path` = `/.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json` (canonical output path, resolved against the active workspace) and proceed to Step 2. Precondition: the running handoff's `outputs.deliverable_dir` covers `/.spec/workspaces/<ws>/deliverables/development/media/` so the existing declared-output-window gate admits the write; main-session writes stay denied.
4. **If resolve-assets halts:** Propagate the halt (e.g., UNRESOLVED_MEDIA)
5. **If resolve-assets returns empty-inventory** (prep found no files): emit `INFO: No photo files found in media_path - proceeding without photo integration` -> skip remaining steps
6. **Provisioning verification:** Verify `public/images/` exists and contains files (`public/offers/<slug>/images/` when `offer_slug` is bound). If `media_path` was set and contained files but that images root is empty -> **HALT: PROVISIONING_FAILED - resolve-assets did not copy files**

### Step 1B: Ensure File Provisioning (when manifest provided externally)

When the condition table path is "Present + valid file -> Proceed to Step 2" and the manifest was NOT generated by resolve-assets in Step 1A:

1. **Guard:** Check if `media_manifest_mode` is `skip`. If yes, do not invoke provisioning.
2. **Guard:** Check if `media_path` is set and the source directory contains image files.
3. **If yes:** Invoke `_shared/subroutines/prep/media-asset-preparation` with:
   - `source_photos_path` = `media_path`
   - `target_base_path` = project root
   - `offer_slug` = `offer_slug` (forwarded only when bound, so the copy targets `public/offers/<slug>/images/`)
4. **If no** (media_path absent or empty): skip - the provided manifest may reference pre-existing assets.
5. **Why:** When a manifest is provided externally, the auto-resolve path (Step 1A) does not run, and neither does its file-copy delegation. Without this step, Step 6 would halt with `MISSING_ASSET` for files that were never copied to `public/`.
6. **Breadcrumb:** After completion, emit `BREADCRUMB: Step 1B provisioning completed. Files copied: [count].` (or `BREADCRUMB: Step 1B skipped - no media_path.`)

### Step 1C: Brand Asset Copy

Copy brand assets into `public/images/brand/` in this single-writer finalize flow. `prep/shared-data-prepass` declares `logo.src` in `site-chrome.json`; this step delivers the bytes.

1. **Logo source precedence:** when `design_system_path` is provided and the design-system deliverable records an explicit logo path, that path wins - copy the recorded file. Otherwise use `logo.*` from the brand-assets directory.
2. **Guard:** if `/.spec/shared/business/brand/assets/` is absent or empty and no design-system logo path resolved, emit `WARN: brand assets directory missing or empty - skipping brand asset copy` and continue. A missing brand-assets directory is a WARN-skip, not a HALT.
3. Copy the resolved logo plus `favicon.*` and `og-image.*` from `/.spec/shared/business/brand/assets/` into `public/images/brand/`, preserving filenames. Copy any additional brand assets present (e.g., `logo-white.*`, `logo-dark.*`) the same way.
4. **Breadcrumb:** emit `BREADCRUMB: Step 1C brand asset copy completed. Files copied: [count].`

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

Only safe local paths (e.g., `/images/services/...`) are permitted.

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

3. **Filename-conflict rejection:**
   - Build a map of all `src` and `hero` paths across ALL services and pages
   - If the **same image path** appears under **different service slugs or page keys** -> **HALT** with error:
     ```
     HALT: FILENAME_CONFLICT: Image path '<path>' is assigned to multiple pages: [<key1>, <key2>].
     Each page-scoped assignment must have unique photo assignments.
     ```
   - **Exception:** Paths under `shared/` are exempt from this check (they are intentionally reusable)

   **Rejection keyword table** (for additional filename-based detection):

   | Keyword in filename | Meaning | Action |
   |---------------------|---------|--------|
   | Service slug A in path | Photo belongs to service A | If assigned to service B -> **HALT: FILENAME_CONFLICT** |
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

For each service slug in `manifest.services`:

1. **If `needs_photography: true`:**
   - Set `galleryImages: []` in the data file
   - Clear `heroImage` (set to `null` or remove)
   - Emit `INFO: Service '<slug>' - needs_photography=true, no photos assigned`
   - **Skip** all photo assignments for this service (manifest-wins authority)

2. **If service has photos (normal case):**
   - Check if corresponding data file exists: `src/data/services/<slug>.ts`
   - If exists:
     - Add `galleryImages` field from manifest gallery entries
     - If manifest provides `hero`, update `heroImage` path
   - If data file doesn't exist: emit `WARN: Service '<slug>' in manifest but no data file at src/data/services/<slug>.ts - skipping`

3. **Manifest-wins authority:** If a service data file already has `galleryImages` or `heroImage` from a previous step, the manifest values **override** them. The manifest is the single source of truth for photo assignments.

### Step 5: Map Photos to Location Pages

For each location slug in `manifest.locations`:
1. Check if corresponding data file exists: `src/data/locations/<slug>.ts`
2. If exists: add facility gallery images from manifest
3. Apply `manifest.shared.facility` photos as fallback for locations without specific entries

### Step 4B: Map Photos to General Pages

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
   - Add the hero field from manifest `hero` value (if present)
   - Add `galleryImages` field from manifest `gallery` entries (if present)
   - Apply manifest-wins authority (override any prior values)
5. If the data file does not exist: emit `WARN: Page '<family>/<slug>' in manifest but no data file found - skipping`
6. After all pages are processed, emit `BREADCRUMB: Step 4B page mapping completed. Pages updated: [count].`

**Note:** Step 4B adds manifest-driven image fields alongside any existing content in the data file. It does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern.

### Step 6: Asset Existence Validation (BLOCKING)

After mapping is complete, verify that every image path referenced in the manifest actually exists in `public/`:

1. Collect all `src` and `hero` paths from `manifest.services`, `manifest.locations`, and `manifest.pages` (excluding entries with `needs_photography: true`)
2. For each path, check if the file exists at `<project_root>/public/<path>` (strip leading `/` from the manifest path)
3. If **any** referenced file is missing -> **HALT:**
   ```
   HALT: MISSING_ASSET: The following manifest image paths do not exist in public/:
   - /images/services/botox/hero.webp
   - /images/services/botox/gallery-02.webp
   Run prep/media-asset-preparation subroutine to copy source photos before retrying.
   ```
4. If manifest-owned paths contain non-specific provenance tokens such as `placeholder`, `stock`, or `generic`, emit a WARN for review. Step 6 remains an existence gate; `test-verify` image coverage is the authoritative render provenance gate.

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
  Total paths verified:  [N]
  All exist in public/:  [YES/NO]

Warnings: [N]
Errors: [N]

Status: [PASS / FAIL]
```

## Output

- Service data files updated with `galleryImages` field (or emptied for `needs_photography` services)
- Location data files updated with facility gallery images
- General page data files updated with `galleryImages` plus `heroImage` or `backgroundImage` (family-dependent)
- `heroImage` set from manifest `hero` values (or cleared for `needs_photography` services)
- Validation report emitted to execution log

## Validation

- [ ] No external URLs in any image path (security check passed)
- [ ] No path traversal in any image path
- [ ] No filename conflicts across services and pages (same path assigned to multiple page scopes)
- [ ] `needs_photography` services have empty `galleryImages` and no `heroImage`
- [ ] All manifest-referenced image paths exist in `public/`
- [ ] Brand assets copied to `public/images/brand/` (logo, favicon, og image), with the design-system recorded logo path winning when present, or WARN-skip emitted when the brand-assets directory is absent
- [ ] Service data files have `galleryImages` where manifest had entries
- [ ] Location data files have facility gallery where manifest had entries
- [ ] General page data files have `galleryImages` and hero/background image fields where `manifest.pages` had entries
- [ ] Existing manifests without `pages` remain valid
- [ ] Validation report emitted with accurate counts
- [ ] When `offer_slug` is bound, data-file matches land under `src/offers/<slug>/data/`, photo and brand bytes land under `public/offers/<slug>/`, and `src/data/` plus `public/images/` are byte-identical before and after the run

## From the Finalize Wrapper

- Step 2 executes `phases/media-asset-integration` with `offer_slug` forwarded, so its writes follow the bound scoping in that subroutine.
- Brand delivery inside the media call (media-asset-integration Step 1C) writes nothing shared: offer-specific brand variants land under `public/offers/<slug>/images/brand/`, and bytes under `public/images/` are read-only inputs (shared assets already deployed).

### Step 2: Media Asset Integration

Execute `phases/media-asset-integration` with inputs:
- `media_manifest_path`
- `media_manifest_mode`
- `media_path`

This subroutine writes to shared page data surfaces such as `src/data/services/<slug>.ts`, `src/data/locations/<slug>.ts`, and general page data files. These operations require single-writer access because multiple pages can reference the same shared data files.

See: `phases/media-asset-integration.md` for full process.

**Skip if:** `media_manifest_mode` is `skip` or no media inputs provided.

### Step 2.1: Post-Media Diagnostic

After `phases/media-asset-integration` returns:

1. If `media_manifest_mode` was `skip`: do NOT emit this warning.
2. If `media_path` was set and the source directory contained image files:
   - Check if `public/images/` exists and contains files
   - If empty or missing: emit `WARN: media_path was set with [N] source files, but public/images/ is empty after media-asset-integration. The copy chain may not have executed. Check Phase 4D execution log.`


- [ ] Media integration runs in single-writer context (not parallel)
- [ ] Post-media diagnostic warns when media was expected but `public/images/` is still empty
- [ ] Per-service/per-location data files updated atomically

## Schema Reference

See: [`_shared/schemas/media-manifest.md`](../../../_shared/schemas/media-manifest.md)
