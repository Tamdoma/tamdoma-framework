---
name: prep/compute-content-batch-assignments
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Consumes prepass outputs and partitions content extraction into
  agent units (one per page: CUSTOM, every family member, and
  SECONDARY). Writes _content-batch-assignments.yaml, immutable once
  the batch-lane fit check passes and the file is published for batch agents.
  Website runs emit the zero-unit form: derived pages get no page unit
  and the manifest carries units: [].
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
    - key: unit_specs_path
      type: path
      description: "Path to writer-copy unit specs. Pass-through for the extraction batch; this subroutine does not read it."
    - key: mockup_path
      type: path
      description: "Path to the approved mockup. Pass-through for the extraction batch; this subroutine does not read it."
  variants:
    - when:
        blueprint:
          - advertising-landing-page
          - landing-pages/advertising-landing-page
      required:
        - key: landing_copy_path
          type: path
          description: "Path to the landing copy deliverable directory (landing-page.md, disclaimer.md, privacy-policy.md, prep/section-sequence.md). The census every landing unit resolves against."
        - key: offer_slug
          type: string
          description: "Bound offer slug (join mode), resolved from blueprint_bindings on the landing blueprint. Batch outputs and reads scope to src/offers/<slug>/data/ and each batch carries output_dir."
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
          description: "Path to writer deliverables folder"
        - key: ia_path
          type: path
          description: "Path to the IA deliverable (page list, pageType classifications)"
        - key: composition_maps_path
          type: path
          description: "Path to composition maps directory"
outputs:
  - key: content_batch_assignments_path
    type: path
    description: "Path to the published _content-batch-assignments.yaml file"
---

# Compute Content Batch Assignments

## Purpose

Partitions all page routes needing data extraction into agent units — one `page` unit per page (CUSTOM pages, every family member, SECONDARY pages) — grouped into batches sized for parallel execution. Every page is extracted by a `dev-extract-batch` worker; there is no script lane and no review lane. This is the prep step for content extraction batching.

Website lane (`offer_slug` absent): derived pages get no `page` unit. `prep/derive-page-data` writes their data files at the end of this route, so the assignments file and the manifest collapse to the zero-unit form (`batches: []`, `units: []`); the membership check in Step 1 still runs so its errors halt before the derivation.

## Inputs Consumed

This subroutine consumes prepass outputs; it does not gate on them. `src/data/shared/navigation.json` and `src/data/shared/site-chrome.json` are produced by `prep/shared-data-prepass` and are read here as ordinary inputs. A missing file is an ordinary absent-input condition, not a phase gate — report it and let the caller decide whether to run the prepass first.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root |
| `component_map` | path | Yes | Path to _component-map.json |
| `unit_specs_path` | path | No | Pass-through for the extraction batch; not read here |
| `mockup_path` | path | No | Pass-through for the extraction batch; not read here |
| `landing_copy_path` | path | Landing blueprint | Landing copy deliverable directory; the census every landing unit resolves against |
| `offer_slug` | string | Landing blueprint | Bound offer slug (join mode); scopes every offer batch output and read under `src/offers/<slug>/data/` |
| `writer_content_path` | path | Website blueprints | Path to writer deliverables folder; `manifest.yaml` inside it is the writer census |
| `ia_path` | path | Website blueprints | Path to the IA deliverable |
| `composition_maps_path` | path | Website blueprints | Path to composition maps directory |

"Landing blueprint" is `advertising-landing-page`; "Website blueprints" are `local-business-website`, `ecommerce-website`, `national-brand-website`. The resolver selects the set from the handoff `blueprint`.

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

- `manifest.yaml` writes to the same `.spec` context directory as `_content-batch-assignments.yaml` (`/.spec/workspaces/[workspace]/context/development/[project]/`), beside the staged candidate, never to `output_path`, so sequential offers do not overwrite each other; `<output_path>/manifest.yaml` is the page-assembly manifest.
- Every manifest unit's `context_paths` meta-lookup entry names `[output_path]/src/offers/<slug>/data/meta-lookup.json` (the prepass writes it under the offer data root); composition-map entries are unchanged.

When `offer_slug` is absent, batch `output_dir` is omitted and every path in this document is unchanged; `manifest.yaml` still writes to the `.spec` context directory and still carries top-level `output_dir: /[output_path]` (Step 4.5).

### Step 1: Resolve Family Membership

Family membership is decided only by the family-membership resolver — never by writer `page_type`, IA `pageType`, folder names, or data files. The resolver runs in one shape, selected by the handoff `blueprint`.

#### Landing shape (`advertising-landing-page`, `landing_copy_path` bound)

```
bun .claude/skills/_shared/scripts/family-membership.ts check \
  --compositions <composition root or the deliverable compositions dir> \
  --landing-census <landing_copy_path> \
  --offer-slug <offer_slug>
```

- `--compositions`: the composition maps root carrying `custom/landing-page.json` — the composition root, or this project's deliverable compositions dir.
- `--landing-census`: `landing_copy_path`. The census is built in-process from `landing-page.md`, `disclaimer.md`, `privacy-policy.md` and `prep/section-sequence.md`; routes come from `offerRoutes(<offer_slug>, [])`. No writer manifest and no IA page list are read.
- `--offer-slug`: the bound offer slug.
- Membership: the base page `landing-page` is the `PRIMARY` page and resolves through its `custom/landing-page.json` composition; the legal stems `disclaimer` and `privacy-policy` take `membership: SECONDARY` from the census legal page list. Every emitted page is a `page` unit.
- A missing base page, legal page or section sequence halts naming the file (`LandingCensusError`), not a finding list.

#### Website shape (`local-business-website`, `ecommerce-website`, `national-brand-website`, `writer_content_path` bound)

When `composition_maps_path` is provided, run:

```
bun .claude/skills/_shared/scripts/family-membership.ts check \
  --compositions <composition_maps_path> \
  --writer-manifest <writer_content_path>/manifest.yaml \
  --secondary <unit-id list file>
```

- `--compositions`: the composition maps directory. Custom compositions and template composition `pages[]` lists are read here.
- `--writer-manifest`: the writer `manifest.yaml` under `writer_content_path`; its `units[]` array is the census every page resolves against.
- `--secondary`: a file of unit IDs sourced from the page-planner plan YAML `secondary_pages.pages`.

Exit 0: parse stdout `{families: {type: [unit_id...]}, custom: [...], secondary: [...], status: [...]}` and classify each writer unit: member of a `families` entry → `family` (with the family name); in `custom` → `custom`; in `secondary` → `secondary`; in `status` → `status`. The `status` set (units whose route maps through the status-kind map) extracts by derivation, never by batch unit. Exit 1: HALT and report the named errors to their producers (`FAMILY_MEMBER_NO_WRITER_PAGE`, `UNASSIGNED_PAGE`, `UNIT_NO_ARTIFACT_NO_ASSIGNMENT`, `UNIT_NO_ARTIFACT`, `PAGE_IN_TWO_FAMILIES`, `CUSTOM_AND_FAMILY`, `SECONDARY_AND_COMPOSITION`, `DUPLICATE_UNIT_ID`, `DUPLICATE_ROUTE`, `EMPTY_FAMILY`) — the run does not proceed on a partial assignment.

When `writer_content_path` is provided, read `manifest.yaml` and join each `units[]` entry to the resolved sets by `unit_id` (slug) to carry `route`, `path`, and `status` onto the classified item. This join supplies attributes only; the resolver output is the sole membership source.

Website shape fallback: when `composition_maps_path` is absent, extract page routes from `component_map` and classify as `custom`.

Collect into a list with `page_id` (slug), `page_class` (`custom`/`family`/`secondary`/`status`), and `family` (template type name, family pages only) per item.

### Step 2: Read Parallel Config

Read from SKILL.md frontmatter:
- `parallel_max`: 5 (from skill config)
- `units_per_agent_per_round`: 8

### Step 3: Partition Agent Units Into Batches

Website lane (`offer_slug` absent): zero agent units. Skip to the zero-unit forms in Steps 4 and 4.5; `prep/derive-page-data` runs every resolved set's derivation after this subroutine returns.

Offer lane agent units are:

- One `page` unit per CUSTOM page
- One `page` unit per family member page (every resolved member of every family)
- One `page` unit per SECONDARY page

Every page unit is dispatched to `dev-extract-batch` for extraction. `dev-extract-batch` maps `unit_type: page` only.

Batch distribution over all agent units:

```
batch_size = units_per_agent_per_round  # 8
total_batches = ceil(total_agent_units / batch_size)

FOR each agent unit (index i):
  batch_id = (i % total_batches) + 1
  Assign unit to batch[batch_id]
```

### Step 4: Stage `_content-batch-assignments.candidate.yaml`

Website lane (`offer_slug` absent): stage the zero-unit form — `total_pages: 0`, `total_agent_units: 0`, `total_batches: 0`, `batches: []`, `rounds: []`.

Offer lane, write to `/.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.candidate.yaml`:

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 8
  total_pages: [N]              # all pages: custom + family + secondary
  total_agent_units: [A]        # equals total_pages: every page is an agent unit
  total_batches: [M]
  phase: content-extraction
batches:
  - batch_id: 1
    unit_ids: [homepage, services-plumbing, services-electrical, locations-harrison, industries-restaurants]
    page_ids: [homepage, services-plumbing, services-electrical, locations-harrison, industries-restaurants]
    page_count: 5
rounds:
  - round_number: 1
    batch_ids: [1]
    units_in_round: [A]
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`; `page_ids` stays as human-readable context listing page units only.

Example: a site with three families (services with two members, locations with one, industries with one) and one CUSTOM page (homepage) yields five agent units — one per page — in one batch.

**The published `_content-batch-assignments.yaml` is IMMUTABLE once the candidate passes the Step 4.6 `fit` check and is published.**

**Path constraint:** Output must be under `.spec/` to satisfy containment enforcement.

### Step 4.5: Write Manifest

Write `manifest.yaml` to `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`, beside `_content-batch-assignments.yaml`, in the manifest contract `batch-lane.ts create` requires — never to `output_path`, where `<output_path>/manifest.yaml` is the page-assembly manifest. Top-level `output_dir: /[output_path]` keeps worker output writing to the project through `batch-lane.ts` outdir resolution.

Website lane (`offer_slug` absent): `units: []`. The derived page data under `output_dir` is committed at the phase close through the manifest's `output_dir`, so the manifest keeps only `blueprint:`, `output_dir:` and the empty units list:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: dev-build-astro
status: in_progress
output_dir: /[output_path]
units: []
```

Offer lane, `units` covers every page: CUSTOM pages, every family member, and SECONDARY pages.

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: dev-build-astro
status: in_progress
output_dir: /[output_path]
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
    path: src/data/services/plumbing.json
    spec_path: [writer_content_path]/service-pages/plumbing.md
    context_paths:
      - [composition_maps_path]/templates/services.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
  - unit_id: locations-harrison
    unit_type: page
    path: src/data/locations/harrison.json
    spec_path: [writer_content_path]/location-pages/harrison.md
    context_paths:
      - [composition_maps_path]/templates/locations.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
  - unit_id: industries-restaurants
    unit_type: page
    path: src/data/industries/restaurants.json
    spec_path: [writer_content_path]/industry-pages/restaurants.md
    context_paths:
      - [composition_maps_path]/templates/industries.json
      - [output_path]/src/data/shared/meta-lookup.json
    status: pending
```

`blueprint` is the top-level key `batch-lane.ts create` requires; copy it from the running handoff's `blueprint` field. `unit_type` is always `page` — `dev-extract-batch` maps no other type. The remaining unit fields below describe the offer-lane units; the website lane emits none. Unit `status:` in the manifest is not file presence — `batch-lane.ts sync` and retry `create` read the recorded unit outcome in `unit-outcomes.json` beside the manifest, so a unit is re-dispatched until its worker's `units[]` result is `done`.

Every unit carries `spec_path`, the repo-rooted path to the unit's spec file (same path convention as write-content unit specs). `check-batch-reads` batch preflight requires the key to name an existing file; resolve it per unit in this order, first existing file winning: (1) the unit's writer deliverable page under `writer_content_path` when provided — under `landing_copy_path` on the landing blueprint — the extraction source; (2) the unit's composition map (`custom/[slug].json` for CUSTOM units, `templates/[family].json` for family members); (3) the `component_map` file itself, the only required path input, covering SECONDARY units with neither.

Every unit also carries `context_paths`, a list of repo-relative paths (same convention as `spec_path`) naming the extra reads a `dev-extract-batch` worker needs: the page's composition map, the page's component files (the Props source), and the shared meta lookup. The key is present on every unit even when empty (`context_paths: []`) because `check-batch-reads` fails a unit missing a declared key.

- A `custom` unit's entry names `[composition_maps_path]/custom/<page_id>.json`.
- A `family` member unit's entry names `[composition_maps_path]/templates/<family>.json`.
- A `secondary` unit gets no composition-map entry.
- Every unit with a composition map additionally names its component `.astro` files: resolve each `component` id in the unit's composition sections through the `component_map` `astroComponent` entries joined at the component-library dir, and list each file that exists on disk. The composition map already carries the candidate binding, prop overrides, and image bindings; the component files carry the Props interfaces the entries must fit.
- A unit whose site produced the meta lookup additionally names `[output_path]/src/data/shared/meta-lookup.json` — under a bound `offer_slug`, `[output_path]/src/offers/<slug>/data/meta-lookup.json`. List it only when the file exists on disk at manifest-write time: `prep/shared-data-prepass` writes it only when `meta_mapping_path` was provided, and `check-batch-reads` fails listed paths that do not exist.

### Step 4.6: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest.yaml path] [content_batch_assignments_candidate_path] dev-extract-batch` (check only, writes nothing; pass `--objective`, `--log-dir`, `--phase`, `--id-prefix`, `--round` when the subroutine already knows the create-time values). `manifest.yaml` sits beside the assignments file in both modes — same check, unchanged inputs.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming `_content-batch-assignments.candidate.yaml` to `_content-batch-assignments.yaml`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's same-type agent units into more batches, rewrite `_content-batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_content-batch-assignments.yaml` untouched, report to the operator.

### Step 5: Return Summary

```
CONTENT BATCH ASSIGNMENTS COMPUTED
===================================
Total pages: [N]
Agent units: [A]
Total batches: [M]
Total rounds: [R]
Path: /.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.yaml
```

## Validation Checklist

- [ ] `navigation.json` and `site-chrome.json` consumed as inputs (absence reported, no phase-gate HALT)
- [ ] Every page classified `custom`, `family`, or `secondary` from the `family-membership.ts check` resolver output (never `page_type`, IA `pageType`, folder names, or data files)
- [ ] `_content-batch-assignments.candidate.yaml` staged under `.spec/` and published as `_content-batch-assignments.yaml` with `unit_ids` on every batch
- [ ] `manifest.yaml` written beside `_content-batch-assignments.yaml` under `.spec` (never at `output_path`) with top-level `blueprint:`, `output_dir: /[output_path]` and `units:` covering every offer-lane page (custom + every family member + secondary), each carrying `unit_id`/`unit_type: page`/`path`/`spec_path`/`context_paths`/`status`; website lane emits `units: []`
- [ ] Every manifest unit's `context_paths` names its composition map by class (`custom/<page_id>.json`, `templates/<family>.json`, none for `secondary`), its component `.astro` files when present on disk, plus `meta-lookup.json` only when that file exists on disk — `context_paths: []` when no entry applies
- [ ] `_content-batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_content-batch-assignments.yaml`
- [ ] No script-lane or review-lane keys appear in the published assignments or manifest
- [ ] Batch sizes do not exceed `units_per_agent_per_round`
- [ ] Zero-page case handled with HALT + diagnostics
- [ ] When `offer_slug` is bound, every batch carries `output_dir: src/offers/<slug>/data`, every manifest unit path is under that root, prepass reads came from `src/offers/<slug>/data/`, and `manifest.yaml` wrote beside the assignments file under `.spec` in both modes
