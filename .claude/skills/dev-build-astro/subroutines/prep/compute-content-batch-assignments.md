---
name: prep/compute-content-batch-assignments
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Consumes prepass outputs and partitions content extraction into
  script-extracted template families and agent units (CUSTOM and
  SECONDARY pages plus one representative page unit per family for review). Writes
  _content-batch-assignments.yaml, immutable once the batch-lane fit check passes and the file is published for batch agents.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
    - key: component_map
      type: path
      description: "Path to _component-map.json (design-create-components or mockup-analysis)"
  optional:
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Batch outputs and reads scope to src/offers/<slug>/data/ and each batch carries output_dir; when absent, paths are unchanged."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
    - key: writer_content_path
      type: path
      description: "Path to writer deliverables folder"
outputs:
  - key: content_batch_assignments_path
    type: path
    description: "Path to the published _content-batch-assignments.yaml file"
---

# Compute Content Batch Assignments

## Purpose

Partitions all page routes needing data extraction into two lanes: template families extracted deterministically by `scripts/extract-template-family.ts`, and agent units (CUSTOM pages, SECONDARY pages, and one representative `page` unit per family for review) partitioned into batches sized for parallel execution. This is the prep step for content extraction batching.

## Inputs Consumed

This subroutine consumes prepass outputs; it does not gate on them. `src/data/shared/navigation.json` and `src/data/shared/site-chrome.json` are produced by `prep/shared-data-prepass` and are read here as ordinary inputs. A missing file is an ordinary absent-input condition, not a phase gate — report it and let the caller decide whether to run the prepass first.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes every offer batch output and read under `src/offers/<slug>/data/` |
| `composition_maps_path` | path | No | Path to composition maps directory |
| `writer_content_path` | path | No | Path to writer deliverables folder |
| `component_map` | path | Yes | Path to _component-map.json |

## Process

### Offer-Scoped Batches

When `offer_slug` is bound:

- The offer data root is `src/offers/<slug>/data/`. Every offer batch output and read resolves under it: prepass inputs are read from `src/offers/<slug>/data/navigation.json` and `src/offers/<slug>/data/site-chrome.json` (never `src/data/shared/`), every manifest `units[].path` starts with `src/offers/<slug>/data/`, and batch agents write only there.
- Every batch in the published `_content-batch-assignments.yaml` carries `output_dir: src/offers/<slug>/data`:

```yaml
batches:
  - batch_id: 1
    output_dir: src/offers/<slug>/data
    unit_ids: [offer-landing]
    page_ids: [offer-landing]
    page_count: 1
```

- `manifest.yaml` writes to the same `.spec` context directory as `_content-batch-assignments.yaml` (`/.spec/workspaces/[workspace]/context/development/[project]/`), beside the staged candidate, not `output_path`, so sequential offers do not overwrite each other.
- Every manifest unit's `context_paths` meta-lookup entry names `[output_path]/src/offers/<slug>/data/meta-lookup.json` (the prepass writes it under the offer data root); composition-map entries are unchanged.

When `offer_slug` is absent, `output_dir` is omitted, `manifest.yaml` writes to `output_path`, and every path in this document is unchanged.

### Step 1: Resolve Family Membership

Family membership is decided only by the family-membership resolver — never by writer `page_type`, IA `pageType`, folder names, or data files. When `composition_maps_path` is provided, run:

```
bun .claude/skills/_shared/scripts/family-membership.ts check \
  --compositions <composition_maps_path> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --secondary <unit-id list file>
```

- `--compositions`: the composition maps directory. Custom compositions and template composition `pages[]` lists are read here.
- `--writer-manifest`: the writer `manifest.yaml` under `writer_content_path`; its `units[]` array is the census every page resolves against.
- `--secondary`: a file of unit IDs sourced from the page-planner plan YAML `secondary_pages.pages`.

Exit 0: parse stdout `{families: {type: [unit_id...]}, custom: [...], secondary: [...]}` and classify each writer unit: member of a `families` entry → `family` (with the family name); in `custom` → `custom`; in `secondary` → `secondary`. Exit 1: HALT and report the named errors to their producers (`FAMILY_MEMBER_NO_WRITER_PAGE`, `UNASSIGNED_PAGE`, `UNIT_NO_ARTIFACT_NO_ASSIGNMENT`, `UNIT_NO_ARTIFACT`, `PAGE_IN_TWO_FAMILIES`, `CUSTOM_AND_FAMILY`, `SECONDARY_AND_COMPOSITION`, `DUPLICATE_UNIT_ID`, `DUPLICATE_ROUTE`, `EMPTY_FAMILY`) — the run does not proceed on a partial assignment.

When `writer_content_path` is provided, read `manifest.yaml` and join each `units[]` entry to the resolved sets by `unit_id` (slug) to carry `route`, `path`, and `status` onto the classified item. This join supplies attributes only; the resolver output is the sole membership source.

Fallback: when `composition_maps_path` is absent, extract page routes from `component_map` and classify as `custom`.

Collect into a list with `page_id` (slug), `page_class` (`custom`/`family`/`secondary`), and `family` (template type name, family pages only) per item.

### Step 2: Read Parallel Config

Read from SKILL.md frontmatter:
- `parallel_max`: 5 (from skill config)
- `units_per_agent_per_round`: 8

### Step 3: Partition Agent Units Into Batches

Agent units are:

- One `page` unit per CUSTOM page
- One `page` unit per SECONDARY page
- One `page` unit per family for its representative page — `unit_id` is the representative page slug, marked `review_for: <family>` and `review_only: true`; the agent reviews the script-extracted files for that family instead of extracting

Non-representative family pages are not agent units; they are extracted by `scripts/extract-template-family.ts` from the `script_families` work list. `dev-extract-batch` maps `unit_type: page` only — review units stay `page` units carrying the review markers, never a new `unit_type`.

Ordering: run `extract-template-family.ts` once per `script_families` entry BEFORE dispatching agent batches, so review units have extracted files to review.

Batch distribution over agent units only:

```
batch_size = units_per_agent_per_round  # 8
total_batches = ceil(total_agent_units / batch_size)

FOR each agent unit (index i):
  batch_id = (i % total_batches) + 1
  Assign unit to batch[batch_id]
```

### Step 4: Stage `_content-batch-assignments.candidate.yaml`

Write to `/.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.candidate.yaml`:

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 8
  total_pages: [N]              # all pages: custom + family + secondary
  total_agent_units: [A]        # custom + secondary + family review units
  total_batches: [M]
  phase: content-extraction
script_families:
  services: [services-plumbing, services-electrical]
  locations: [locations-harrison]
  industries: [industries-restaurants]
batches:
  - batch_id: 1
    unit_ids: [homepage, services-plumbing, locations-harrison, industries-restaurants]
    page_ids: [homepage, services-plumbing, locations-harrison, industries-restaurants]
    page_count: 4
rounds:
  - round_number: 1
    batch_ids: [1]
    units_in_round: [A]
```

`script_families` maps each family name to its resolved member unit_ids from the resolver `families` output — the work list `scripts/extract-template-family.ts` consumes, one run per family. The extractor takes `--members <json file>` carrying that resolved member list plus `--writer-manifest`; it no longer scans `page_type` frontmatter to find members. `unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`; `page_ids` stays as human-readable context listing page units only.

Example: a site with three families (services, locations, industries) and one CUSTOM page (homepage) yields one agent extraction unit (`homepage`) and one representative review unit per family (`services-plumbing`, `locations-harrison`, `industries-restaurants`) — four agent units in one batch, plus three `script_families` entries.

**The published `_content-batch-assignments.yaml` is IMMUTABLE once the candidate passes the Step 4.6 `fit` check and is published.**

**Path constraint:** Output must be under `.spec/` to satisfy containment enforcement.

### Step 4.5: Write Manifest

Write `manifest.yaml` to `output_path` in the manifest contract `batch-lane.ts create` requires. `units:` covers agent units only — CUSTOM and SECONDARY pages plus one representative `page` unit per family. Non-representative script-extracted family pages are not manifest units.

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: dev-build-astro
status: in_progress
units:
  - unit_id: homepage
    unit_type: page
    path: src/data/pages/homepage.ts
    spec_path: [writer_content_path]/core-pages/homepage.md
    context_paths:
      - [composition_maps_path]/custom/homepage.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
  - unit_id: services-plumbing
    unit_type: page
    review_for: services
    review_only: true
    path: src/data/services/plumbing.json
    spec_path: [writer_content_path]/service-pages/plumbing.md
    context_paths:
      - [composition_maps_path]/templates/services.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
  - unit_id: locations-harrison
    unit_type: page
    review_for: locations
    review_only: true
    path: src/data/locations/harrison.json
    spec_path: [writer_content_path]/location-pages/harrison.md
    context_paths:
      - [composition_maps_path]/templates/locations.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
  - unit_id: industries-restaurants
    unit_type: page
    review_for: industries
    review_only: true
    path: src/data/industries/restaurants.json
    spec_path: [writer_content_path]/industry-pages/restaurants.md
    context_paths:
      - [composition_maps_path]/templates/industries.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
```

`blueprint` is the top-level key `batch-lane.ts create` requires; copy it from the running handoff's `blueprint` field. `unit_type` is always `page` — `dev-extract-batch` maps no other type. `review_for` and `review_only` mark a representative unit: the worker reviews the family's script-extracted files (starting from `path`, the representative's own data file) instead of extracting. Both keys pass through to `work.items`; `batch-lane.ts create` emits `review_only: true` units even though their `path` already exists on disk. Unit `status:` in the manifest is not file presence — `batch-lane.ts sync` and retry `create` read the recorded unit outcome in `unit-outcomes.json` beside the manifest, so a `review_only` unit is re-dispatched until its worker's `units[]` result is `done`, and a representative review's recorded evidence names the family (`review_for`), the representative (`unit_id`) and the sampled scope (`script_families[review_for]`); sibling pages keep the extraction script's mechanical validation result.

Every unit carries `spec_path`, the repo-rooted path to the unit's spec file (same path convention as write-content unit specs). `check-batch-reads` batch preflight requires the key to name an existing file; resolve it per unit in this order, first existing file winning: (1) the unit's writer deliverable page under `writer_content_path` when provided — the extraction source for create units and the writer source review units read; (2) the unit's composition map (`custom/[slug].json` for CUSTOM units, `templates/[family].json` for family representative units); (3) the `component_map` file itself, the only required path input, covering SECONDARY units with neither.

Every unit also carries `context_paths`, a list of repo-relative paths (same convention as `spec_path`) naming the extra reads a `dev-extract-batch` worker needs: the page's composition map and the shared meta lookup. The key is present on every unit even when empty (`context_paths: []`) because `check-batch-reads` fails a unit missing a declared key.

- A `custom` unit's entry names `[composition_maps_path]/custom/<page_id>.json`.
- A `family` representative (`review_only`) unit's entry names `[composition_maps_path]/templates/<family>.json`.
- A `secondary` unit gets no composition-map entry.
- A unit whose site produced the meta lookup additionally names `[output_path]/src/data/shared/meta-lookup.json` — under a bound `offer_slug`, `[output_path]/src/offers/<slug>/data/meta-lookup.json`. List it only when the file exists on disk at manifest-write time: `prep/shared-data-prepass` writes it only when `meta_mapping_path` was provided, and `check-batch-reads` fails listed paths that do not exist.

### Step 4.6: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest.yaml path] [content_batch_assignments_candidate_path] dev-extract-batch` (check only, writes nothing; pass `--objective`, `--log-dir`, `--phase`, `--id-prefix`, `--round` when the subroutine already knows the create-time values). `manifest.yaml` sits beside the assignments file when `offer_slug` is bound, at `output_path` otherwise — same check, unchanged inputs in both modes.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming `_content-batch-assignments.candidate.yaml` to `_content-batch-assignments.yaml`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's same-type agent units into more batches, rewrite `_content-batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_content-batch-assignments.yaml` untouched, report to the operator.

### Step 5: Return Summary

```
CONTENT BATCH ASSIGNMENTS COMPUTED
===================================
Total pages: [N]
Script families: [F]
Agent units: [A]
Total batches: [M]
Total rounds: [R]
Path: /.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.yaml
```

## Validation Checklist

- [ ] `navigation.json` and `site-chrome.json` consumed as inputs (absence reported, no phase-gate HALT)
- [ ] Every page classified `custom`, `family`, or `secondary` from the `family-membership.ts check` resolver output (never `page_type`, IA `pageType`, folder names, or data files)
- [ ] `script_families` maps each family name to its resolved member unit_ids from the resolver `families` output
- [ ] `_content-batch-assignments.candidate.yaml` staged under `.spec/` and published as `_content-batch-assignments.yaml` with `unit_ids` on every batch
- [ ] `manifest.yaml` written with top-level `blueprint:` and `units:` covering agent units only, each carrying `unit_id`/`unit_type: page`/`path`/`spec_path`/`context_paths`/`status`
- [ ] Every manifest unit's `context_paths` names its composition map by class (`custom/<page_id>.json`, `templates/<family>.json`, none for `secondary`), plus `meta-lookup.json` only when that file exists on disk — `context_paths: []` when no entry applies
- [ ] `_content-batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_content-batch-assignments.yaml`
- [ ] No non-representative script-extracted family page appears as a manifest unit or batch `unit_ids` entry
- [ ] One representative `page` unit per `script_families` entry, marked `review_for` + `review_only: true`
- [ ] `script_families` script runs complete before agent batches dispatch
- [ ] Batch sizes do not exceed `units_per_agent_per_round`
- [ ] Zero-page case handled with HALT + diagnostics
- [ ] When `offer_slug` is bound, every batch carries `output_dir: src/offers/<slug>/data`, every manifest unit path is under that root, prepass reads came from `src/offers/<slug>/data/`, and `manifest.yaml` wrote beside the assignments file under `.spec` — not at `output_path`
