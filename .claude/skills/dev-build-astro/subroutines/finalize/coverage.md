---
name: finalize/coverage
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Verify content coverage across all extracted pages and apply the
  hero data gate, then return.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to content manifest"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
    - key: component_map
      type: path
      description: "Path to _component-map.json for --component-map"
  optional:
    - key: team_data_path
      type: path
      description: "Structured team JSON"
    - key: ia_path
      type: path
      description: "Path to IA deliverable; optional --ia route source for the coverage checker"
  variants:
    - when:
        blueprint:
          - advertising-landing-page
          - landing-pages/advertising-landing-page
      required:
        - key: landing_copy_path
          type: path
          description: "Path to the landing copy deliverable directory; the coverage checker's --landing-census and --writer on offer runs"
        - key: offer_slug
          type: string
          description: "Bound offer slug for --offer-slug and offer-scoped paths"
    - when:
        blueprint:
          - local-business-website
          - ecommerce-website
          - national-brand-website
          - website/local-business-website
          - website/ecommerce-website
          - website/national-brand-website
      required:
        - key: writer_content_path
          type: path
          description: "Path to writer deliverables folder (contains manifest.yaml); the coverage checker's --writer and --writer-manifest on website runs"
        - key: composition_maps_path
          type: path
          description: "Path to composition maps directory containing _secondary-units.txt for --secondary"
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Subroutine: finalize/coverage

## Purpose

Verify content coverage across all pages and apply the hero data gate.

## When to Use

Invoke last on the data-extraction-finalize route, after phases/team-data-integration.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Path to content manifest |
| `output_path` | path | Yes | Astro project root |
| `offer_slug` | string | Landing blueprint | Bound offer slug (join mode) |
| `team_data_path` | string | No | Structured team JSON |
| `component_map` | path | Yes | Path to `_component-map.json` |
| `composition_maps_path` | path | Website blueprints | Path to composition maps directory |
| `ia_path` | path | No | Path to IA deliverable |
| `writer_content_path` | path | Website blueprints | Path to writer deliverables folder |
| `landing_copy_path` | path | Landing blueprint | Path to landing copy deliverable directory |

## Process

### Offer-Scoped Writes

When `offer_slug` is bound, the offer data root is `src/offers/<slug>/data/` and the offer public root is `public/offers/<slug>/`. Every write below resolves under those roots:

- Step 4.1 searches `src/offers/<slug>/data/` for the page data file, using the same ordered candidates (`pages/<slug>.json`, `<page_type>s/<slug>.json`, `<page_type>/<slug>.json`) with `homepage` still aliasing to `home`.

### Step 4: Verify Content Coverage

Coverage scope is the resolved member set from `family-membership.ts check` — every `custom`, `families`, and `secondary` unit the resolver returned. A data file for a unit outside the resolved set never counts as coverage: a stale file left behind by a member moved to another family does not cover that member.

#### Website lane

When `offer_slug` is absent, derivation misfits gate page data writes in `prep/derive-page-data`. Use the producer-defect branch below for findings from a repair round. After all media and team integrations, diff any existing approved revision with `scripts/approved-page-data.js diff --root <output_path>/src/data`, resolve the reported drift, and save the integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/data`. Continue to Step 4.1.

#### Offer lane

When `offer_slug` is bound, run the post-extraction function check across the resolved member set after media and team integrations. It checks source inventory, relationships, N:1 bindings, Props fit and the [required-field rule](../../kit/contracts.md#g-required-section-fields). Use the landing census and the offer's component root:

```
bun .claude/skills/dev-build-astro/scripts/check-extracted-entries.js --data <output_path> --writer <landing_copy_path> --landing-census <landing_copy_path> --offer-slug <offer_slug> --component-map <component_map> --manifest <manifest_path> --asset-root <output_path> --component-root <output_path>/src/offers/<offer_slug>/components
```

Manifest `units[].path` resolves under `<output_path>`. Each unit's composition resolves from its `context_paths` row, and its batch log resolves from `unit-outcomes.json` beside the manifest.

Each finding line ends with the producer of the wrong artifact, and the branch reads that label, never the running skill's name. Only `dev-extract-batch` findings are data this finalize repairs: fix the page data and rerun the check under the repair rule. For a finding naming another producer, `design-create-compositions` names the composition operation and `dev-build-astro` names the component-build operation.

Writer units the data does not claim print as `EVIDENCE <page> <consumer> unbound-unit <target> <producer>` lines, never findings: the check exits 0 on evidence alone. Read those lines and decide per page whether content is actually missing. Record the choice for every page that had evidence as one line in `log_path`:

```
EVIDENCE-CHOICE <page> choice=<kept|missing> reason=<why> evidence=<comma-separated targets>
```

`kept` means the page's content is complete as written; `missing` means content the page needs is absent — fix the page data and rerun the check. The record names the evidence lines it weighed, no matter which way the choice falls.

After writing the records, rerun the same `check-extracted-entries.js` command with `--coverage-log <log_path>`. This validates record presence, allowed keys and choice states, nonblank reasons and evidence references for pages that still have evidence. A validation error must be repaired before saving approved data. It never judges the choice or the reason’s wording.

When a prior approved revision exists, run `scripts/approved-page-data.js diff --root <output_path>/src/offers/<slug>/data`, resolve the reported drift, and rerun the offer check. After the final files pass with zero findings, save the offer's integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/offers/<slug>/data`.

#### Producer defects

Before halting for a producer defect on either lane, write the following signal and every non-data finding line verbatim in the body of the existing `handoff.outputs.log_path`. Return the signal on one line with the actual producer and log path: `HALT: BLOCKING_ERROR: producer <producer>: read the finding lines in Log: <log_path>`. The orchestrator's `## Producer-Defect HALT` reads the log and carries the lines for the named producer on its repair handoff. After the producer's repair, rerun the applicable lane checks before saving the approved revision.

### Step 4.1: Hero Data Gate

For each `pages[]` entry in the manifest with `status: complete` that belongs to the resolved member set (Step 4):

1. Locate the page data file by trying these paths in order; `.json` only, first match wins:
   - `src/data/pages/<slug>.json` (slug `homepage` aliases to `home`)
   - `src/data/<page_type>s/<slug>.json`
   - `src/data/<page_type>/<slug>.json`
2. If the located file is unreadable or fails JSON parsing: `HALT: HERO_DATA_UNREADABLE: <file path>`
3. Find the hero entry — the entry whose resolved consumer ID is `hero`: `data.sections.hero`, `data.hero`, or any `hero--<derived>` slice key under either level. A hero declared with `consumer: "<id>"` resolves to that key instead.

Required-field enforcement reads the composition section's `binding.shown` (§G) at extraction, never a per-page-type table.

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
- [ ] Each finding's producer branch applied: `dev-extract-batch` findings repaired in the data flow; producer defects halted with `HALT: BLOCKING_ERROR` naming the producer and linking to the verbatim lines in the dispatch log, and this coverage operation rerun after the producer's repair, before saving
- [ ] Hero data gate applied to every `status: complete` page (`HERO_DATA_UNREADABLE` halt; required-field enforcement runs on `binding.shown` at extraction)
- [ ] When `offer_slug` is bound, team-directory/location writes are under `src/offers/<slug>/data/`, the hero gate searched the offer data root, media delivery wrote only under `public/offers/<slug>/media/`, and `src/data/shared/` plus `public/` are byte-identical before and after the run
