---
name: prep/media-asset-preparation
parent_skill: _shared
type: shared
version: "1.0.0"
description: |
  Copies and organizes user-provided photos and brand assets into the project's
  public/ directory. Runs BEFORE manifest generation so that Phase 4D's asset
  existence check can verify all referenced files are in place.
inputs:
  required:
    - key: source_photos_path
      type: path
      description: "Path to managed photo derivatives (e.g., /.spec/shared/business/media/web/photos/)"
    - key: target_base_path
      type: path
      description: "Project root where public/ lives (e.g., '.' or 'site/')"
  optional:
    - key: source_brand_path
      type: path
      description: "Path to brand assets source (e.g., /.spec/shared/business/media/brand/)"
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, copied assets land under public/offers/<slug>/ instead of public/; when absent, paths are unchanged."
outputs:
  - key: copied_media_files
    type: path
    description: "Photo and brand asset files copied into public/images/ subtree"
---

# Media Asset Preparation

## Purpose

Copy user-provided photos and brand assets from the spec media folder into the project's `public/` directory structure. This ensures all image paths referenced in the media manifest resolve to real files at build time. Video sources resolve from the managed tree `/.spec/shared/business/media/web/videos/` (recorded in `video-map.json`), never from the intake originals under `media/videos/`.

## When to Use

- During orchestrator prep before `dev-build-astro` handoff
- When `/.spec/shared/business/media/web/photos/` contains service/location photos that need placement
- Before media manifest generation — the manifest references `public/` paths that must exist
- Phase 4D's asset existence check (F4) will catch if this subroutine was skipped

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `source_photos_path` | string | Yes | Path to managed photo derivatives (e.g., `/.spec/shared/business/media/web/photos/`). Must be the optimizer's managed tree, never the intake originals. |
| `source_brand_path` | string | No | Path to brand assets source (e.g., `/.spec/shared/business/media/brand/`) |
| `target_base_path` | string | Yes | Project root where `public/` lives (e.g., `.` or `site/`) |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, copied assets land under `public/offers/<slug>/`. |

## Process

### Offer-Scoped Outputs

When `offer_slug` is bound, the offer public root is `<target_base_path>/public/offers/<slug>/`. Consequences for the steps below:

- Step 2's copy contract targets `<target_base_path>/public/offers/<slug>/images/<subdir>/`, preserving source subdirectory names and filenames exactly (nested subdirs mirrored recursively).
- Step 3's brand targets move under the offer root: logo and og-image to `<target_base_path>/public/offers/<slug>/images/brand/`, favicon to `<target_base_path>/public/offers/<slug>/favicon.*`.
- Step 4 verifies counts under `<target_base_path>/public/offers/<slug>/images/`.
- The Security target boundary becomes `<target_base_path>/public/offers/<slug>/`; every other rule applies unchanged.
- `public/images/` is byte-identical before and after the run: it is a read-only input, never a write target.

When `offer_slug` is absent, every path resolves exactly as written.

### Step 1: Inventory Source

Read `/.spec/shared/business/media/web/photo-map.json` for the source-to-derivative record when an original filename must be traced to its derivative.

1. Read directory tree at `source_photos_path`
2. Discover all top-level subdirectories dynamically — do NOT require a predefined set of category names. Any subdirectory found in the source is a valid category to mirror. Common examples:
   - `services/` → service-category photos (subfolders per category, e.g., `injectables-botox/`)
   - `locations/` → location-specific photos (subfolders per location slug)
   - `shared/` → cross-cutting imagery (consultations, facility)
   - `team/` → provider headshots (handled by `prep/parse-team-csv`, skip here)
   - `hero/`, `clients/`, `results/`, `logos/` → also valid if present
3. If `source_brand_path` provided, inventory brand assets:
   - `logo.*` → site logo
   - `favicon.*` → favicon
   - `og-image.*` → default Open Graph image
4. Count total files to copy. If zero → emit `INFO: No media assets found — skipping` and return

### Step 2: Copy Photos to Public Directory

Mirror the entire source directory tree into `public/images/`, preserving all subdirectory names and filenames exactly:

```
source: <source_photos_path>/<subdir>/
target: <target_base_path>/public/images/<subdir>/
```

This applies to **any** subdirectory found in Step 1 — not just `services/`, `locations/`, and `shared/`. The copy logic mirrors the source structure without requiring a predefined set of category names.

**Rules:**
- Preserve original filenames
- Preserve subfolder structure within each category (nested subdirs are mirrored recursively)
- Overwrite existing files at target (source is authoritative)
- Do NOT rename files (manifest references exact filenames)
- Skip `team/` directory (handled by `prep/parse-team-csv`)

### Step 3: Place Brand Assets (if applicable)

When `source_brand_path` is provided:

| Source file | Target path |
|-------------|-------------|
| `logo.*` | `<target_base_path>/public/images/brand/logo.*` |
| `favicon.*` | `<target_base_path>/public/favicon.*` |
| `og-image.*` | `<target_base_path>/public/images/brand/og-image.*` |

Copy any additional brand assets (e.g., `logo-white.*`, `logo-dark.*`) into `public/images/brand/`.

### Step 4: Verify Placement

After copying, verify:
1. For each subdirectory copied: count files in `public/images/<subdir>/` — should match source count for that subdirectory
2. Total files in `public/images/` (excluding brand) should match total source photo count
3. If brand assets were copied, verify each target file exists

Emit summary:
```
MEDIA ASSET PREPARATION REPORT
===============================
Photos by directory:
  <subdir1>/: [N] files
  <subdir2>/: [N] files
  ...
Brand assets: [N] files (or "skipped — no source_brand_path")
Offer images root: <public/offers/<slug>/images/ when offer_slug is bound, otherwise omitted>
Total: [N] files copied
```

## Security (BLOCKING)

### Path Validation

1. **Source boundary check:** `source_photos_path` MUST be under `/.spec/shared/business/media/`. **HALT** if the resolved path escapes this boundary (e.g., via `../`)
2. **Target boundary check:** All target paths MUST be under `<target_base_path>/public/`. **HALT** if any resolved path escapes `public/`
3. **No symlink following:** Do NOT follow symbolic links in the source tree. Skip symlinks with a WARN diagnostic

### File Type Allowlist

Only copy files with these extensions (case-insensitive):

| Category | Extensions |
|----------|------------|
| Images | `.webp`, `.jpg`, `.jpeg`, `.png`, `.gif`, `.svg`, `.avif` |
| Icons | `.ico` |

**HALT** if any file in the source tree has an extension not on this list. Log the offending file path.

### No Executable Content

**HALT** if any file in the source tree:
- Has a `.js`, `.ts`, `.html`, `.php`, `.sh`, `.bat`, `.cmd`, `.exe` extension
- Contains `<script` when scanned as text (for `.svg` files only)

## Output

| Field | Description |
|-------|-------------|
| Files copied | All user photos placed in `public/images/` subtree |
| Brand assets | Logo, favicon, og-image placed (if `source_brand_path` provided) |
| Summary report | Counts of files copied per category |

## Relationship to Other Subroutines

- **Runs BEFORE** media manifest generation — manifest references the `public/` paths created here
- **Runs BEFORE** `dev-build-astro` Phase 4D — which validates that manifest-referenced files exist
- **Independent of** `prep/parse-team-csv` — team photos are handled separately
