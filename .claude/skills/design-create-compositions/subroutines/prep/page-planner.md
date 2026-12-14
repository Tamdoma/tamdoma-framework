---
name: prep/page-planner
parent_skill: design-create-compositions
version: "1.0.0"
description: |
  Classify all pages from the page plan by page_type and plan the composition strategy. Determines
  which pages get bespoke compositions, which share template compositions, and which use
  simple prose wrappers.
inputs:
  required:
    - key: component_map
      type: path
      description: "Path to _component-map.json"
  optional:
    - key: mockup_path
      type: path
      description: "Approved HTML mockup file for CUSTOM pages; set on every custom unit's manifest mockup_path"
  variants:
    - when:
        blueprint:
          - advertising-landing-page
          - landing-pages/advertising-landing-page
      required:
        - key: landing_copy_path
          type: path
          description: "Landing copy deliverable dir; its census replaces the IA and the writer manifest"
        - key: offer_slug
          type: string
          description: "Bound offer slug; the landing base page route is /<offer_slug>"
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
          description: "Path to IA deliverable"
        - key: content_path
          type: path
          description: "Path to content deliverables"
        - key: wireframes_path
          type: path
          description: "Wireframe set root; each unit's stem list is named per route by read-wireframes.ts"
        - key: page_plan_path
          type: path
          description: "Stamped page plan (page-plan.yaml); its entries carry name, route, type, page_type and keyword per page"
outputs:
  - key: plan
    type: object
    description: "Composition plan with custom_pages, template_types, secondary_pages, and component_inventory"
  - key: batch_assignments
    type: path
    description: "_batch-assignments.yaml — standard batch contract for design-compose-batch, published to output_path after the fit check passes"
---

# Subroutine: prep/page-planner

## Purpose

Classify all pages from the page plan by their page_type and plan the composition strategy. Determines which pages get bespoke compositions, which share template compositions, and which use simple prose wrappers.

## When to Use

Invoke during Step 3 of design-create-compositions (Round 1, sequential).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `component_map` | path | Yes | Path to `_component-map.json` |
| `offer_slug` | string | Yes on `advertising-landing-page` | Bound offer slug; the landing base page route is `/<offer_slug>` |
| `mockup_path` | path | No | Approved HTML mockup file for CUSTOM pages |
| `landing_copy_path` | path | Yes on `advertising-landing-page` | Landing copy deliverable dir; its census replaces the IA and the writer manifest |
| `ia_path` | path | Yes on the website blueprints | Path to IA deliverable |
| `content_path` | path | Yes on the website blueprints | Path to content deliverables |
| `wireframes_path` | path | Yes on the website blueprints | Wireframe set root `W`; each unit's stem list is named per route by the shared reader |
| `page_plan_path` | path | Yes on the website blueprints | Stamped page plan (`page-plan.yaml`); its entries carry `name`, `route`, `type`, `page_type` and `keyword` per page |

## Process

### Step 1: Read the Page List

**Website path:** read the complete page list from the entries of `page_plan_path`, never from the IA tree columns. Each entry gives:
- `name` and `route`
- `type` (template type)
- `page_type` (CUSTOM, SECONDARY, or named template type)
- `keyword` (`-` for none)

**Landing path (`blueprint: advertising-landing-page`):** there is no IA and no writer manifest. Read the census once with the shared reader and never re-derive its rules:

```
bun .claude/skills/_shared/scripts/read-landing-census.ts <landing_copy_path>
```

It returns `{ basePage, legalPages, sections, variantPages }` read from `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, and `prep/section-sequence.md`. The page list is the base page (`landing-page`, url `/<offer_slug>`, content file `landing-page.md`) plus one SECONDARY entry per legal page (`disclaimer`, `privacy-policy`). Template types count zero.

Section identity for `content_source` and `binding.sources` on this path is the kebab-cased census section id: strip a `(...)` qualifier, lowercase, and turn every non-alphanumeric run into `-`, in section-sequence order. Compositions bind these ids, never IA section names and never the `##` headings inside `landing-page.md` (a heading like `## Hero Section` is a label, not a source id).

### Step 2: Classify by Composition Strategy

Group pages into three buckets by `page_type`:

| `page_type` | Strategy | Output |
|----------|----------|--------|
| `CUSTOM` | Bespoke composition — unique section order per page | `custom/[slug].json` |
| Named template (SERVICE, LOCATION, PRODUCT, etc.) | Template composition — shared content area | `templates/[type].json` |
| `SECONDARY` | Prose wrapper — no composition file needed | Noted in `_composition-notes.md` |

### Step 2b: Name Each Unit's Wireframe Stem List

Website blueprints only. For each CUSTOM page route and each template member route, run the shared reader:

```
bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>
```

It prints the joined route JSON, including `stem`. The unit's `wireframe_path` is `<wireframes_path>/wireframes/<stem>.md`. Template members that resolve to different stems split the template into one unit per stem: unit_id `<stem>`, path `templates/<stem>.json`, `members` filtered to that stem's members. A template whose members share one stem keeps its type naming and path. A reader exit 1 stops the planner with the reader's error. Never fall back to a type-named wireframe file.

Landing units carry `wireframe_path: null`.

### Step 3: Inventory Available Components

From `_component-map.json`, build a lookup:
- Component ID → capabilities (image variants, content area, overflow)
- Component ID → taxonomy category
- Component ID → which pages originally used it

### Step 4: Plan Agent Distribution

For parallel execution, plan work distribution:
- Group CUSTOM pages into batches of ~3-5 pages per agent
- Group template types into batches (all templates can usually fit in 1-2 agents)
- Estimate total composition count

## Output

```yaml
plan:
  custom_pages:
    count: N
    pages:
      - slug: home
        url: /
        content_file: home.md
      - slug: about
        url: /about
        content_file: about.md
    batches:
      - [home, about, pricing]
      - [solutions-hub, industries-hub]
  template_types:
    count: N
    types:
      - type: SERVICE
        page_count: 8
        sample_page: plumbing-services
        members:
          - unit_id: plumbing-services
            route: /plumbing
            source_ref: "[member's content file path from writer manifest units[].path]"
          - unit_id: electrical-services
            route: /electrical
            source_ref: "[member's content file path from writer manifest units[].path]"
      - type: LOCATION
        page_count: 3
        sample_page: summit-nj
        members:
          - unit_id: summit-nj
            route: /locations/summit-nj
            source_ref: "[member's content file path from writer manifest units[].path]"
  secondary_pages:
    count: N
    pages: [privacy, terms]
  component_inventory:
    total: N
    image_eligible: N
    categories: {heroes-banners: 3, content-blocks: 5, ...}
```

**Landing path (`blueprint: advertising-landing-page`):** the plan carries one CUSTOM page, two SECONDARY pages, and no template types:

```yaml
plan:
  custom_pages:
    count: 1
    pages:
      - slug: landing-page
        url: /<offer_slug>
        content_file: landing-page.md
    batches:
      - [landing-page]
  template_types:
    count: 0
    types: []
  secondary_pages:
    count: 2
    pages: [disclaimer, privacy-policy]
  component_inventory:
    total: N
    image_eligible: N
    categories: {heroes-banners: 3, content-blocks: 5, ...}
```

## Write Batch Assignments

The plan YAML is written to `output_path` as `_composition-plan.yaml`. After writing it, also stage `_batch-assignments.candidate.yaml` at `output_path` in the standard batch contract format consumed by `design-compose-batch` workers:

```yaml
total_units: N           # Total units across all batches (CUSTOM pages + template types)
total_batches: M
units_per_batch: 8       # From unit_execution.batching.units_per_agent_per_round
batches:
  - batch_id: 1
    unit_ids: [home, about, pricing]
    unit_count: 3
  - batch_id: 2
    unit_ids: [solutions-hub, industries-hub, service, location]
    unit_count: 4
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`. A unit_id is the page slug for CUSTOM pages and the lowercase template-type name for template units, or the stem for a template split by stem.

**Derivation:** Transform `plan.custom_pages.batches` and `plan.template_types.types` into the standard `batches[]` format. Each batch gets a sequential `batch_id` (1-based). Template types can share batches with CUSTOM pages or get their own.

## Write Manifest

Also write `manifest.yaml` to `output_path` in the manifest contract `batch-lane.ts create` requires:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: design-create-compositions
status: in_progress
units:
  - unit_id: home
    unit_type: custom
    path: custom/home.json
    content_files:
      - "[repo-rooted content file for this page]"
    members: null
    component_map_path: "[repo-rooted path to _component-map.json]"
    tokens_path: "[repo-rooted path to design-system tokens.yaml]"
    wireframe_path: "<wireframes_path>/wireframes/<stem>.md"  # stem printed by read-wireframes.ts for this route
    mockup_path: null  # or repo-rooted approved mockup file
    design_evidence_path: "[repo-rooted path to _component-library.html]"  # or null when absent
    photo_map_path: "/.spec/shared/business/media/web/photo-map.json"  # or null when the pool map does not exist
    photo_notes_path: "/.spec/shared/business/media/photos/README.md"  # or null when the photo README does not exist
    source_paths: ["/.spec/shared/business/media/web/photo-map.json", "/.spec/shared/business/media/photos/README.md"]  # existing photo paths only, or [] when neither exists
    status: pending
  - unit_id: service
    unit_type: template
    path: templates/service.json
    content_files:
      - "[repo-rooted sample page 1]"
      - "[repo-rooted sample page 2]"
    members:
      - unit_id: plumbing-services
        route: /plumbing
        source_ref: "[repo-rooted content file for this member page]"
      - unit_id: electrical-services
        route: /electrical
        source_ref: "[repo-rooted content file for this member page]"
      # ... every member of the family
    component_map_path: "[repo-rooted path to _component-map.json]"
    tokens_path: "[repo-rooted path to design-system tokens.yaml]"
    wireframe_path: "<wireframes_path>/wireframes/<stem>.md"  # the one stem every member route resolves to
    mockup_path: null
    design_evidence_path: "[repo-rooted path to _component-library.html]"  # or null when absent
    photo_map_path: "/.spec/shared/business/media/web/photo-map.json"  # or null when the pool map does not exist
    photo_notes_path: "/.spec/shared/business/media/photos/README.md"  # or null when the photo README does not exist
    source_paths: ["/.spec/shared/business/media/web/photo-map.json", "/.spec/shared/business/media/photos/README.md"]  # existing photo paths only, or [] when neither exists
    status: pending
  # ... one unit per CUSTOM page and per template type (per stem when a type's members split)
```

`unit_type` values must equal `design-compose-batch`'s `batch.units` keys: `custom` for CUSTOM pages, `template` for template-type units. `path` is the unit's composition output relative to `output_path` (`custom/[slug].json`, `templates/[type].json`, or `templates/<stem>.json` for a template split by stem).

`content_files` is a list: the page's content file for `custom` units, the 2-3 sample pages for `template` units. Consumed by `build/page-composition` Step 1 for custom and `build/template-composition` Steps 1 and 3.5 for template. `members` is required on `template` units: the complete family member list from `template_types.types[].members`, one `{ unit_id, route, source_ref }` entry per member — `unit_id` is the writer `units[].unit_id`, `route` is the writer unit's `route`, `source_ref` is the writer unit's `path` (its content file). The composer worker reads every `members[].source_ref` on create and writes `pages[]` from it, so `members` must list every family member, not a sample; `content_files` stays the 2-3 shape samples. `members` is `null` on `custom` units — the create read contract requires the key on every unit. `component_map_path` is the repo-rooted `_component-map.json`. Consumed by `build/page-composition` Step 2 and `build/template-composition` Steps 3 and 3.5. `tokens_path` is the repo-rooted design-system `tokens.yaml`. Consumed by `build/page-composition` Step 4 and `build/template-composition` Step 3. `wireframe_path` is `<wireframes_path>/wireframes/<stem>.md`, where `stem` is what `read-wireframes.ts` prints for the unit's route (Step 2b), on every `custom` and `template` unit; landing units carry `null`. Consumed by `build/page-composition` Step 3 and `build/template-composition` Step 1. `mockup_path` is `null` or the approved mockup file (`custom` only; `null` for `template`). When this run received the optional `mockup_path` input, set it on every `custom` unit (single-mockup runs cover one custom page; multi-mockup mapping is out of scope). Consumed by `build/page-composition` Step 6b. `design_evidence_path` is the `_component-library.html` beside `component_map`, or `null` when that file is absent; set the key on every unit either way. Consumed by `build/page-composition` Step 2 and `build/template-composition` Step 3 for approved component structure, shown props, and visual literals. `photo_map_path` is `/.spec/shared/business/media/web/photo-map.json`, the client photo pool map the composer picks images from; emit it on every unit when the file exists — it exists at compose time because the audit creates it earlier in the pipeline — and set `null` when absent. `photo_notes_path` is `/.spec/shared/business/media/photos/README.md`, the photo README, or `null` when that file is absent. `source_paths` is the list of the photo paths that exist (map and notes, in that order), or `[]` when neither exists. The list exposes them as declared business reads for `design-compose-batch`. Repair-mode units carry the same three keys, derived by the audit's unit derivation rather than this planner.

**Landing path (`blueprint: advertising-landing-page`):** the manifest holds one `custom` unit and no template units:

```yaml
units:
  - unit_id: landing-page
    unit_type: custom
    path: custom/landing-page.json
    route: /<offer_slug>
    content_sources: [hero, problem, solution, benefits, mechanism, proof, form, faq, final-cta]  # kebab-cased census names in section-sequence order
    content_files:
      - "<landing_copy_path>/landing-page.md"
    members: null
    component_map_path: "[repo-rooted path to _component-map.json]"
    tokens_path: "[repo-rooted path to design-system tokens.yaml]"
    wireframe_path: null
    mockup_path: null  # or repo-rooted approved mockup file when the mockup_path input was passed
    design_evidence_path: "[repo-rooted path to _component-library.html]"  # or null when absent
    photo_map_path: "/.spec/shared/business/media/web/photo-map.json"  # or null when the pool map does not exist
    photo_notes_path: "/.spec/shared/business/media/photos/README.md"  # or null when the photo README does not exist
    source_paths: ["/.spec/shared/business/media/web/photo-map.json", "/.spec/shared/business/media/photos/README.md"]  # existing photo paths only, or [] when neither exists
    status: pending
```

Legal pages get no unit: they use the declared boilerplate layout and appear only in `plan.secondary_pages.pages`.

## Check Batch Fit

After staging `_batch-assignments.candidate.yaml` and writing `manifest.yaml`, run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [output_path]/manifest.yaml [output_path]/_batch-assignments.candidate.yaml design-compose-batch --parent [parent-handoff-path]` (check only, writes nothing; pass `--objective`, `--log-dir`, `--id-prefix`, `--round` when the subroutine already knows the create-time values).

`members` entries serialize into `work.items`, so a large family enlarges its unit and can trip `fit`. An oversized family is refused or split by `fit` with its named reason — never trim `members` to samples to pass.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming the candidate to `[output_path]/_batch-assignments.yaml`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's same-type units (same `unit_type` group) into more batches, rewrite `_batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator.

## Validation

- [ ] Every page from IA is classified into exactly one bucket
- [ ] CUSTOM pages have content files identified
- [ ] Template types have sample pages identified
- [ ] Component inventory loaded from `_component-map.json`
- [ ] Batch assignments cover all CUSTOM pages
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_batch-assignments.yaml` at `output_path` with `unit_ids` on every batch
- [ ] `manifest.yaml` exists at `output_path` with top-level `blueprint:` and `units:` carrying `unit_id`/`unit_type`/`path`/`status` plus `content_files`/`members`/`component_map_path`/`tokens_path`/`wireframe_path`/`mockup_path`/`design_evidence_path`/`photo_map_path`/`photo_notes_path`/`source_paths` — every `template` unit's `members` lists every family member and every `custom` unit carries `members: null`; `photo_map_path` is non-null on every unit when the pool map exists, else `null`
- [ ] A unit missing `photo_map_path` fails `batch-missing-read` at lane start
- [ ] A `photo_map_path` the unit does not also list in `source_paths` blocks the worker's business read
- [ ] Every page appears in exactly one batch
- [ ] Website path: every `custom` and `template` unit's `wireframe_path` is `<wireframes_path>/wireframes/<stem>.md` from `read-wireframes.ts`, and every member of a template unit resolves to that one stem
- [ ] Landing path: the census was read through `read-landing-census.ts`, the plan holds one CUSTOM page, two SECONDARY pages and zero template types, and section ids are the kebab-cased census ids in sequence order
