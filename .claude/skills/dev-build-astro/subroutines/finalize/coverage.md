---
name: finalize/coverage
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Verify content coverage across all extracted pages and apply the
  per-page-type hero field gate, then return.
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
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). When present, page data files resolve under src/offers/<slug>/data/; when absent, paths are unchanged."
    - key: team_data_path
      type: path
      description: "Structured team JSON"
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Subroutine: finalize/coverage

## Purpose

Verify content coverage across all pages and apply the per-page-type hero field gate.

## When to Use

Invoke last on the data-extraction-finalize route, after phases/team-data-integration.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Path to content manifest |
| `output_path` | path | Yes | Astro project root |
| `offer_slug` | string | No | Bound offer slug (join mode) |
| `team_data_path` | string | No | Structured team JSON |

## Process

### Offer-Scoped Writes

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/` and the offer public root is `public/offers/<slug>/`. Every write below resolves under those roots:

- Step 4.1 searches `src/offers/<slug>/data/` for the page data file, using the same ordered candidates (`pages/<slug>.json`, `<page_type>s/<slug>.json`, `<page_type>/<slug>.json`) with `homepage` still aliasing to `home`.

### Step 4: Verify Content Coverage

Coverage scope is the resolved member set from `family-membership.ts check` — every `custom`, `families`, and `secondary` unit the resolver returned. A data file for a unit outside the resolved set never counts as coverage: a stale file left behind by a member moved to another family does not cover that member.

After all integrations complete, run the content coverage verification from `phases/content-extraction.md` Step 4 across the resolved member set (not per-page):

1. Count section blocks across all source pages
2. Count keys in all generated data files
3. Calculate coverage percentage
4. Thresholds: average < 90% -> WARN; any page < 50% -> HALT

### Step 4.1: Per-Page-Type Hero Field Gate

For each `pages[]` entry in the manifest with `status: complete` that belongs to the resolved member set (Step 4):

1. Resolve `page_type` against the "Per-Page-Type Required Hero Fields" table in `kit/contracts.md` §G. If `page_type` is not listed in the table, skip this page — no gate applies.
2. Locate the page data file by trying these paths in order; `.json` only, first match wins:
   - `src/data/pages/<slug>.json` (slug `homepage` aliases to `home`)
   - `src/data/<page_type>s/<slug>.json`
   - `src/data/<page_type>/<slug>.json`
3. If the located file is unreadable or fails JSON parsing: `HALT: HERO_DATA_UNREADABLE: <file path>`
4. Find the hero entry — the entry whose resolved consumer ID is `hero`: `data.sections.hero`, `data.hero`, or any `hero--<derived>` slice key under either level. A hero declared with `consumer: "<id>"` resolves to that key instead.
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

- [ ] Content coverage verified across the resolved member set (`custom` + `families` + `secondary` from `family-membership.ts check`); stale files outside the set count for no one
- [ ] Per-page-type hero field gate applied to every `status: complete` page (§G table; `HERO_REQUIRED_ABSENT` / `SECTION_FIELD_EMPTY` halts)
- [ ] When `offer_slug` is bound, team-directory/location writes are under `src/offers/<slug>/data/`, the hero gate searched the offer data root, brand delivery wrote only under `public/offers/<slug>/`, and `src/data/shared/` plus `public/images/` are byte-identical before and after the run
