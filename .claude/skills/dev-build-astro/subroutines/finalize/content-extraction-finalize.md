---
name: finalize/content-extraction-finalize
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Finalize phase for content extraction batching. Runs media-asset-integration
  and team-data-integration sequentially after all batch agents complete.
  Single-writer context for shared artifacts.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to content manifest"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
  optional:
    - key: media_manifest_path
      type: path
      description: "Media manifest JSON"
    - key: media_manifest_mode
      type: enum
      values: [auto, require, skip]
      description: "auto (default), require, or skip"
    - key: media_path
      type: path
      description: "User photos directory"
    - key: team_data_path
      type: path
      description: "Structured team JSON"
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, all writes resolve under src/offers/<slug>/data/ and public/offers/<slug>/; when absent, paths are unchanged."
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Content Extraction Finalize

## Purpose

Aggregates batch outputs and runs shared-artifact integrations that cannot safely execute in parallel. This subroutine runs after all content extraction batch agents complete, in a single-writer context.

## When to Use

Invoke after all `dev-extract-batch` workers have completed. The manifest should show all pages at `complete` or `failed` status (no `pending` or `in_progress`).

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Path to content manifest |
| `output_path` | path | Yes | Astro project root |
| `media_manifest_path` | path | No | Media manifest JSON |
| `media_manifest_mode` | enum | No | `auto` (default), `require`, or `skip` |
| `media_path` | path | No | User photos directory |
| `team_data_path` | path | No | Structured team JSON |
| `offer_slug` | string | No | Bound offer slug (join mode). When present, all writes resolve under `src/offers/<slug>/data/` and `public/offers/<slug>/`. |

## Process

### Offer-Scoped Writes

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/` and the offer public root is `public/offers/<slug>/`. Every write below resolves under those roots:

- Step 2 executes `phases/media-asset-integration` with `offer_slug` forwarded, so its writes follow the bound scoping in that subroutine.
- Step 3 writes `src/offers/<slug>/data/team-directory.json` and maps providers to location data files under `src/offers/<slug>/data/locations/`. `src/data/shared/team-directory.json` stays read-only.
- Step 4.1 searches `src/offers/<slug>/data/` for the page data file, using the same ordered candidates (`pages/<slug>.json`, `<page_type>s/<slug>.json`, `<page_type>/<slug>.json`) with `homepage` still aliasing to `home`.
- Brand delivery inside the media call (media-asset-integration Step 1C) writes nothing shared: offer-specific brand variants land under `public/offers/<slug>/images/brand/`, and bytes under `public/images/` are read-only inputs (shared assets already deployed).

When `offer_slug` is absent, every path below resolves exactly as written.

### Step 1: Verify Batch Completion

1. Read manifest at `manifest_path`
2. Verify no units are `pending` or `in_progress`
3. Count completed vs failed
4. If any units still pending: `HALT: BATCH_INCOMPLETE: [N] pages still pending - batch agents may not have finished`
5. Log: `Batch complete: [N] completed, [M] failed out of [total]`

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

### Step 3: Team Data Integration

When `team_data_path` is provided, execute the team data integration logic from `phases/content-extraction.md` Step 6:

1. Validate team data (schema, PII denylist, safe-path checks)
2. Map providers to per-location data files (`src/data/locations/<slug>.ts`)
3. Write `src/data/shared/team-directory.json`

These are shared-artifact writes that require single-writer context.

**Skip if:** `team_data_path` not provided.

### Step 4: Verify Content Coverage

After all integrations complete, run the content coverage verification from `phases/content-extraction.md` Step 4 across ALL pages (not per-page):

1. Count section blocks across all source pages
2. Count keys in all generated data files
3. Calculate coverage percentage
4. Thresholds: average < 90% -> WARN; any page < 50% -> HALT

### Step 4.1: Per-Page-Type Hero Field Gate

For each `pages[]` entry in the manifest with `status: complete`:

1. Resolve `page_type` against the "Per-Page-Type Required Hero Fields" table in `kit/contracts.md` §G. If `page_type` is not listed in the table, skip this page — no gate applies.
2. Locate the page data file by trying these paths in order; `.json` only, first match wins:
   - `src/data/pages/<slug>.json` (slug `homepage` aliases to `home`)
   - `src/data/<page_type>s/<slug>.json`
   - `src/data/<page_type>/<slug>.json`
3. If the located file is unreadable or fails JSON parsing: `HALT: HERO_DATA_UNREADABLE: <file path>`
4. Find the hero entry: `data.sections.hero`, `data.hero`, or any `hero--<derived>` key under either level.
5. If the table row marks hero presence `required` and no data file was found or no hero entry exists: `HALT: HERO_REQUIRED_ABSENT:<slug>`
6. If a hero entry exists, check each required field in the table row (for `optional` rows, the baseline fields `eyebrow`, `heading`, `subheadline`). For each field missing or empty after normalization (missing, `""`, whitespace-only, or `[]`): `HALT: SECTION_FIELD_EMPTY:<slug>/hero:hero:<field>`

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Output

After finalize completes, `src/data/` is fully populated:
- Per-page JSON/TS content files (from batch agents)
- Shared content files (from finalize)
- Media image fields in service, location, and general page data (from finalize)
- Team/provider data in location files and team-directory.json (from finalize)

## Validation Checklist

- [ ] All batch pages verified complete before starting
- [ ] Media integration runs in single-writer context (not parallel)
- [ ] Post-media diagnostic warns when media was expected but `public/images/` is still empty
- [ ] Team integration runs in single-writer context (not parallel)
- [ ] `team-directory.json` written once (not per-page)
- [ ] Per-service/per-location data files updated atomically
- [ ] Content coverage verified across all pages
- [ ] Per-page-type hero field gate applied to every `status: complete` page (§G table; `HERO_REQUIRED_ABSENT` / `SECTION_FIELD_EMPTY` halts)
- [ ] When `offer_slug` is bound, team-directory/location writes are under `src/offers/<slug>/data/`, the hero gate searched the offer data root, brand delivery wrote only under `public/offers/<slug>/`, and `src/data/shared/` plus `public/images/` are byte-identical before and after the run
- [ ] Log written, return is `DONE\nLog: [path]`
