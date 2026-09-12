---
name: prep/variant-planner
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute shared preparation work (handoff validation, token loading, industry research,
  DNA selection) once before parallel variant builds. Writes _variant-assignments.yaml
  and _batch-assignments.yaml for downstream build agents.
inputs:
  required:
    - key: master_handoff_path
      type: string
      description: "Path to the master handoff JSON ($ARGUMENTS). All other inputs are extracted from the handoff at runtime."
  optional:
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
  one_of:
    - mode: exactly_one
      keys: [reference_site_path, reference_url]
      description: "Provide exactly one reference site source: reference_site_path OR reference_url"
outputs:
  - key: variant_assignments
    type: path
    description: "_variant-assignments.yaml — DNA assignments for all variants, written to unit-specs path"
  - key: batch_assignments
    type: path
    description: "_batch-assignments.yaml — standard batch contract for design-variant-batch, written to output_path"
  - key: execution_log
    type: path
    description: "Prep summary with assignments path, written to outputs.log_path"
---

# Subroutine: prep/variant-planner

## Purpose

Execute the shared preparation work (SKILL.md Steps 0-4) once before parallel variant builds. Loads handoff, validates inputs, reads all design tokens, researches industry trends, performs DNA selection, and writes a `_variant-assignments.yaml` file that each build agent reads independently. This eliminates context pollution from sequential variant building.

## When to Use

Invoke as the first phase of the three-phase parallel flow. The orchestrator spawns one prep agent, waits for completion, then reads the assignments file path from the execution log to create per-variant handoffs.

## Token Efficiency

The prep agent reads expensive shared context once. Each build agent reads only its slim assignment.

| Resource | Prep Agent (reads once) | Build Agent (reads per-variant) |
|----------|------------------------|-------------------------------|
| `tokens.yaml` | ~8 KB | ~8 KB (must inject into Tailwind) |
| `design-dna.md` (~1800 lines) | ~25 KB | 0 (DNA selection already done) |
| WebSearch results (2+ queries) | ~15 KB/query | 0 (trends in assignments) |
| Industry Fit Guide analysis | ~5 KB | 0 (fit scores in assignments) |
| `_variant-assignments.yaml` | Writes | ~1-2 KB (reads own entry only) |
| **Total shared context saved per build agent** | | **~45-60 KB** |

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `master_handoff_path` | string | Yes | Path to the master handoff JSON (`$ARGUMENTS`). All other inputs are extracted from the handoff at runtime. |

## Process

### Step 1: Read and Validate Handoff

1. Read handoff JSON from `master_handoff_path`
2. If path is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths from `handoff.outputs.*`
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

Verify ALL required inputs:
- [ ] `design_system_path` present
- [ ] `pages` array present
- [ ] `content_path` exists
- [ ] `output_path` present

If ANY required input is MISSING: `HALT: MISSING_INPUT: [list of missing]`

### Step 2: Load ALL Design Tokens

Read `tokens.yaml` from `design_system_path` and capture every token category listed in `kit/contracts.md` > "Required Token Categories" (brand colors, neutral scale, semantic colors, surface colors, typography colors, border colors, font families, Google Fonts URL, accessibility settings).

Capture every token. Build agents inject these into their Tailwind configs.

### Step 3: Extract Business Type

Extract `business_type` from `meta.business_type` in `tokens.yaml`.

This value drives industry research (Step 4) and DNA selection (Steps 5-7).

### Step 4: WebSearch Industry Trends

**Mandatory WebSearch** using extracted `business_type`:

- **Query 1:** `"[business_type] website design trends [current_year]"`
  - Extract: Layout patterns, hero section styles, navigation patterns
  - Note: Modern conventions for this industry

- **Query 2:** `"[business_type] website examples modern"`
  - Extract: Color usage, imagery style, interaction patterns
  - Note: What top competitors are doing

Document 3-5 applicable trends with source URLs. These are recorded in the assignments file under `industry_research.trends` for the finalize agent to include in `_mockup-notes.md`.

### Step 5: Read Design DNA Library

Read `libraries/design-dna.md` for the full DNA classification system:
- All 9 dimension definitions (Layout, Depth, Color, Tone, Era, Motion, Touch, Typography, Imagery)
- Named styles and their dimension combinations
- Compatibility Matrix for internal coherence
- Industry Fit Guide (12-industry table)
- Styles to Avoid table

### Step 6: Consult Industry Fit Guide

Using the Industry Fit Guide from `design-dna.md`:

1. Look up `business_type` in the 12-industry table
2. Identify recommended aesthetics (high fit score)
3. Identify adjacent aesthetics (moderate fit, creative risk)
4. Identify unconventional aesthetics (low fit but bold)
5. Check the "Styles to Avoid" table to filter out bad combinations

### Step 7: Select DNA Combinations

Select 3 diverse DNA dimension combinations, weighted by industry fit:

- **1 variant:** Industry-recommended aesthetic (high fit score)
- **1 variant:** Adjacent/unexpected aesthetic (moderate fit, creative risk)
- **1 variant:** Deliberately unconventional (low fit but bold -- the "what if?" option)

**Diversity constraint:** No two variants share the same Layout + Depth + Typography combination.

Use the Compatibility Matrix for internal coherence within each combination.

### Step 8: Apply Client Direction

If `client_direction` is present in the handoff:
- Assign variant-01 as the baseline that most closely matches the client direction
- Set its category to `baseline`
- Adjust remaining selections to ensure diversity away from the baseline

If no client direction, variant-01 is the strongest industry-recommended combination.

### Step 9: Write Variant Assignments

Write `_variant-assignments.yaml` to `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/`:

```yaml
meta:
  project: "[project_name]"
  business_type: "[extracted business_type]"
  created: "[YYYY-MM-DD]"
  total_variants: [count]

shared_context:
  tokens_path: "[design_system_path]/tokens.yaml"
  content_path: "[master_handoff_path]"
  asset_map_present: "[true if asset_map in handoff inputs, false otherwise]"
  composition_maps_path: "[composition_maps_path or null]"
  ia_path: "[ia_path or null]"
  brand_assets_path: "[brand_assets_path or null]"
  reference_mockup: "[reference path or null]"
  template_path: ".claude/skills/design-create-mockup/kit/pattern-mockup-template.html"

industry_research:
  trends:
    - trend: "[trend description]"
      source: "[URL]"
      application: "[how to apply across variants]"

variants:
  - variant_number: 1
    style_name: "[kebab-case-name]"
    category: "[baseline|industry-recommended|adjacent|unconventional]"
    dna_dimensions:
      layout: "[choice]"
      depth: "[choice]"
      color: "[choice]"
      tone: "[choice]"
      era: "[choice]"
      motion: "[choice]"
      touch: "[choice]"
      typography: "[choice]"
      imagery: "[choice]"
    rationale: "[why this combination for this business type]"
    client_direction: "[optional: specific guidance for this variant]"
  # ... through variant N
```

**Immutability:** This file is written once by prep and read-only during build. Build agents must not modify it.

### Step 9.5: Write Batch Assignments

After writing `_variant-assignments.yaml`, also write `_batch-assignments.yaml` to `output_path` in the standard batch contract format consumed by `design-variant-batch` workers:

```yaml
total_units: N           # Total variant count
total_batches: M
units_per_batch: 8       # From unit_execution.batching.units_per_agent_per_round
batches:
  - batch_id: 1
    unit_ids: ["variant-01", "variant-02", "variant-03"]
    variant_count: 3
```

`unit_ids` is the machine-read key `make-batch-handoffs.sh` joins against manifest `units[].unit_id`.

**Derivation:** Transform `variants[]` from `_variant-assignments.yaml` into the standard `batches[]` format. Each variant's `unit_id` is `"variant-{variant_number:02d}"`. Group into batches of `units_per_agent_per_round`.

### Step 9.6: Write Manifest

Also write `manifest.yaml` to `output_path` in the manifest contract `make-batch-handoffs.sh` requires:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: design-create-mockup
status: in_progress
units:
  - unit_id: variant-01
    unit_type: variant
    path: variant-01-[style-name].html
    status: pending
  # ... one unit per variant
```

`unit_type` must equal `design-variant-batch`'s `batch.units` key: `variant`. `path` is the variant HTML file relative to `output_path` (`variant-NN-[style-name].html` per `build/variant-builder`).

### Step 10: Write Execution Log

Write prep execution log to `outputs.log_path` with:
- **Summary:** Business type, variant count, DNA selections
- **Assignments path:** Full path to `_variant-assignments.yaml` (orchestrator reads this to create per-variant handoffs)
- **Industry research:** Trends discovered and applicability assessment
- **Decisions:** DNA selection rationale, diversity constraint verification

## Output

| File | Location | Description |
|------|----------|-------------|
| `_variant-assignments.yaml` | `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/` | DNA assignments for all variants |
| `_batch-assignments.yaml` | `output_path` | Standard batch contract for `design-variant-batch` |
| Execution log | `outputs.log_path` | Prep summary with assignments path |

### Prep Handoff Contract

The orchestrator must include `outputs.deliverable_path` in the prep handoff — required by `validate-handoff-schema.ts:617`. Point it to the assignments file:

```json
{
  "$schema": "handoff-v1",
  "id": "mockup-002-prep",
  "skill": "design-create-mockup",
  "subroutines": ["prep/variant-planner"],
  "mode": "blueprint",
  "inputs": {
    "subroutines": ["prep/variant-planner"],
    "pages": ["homepage"],
    "content_path": ".spec/workspaces/[workspace]/deliverables/writing/pages/[project]/",
    "output_path": ".spec/workspaces/[workspace]/deliverables/design/mockups/[project]/",
    "design_system_path": ".spec/workspaces/[workspace]/deliverables/design/systems/[project]/",
    "master_handoff_path": ".spec/orchestrator/handoffs/mockup-002.json"
  },
  "outputs": {
    "deliverable_path": ".spec/workspaces/[workspace]/context/design/[project]/unit-specs/_variant-assignments.yaml",
    "log_path": ".spec/workspaces/[workspace]/logs/design/mockup/[date]-[project]-prep.md"
  },
  "user_confirmation": {
    "proceed": true
  }
}
```

**Note:** `outputs.deliverable_path` points to the assignments YAML (the primary artifact), not the log. The orchestrator reads the assignments path from this field to create per-variant handoffs.

## Validation

- [ ] Handoff read and validated (`$schema: handoff-v1`)
- [ ] All required inputs present (design_system_path, pages, content_path, output_path)
- [ ] ALL tokens loaded from tokens.yaml (not a subset)
- [ ] `business_type` extracted from meta
- [ ] WebSearch performed for industry trends (minimum 2 queries)
- [ ] WebSearch performed for industry examples
- [ ] 3-5 applicable trends documented with source URLs
- [ ] `design-dna.md` read for DNA classification
- [ ] Industry Fit Guide consulted for `business_type`
- [ ] 3 DNA combinations selected
- [ ] No two variants share Layout + Depth + Typography combination
- [ ] Distribution: 1 industry-recommended, 1 adjacent, 1 unconventional
- [ ] Client direction applied (if present in handoff)
- [ ] `_variant-assignments.yaml` written to unit-specs path
- [ ] Execution log includes assignments path for orchestrator

## Return

```
DONE
Log: [outputs.log_path]
```
