---
name: prep/page-planner
parent_skill: design-create-compositions
version: "1.0.0"
description: |
  Classify all pages from the IA by pageType and plan the composition strategy. Determines
  which pages get bespoke compositions, which share template compositions, and which use
  simple prose wrappers.
inputs:
  required:
    - key: ia_path
      type: path
      description: "Path to IA deliverable"
    - key: content_path
      type: path
      description: "Path to content deliverables"
    - key: component_map
      type: object
      description: "Parsed _component-map.json"
outputs:
  - key: plan
    type: object
    description: "Composition plan with custom_pages, template_types, secondary_pages, and component_inventory"
  - key: batch_assignments
    type: path
    description: "_batch-assignments.yaml — standard batch contract for batch/composition-batch, written to output_path"
---

# Subroutine: prep/page-planner

## Purpose

Classify all pages from the IA by their pageType and plan the composition strategy. Determines which pages get bespoke compositions, which share template compositions, and which use simple prose wrappers.

## When to Use

Invoke during Step 3 of design-create-compositions (Round 1, sequential).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ia_path` | string | Yes | Path to IA deliverable |
| `content_path` | string | Yes | Path to content deliverables |
| `component_map` | object | Yes | Parsed `_component-map.json` |

## Process

### Step 1: Parse IA Page List

Read the IA deliverable and extract the complete page list with:
- Page name and URL
- TYPE column (template type)
- pageType column (CUSTOM, SECONDARY, or named template type)
- Target keyword

### Step 2: Classify by Composition Strategy

Group pages into three buckets:

| pageType | Strategy | Output |
|----------|----------|--------|
| `CUSTOM` | Bespoke composition — unique section order per page | `custom/[slug].json` |
| Named template (SERVICE, LOCATION, PRODUCT, etc.) | Template composition — shared chrome + content area | `templates/[type].json` |
| `SECONDARY` | Prose wrapper — no composition file needed | Noted in `_composition-notes.md` |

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
        url: /about/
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
      - type: LOCATION
        page_count: 3
        sample_page: summit-nj
  secondary_pages:
    count: N
    pages: [privacy, terms]
  component_inventory:
    total: N
    image_eligible: N
    categories: {heroes-banners: 3, content-blocks: 5, ...}
```

## Write Batch Assignments

After writing the plan YAML, also write `_batch-assignments.yaml` to `output_path` in the standard batch contract format consumed by `batch/composition-batch`:

```yaml
total_units: N           # Total pages across all batches (CUSTOM + template types)
total_batches: M
units_per_batch: 5       # From unit_execution.batching.units_per_agent_per_round
batches:
  - batch_id: 1
    page_ids: [home, about, pricing]
    page_count: 3
  - batch_id: 2
    page_ids: [solutions-hub, industries-hub]
    page_count: 2
```

**Derivation:** Transform `plan.custom_pages.batches` and `plan.template_types.types` into the standard `batches[]` format. Each batch gets a sequential `batch_id` (1-based). Template types can share batches with CUSTOM pages or get their own.

## Validation

- [ ] Every page from IA is classified into exactly one bucket
- [ ] CUSTOM pages have content files identified
- [ ] Template types have sample pages identified
- [ ] Component inventory loaded from `_component-map.json`
- [ ] Batch assignments cover all CUSTOM pages
- [ ] `_batch-assignments.yaml` exists at `output_path` with valid batch contract format
- [ ] Every page appears in exactly one batch
