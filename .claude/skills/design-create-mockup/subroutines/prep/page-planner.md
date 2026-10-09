---
name: prep/page-planner
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute shared preparation for page-mockup composition. Reads the IA page inventory,
  chosen variant, and component library. Determines which page types need mockups and
  writes _page-assignments.yaml for each page-builder agent.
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
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "Provide exactly one reference site source: reference_site_path OR reference_url"
outputs:
  - key: page_assignments
    type: path
    description: "_page-assignments.yaml — page assignments with locked aesthetic and component inventory"
  - key: execution_log
    type: path
    description: "Prep summary with assignments path, written to outputs.log_path"
---

# Subroutine: prep/page-planner

## Purpose

Execute shared preparation for page-mockup composition. Reads the IA page inventory, chosen variant (for locked aesthetic extraction), and component library. Determines which page types need mockups and writes `_page-assignments.yaml` that each page-builder agent reads independently. This mirrors the variant-planner prep→build pattern but for compositional (not exploratory) work.

## When to Use

Invoke as the first phase of the page-mockup three-phase parallel flow. The orchestrator spawns one prep agent, waits for completion, then reads the assignments file to create per-page handoffs.

## Key Difference from prep/variant-planner

The variant-planner does **creative exploration** (DNA selection, industry research, trend discovery). The page-planner does **compositional preparation** (aesthetic extraction, component inventory, page-type enumeration). No creative decisions are made here — the aesthetic is locked from the chosen variant.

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
- [ ] `component_library_path` present
- [ ] `chosen_variant_path` present
- [ ] `content_path` present
- [ ] `composition_maps_path` present
- [ ] `ia_path` present
- [ ] `output_path` present

If ANY required input is MISSING: `HALT: MISSING_INPUT: [list of missing]`

### Step 2: Read IA Page Inventory

Read the IA document from `ia_path`. Extract:
- All page types and their template assignments (CUSTOM, template groups)
- Navigation structure
- Total page count

Determine which page types get their own mockup:
- **CUSTOM pages** (homepage, about, contact): each gets a dedicated mockup
- **Template groups** (service pages, location pages): one representative mockup per template type
- **Homepage**: always gets a mockup (rebuilt from components, not reused from variant exploration)

### Step 3: Read Component Library

Read `_component-library.html` from `component_library_path`. Extract:
- All `comp-*` class names (the component vocabulary)
- Component categories (headers, heroes, cards, CTAs, footers, etc.)
- Component count

Read `_component-map.json` for structured component metadata if present.

### Step 4: Extract Locked Aesthetic from Chosen Variant

Read the chosen variant HTML from `chosen_variant_path`. Extract the locked aesthetic decisions:

- **Animation tier:** Which tier (1/2/3) and specific library used
- **Spacing rhythm:** Section padding values, inner element spacing
- **Shadow approach:** None, subtle, or dramatic shadow usage
- **Border radius:** Sharp, rounded, or pill values used
- **Color usage patterns:** How brand vs neutral colors are distributed across sections
- **Background banding:** How alternating section backgrounds are applied
- **Typography scale:** Heading sizes, body size, display size

These values are immutable for all page mockups — they define the visual consistency across the site.

### Step 4.5: Stage Media Context (when `media_path` available)

Read `media_path` from master handoff inputs. When present (`media_path` declares the pool root at the managed tree `/.spec/shared/business/media/web/photos/`):
1. Run `bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <repo root> --output-path <output_path>` once before writing assignments — it stages the pool into `<output_path>/assets/photos/` (pool subdirectory shape preserved) and writes `<output_path>/assets/provenance.json` as `{files: [{delivered_path, source_path, derivative_hash, kind}]}`, covering every file already under `assets/` at staging time (logo and font copies) as `kind: 'asset'` entries beside the pool entries. The script reruns the optimizer itself when the pool result is stale; when the result still is not current, staging fails — end `HALT: PHOTO_STAGING_FAILED` and route the job back to photo-intake-optimizer instead of building.
2. Read `README.md` from the source intake dir (`/.spec/shared/business/media/photos/README.md`) for "Best For" mappings (if exists); the managed tree carries derivatives only, never the README, and `/.spec/shared/business/media/web/photo-map.json` maps each source to its derivative. Resolve each README basename to its staged `assets/photos/…` path through `provenance.json` (`source_path` basename → `delivered_path`), never through `media_path`.
3. Record `media_context` and `asset_paths` in `_page-assignments.yaml`: `media_context` carries the staged bundle root and `provenance_path`; `asset_paths` lists the staged files (logo and font entries plus every `assets/photos/…` `delivered_path`).

The same `stageMockupBundle` call also stages declared video uses (video, poster and caption files under `assets/videos/`) and writes `video_groups[]` into `provenance.json`; staged video `delivered_path`s still join `asset_paths` (video file paths may appear there — they are read-only references, builders never write them).

This enables page-builder agents to select image variant components from the staged photos.

### Step 5: Load Design System Tokens

Read `tokens.yaml` from `design_system_path`. Capture all token categories for injection into page-builder Tailwind configs.

### Step 5.5: Build Section-Component Map Per Page

For each page that has a composition file in `composition_maps_path`, read the composition JSON and build a deterministic `section_component_map`:

**For CUSTOM pages:**
1. Read `composition_maps_path/custom/[slug].json`
2. Extract `sections[].component` — each entry is a `comp-*` class
3. Record the mapping as `section_order: "comp-*-class"` in section order

**For template types:**
1. Read `composition_maps_path/templates/[type].json`
2. Extract `contentArea.sections[].component`
3. Record the mapping as `section_order: "comp-*-class"` in section order

This map is consumed by page-builder (Step 4.1 pre-check) and page-assembler (Step 7.1 validation) for deterministic coverage verification — no fuzzy matching needed downstream.

If a composition section references a component not in `available_components`, record it as `section_name: null` — this will trigger an explicit FAIL in the page-builder pre-check.

### Step 6: Write Page Assignments

Write `_page-assignments.yaml` to the output path:

```yaml
meta:
  project: "[project_name]"
  created: "[YYYY-MM-DD]"
  total_pages: [count]
  locked_aesthetic_source: "[chosen_variant_path]"

locked_aesthetic:
  animation_tier: [1|2|3]
  animation_library: "[tailwind|gsap|motion]"
  spacing_rhythm:
    section_padding: "[e.g., py-24]"
    inner_spacing: "[e.g., space-y-6]"
  shadow_approach: "[none|subtle|dramatic]"
  border_radius: "[sharp|rounded|pill]"
  background_banding: "[description of alternating pattern]"
  typography_scale:
    display: "[size]"
    h1: "[size]"
    h2: "[size]"
    body: "[size]"

available_components:
  - class: "comp-section-{root}"
    category: "[header|hero|card|cta|footer|...]"
    imageVariant: "comp-section-{root}-image"  # present for image-eligible components
  # ... all extracted comp-* classes

media_context:  # present only when media_path provided and Step 4.5 staged the pool
  media_path: "[output_path]/assets/"  # staged bundle root, not the pool
  provenance_path: "[output_path]/assets/provenance.json"
  photo_count: [N]
  categories: ["hero", "team", "service", ...]  # staged photo categories

asset_paths:  # staged delivery files; present only when Step 4.5 staged the pool
  - "assets/logo.svg"
  - "assets/photos/[subdir]/[name]"
  # ... every provenance delivered_path

shared_context:
  tokens_path: "[design_system_path]/tokens.yaml"
  component_library_path: "[component_library_path]"
  content_path: "[content_path]"
  composition_maps_path: "[composition_maps_path]"
  ia_path: "[ia_path]"

pages:
  - page_type: "homepage"
    composition_path: "[composition_maps_path]/custom/homepage.json or null"
    content_file: "[content_path path for homepage content]"
    template_representative: false
    section_component_map:  # deterministic composition-section → comp-* mapping
      1: "comp-hero-home"
      2: "comp-section-services"
      # ... one entry per composition section (keyed by order)
    notes: "Rebuilt from component library — NOT reused from variant exploration"
  - page_type: "[type]"
    composition_path: "[composition_maps_path]/custom/[slug].json or templates/[type].json"
    content_file: "[content_path path for this type]"
    template_representative: [true if representing a template group]
    section_component_map:
      # order: "comp-*-class"
      # ... one entry per composition section for this page
    notes: "[any page-specific notes]"
  # ... one entry per mockup to build
```

**Immutability:** This file is written once by prep and read-only during build.

### Step 7: Write Execution Log

Write prep execution log to `outputs.log_path` with:
- **Summary:** Page count, component count, locked aesthetic summary
- **Assignments path:** Full path to `_page-assignments.yaml`
- **Decisions:** Which page types get mockups and why; template representative selections
- **Locked aesthetic:** Extracted values from chosen variant

## Output

| File | Location | Description |
|------|----------|-------------|
| `_page-assignments.yaml` | `output_path` | Page assignments with locked aesthetic and component inventory |
| Execution log | `outputs.log_path` | Prep summary with assignments path |

## Validation

- [ ] Handoff read and validated (`$schema: handoff-v1`)
- [ ] All required inputs present
- [ ] IA page inventory read — all page types accounted for
- [ ] Component library read — all `comp-*` classes extracted
- [ ] Chosen variant read — all locked aesthetic fields populated
- [ ] Design system tokens loaded
- [ ] `_page-assignments.yaml` written with all required fields
- [ ] Every IA page type covered by at least one mockup assignment
- [ ] Homepage included in assignments (rebuilt from components)
- [ ] `section_component_map` populated for every page that has a composition file — no null values (all composition sections matched to a `comp-*` class)
- [ ] Execution log includes assignments path for orchestrator

## Return

```
DONE
Log: [outputs.log_path]
```
