---
name: phases/whole-skill-page-mockups
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute the full page mockup composition path when Direct Mode selects
  the locked-aesthetic page flow.
inputs:
  required:
    - key: component_library_path
      type: path
      description: "Path to component library directory"
    - key: chosen_variant_path
      type: path
      description: "Path to client-chosen variant HTML"
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
    - key: output_path
      type: path
      path_class: write-destination
      description: "Where to write page mockups"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
    - key: content_path
      type: path
      description: "Path to content deliverable directory"
    - key: pages
      type: array
      description: "All page types to compose"
  optional:
    - key: ia_path
      type: path
      description: "Path to IA deliverable"
    - key: media_path
      type: path
      description: "Declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`); staged into the delivery folder when present"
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
  - key: page_files
    type: path
    description: "[page-type].html files"
  - key: execution_log
    type: path
    description: "Execution log written to handoff output path"
---

# Subroutine: phases/whole-skill-page-mockups

## Purpose

Run the full Page Mockups Mode path when `chosen_variant_path` and `composition_maps_path` are both present. This is a leaf-static executable subroutine. It does not declare a selected-target array and does not invoke sibling subroutines through Agent.

## Bundled Phase Order

Documentation only; execute the process below inline.

1. Load handoff and validate locked-aesthetic inputs.
2. Read IA page inventory, component library, chosen variant, and composition maps.
3. Write `_page-assignments.yaml`.
4. Build each page HTML from the locked aesthetic and component library.
5. Validate component fidelity and placeholder absence.
6. Write page notes and execution log.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_dir` (page mockup output directory)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 1: Validate Locked-Aesthetic Inputs (BLOCKING)

Before proceeding, verify ALL required inputs:

- [ ] Component library path: [path or MISSING]
- [ ] Chosen variant HTML: [path or MISSING]
- [ ] Composition maps path: [path or MISSING]
- [ ] Design system path: [path or MISSING]
- [ ] Content path: [path or MISSING]
- [ ] Pages array: [value or MISSING]
- [ ] Output path: [path or MISSING]

If ANY required input is MISSING:
1. Do not proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [list of missing]"

### Step 2: Read IA Page Inventory

Read the IA page inventory from `ia_path` when provided. Use the `pages` input as the authoritative page list when no IA inventory is available.

For each page type, determine:
- Page slug or template type
- IA section order
- Navigation context
- Content file path under `content_path`
- Composition map file path under `composition_maps_path`

### Step 3: Read Component Library

Read `_component-library.html` from `component_library_path`. Extract:
- All `comp-*` IDs
- Available section-level components
- Available block components
- Component categories
- Component wrapper classes
- Any notes that indicate source, image requirements, or content-area handling

Also read `_component-map.json` when present to get canonical component metadata, status, category, `contentArea`, `imageVariant`, `requiresImage`, and `imageTreatment` fields.

### Step 4: Extract Locked Aesthetic

Read `chosen_variant_path` and extract the locked aesthetic direction:
- Tailwind config and all token references
- Font imports and typography hierarchy
- Section spacing rhythm
- Background and surface cadence
- Border radius, shadows, depth treatment
- Animation tier and interaction style
- Navigation/header treatment
- Footer treatment

All generated page mockups share this locked aesthetic. Do not invent a new visual direction per page.

### Step 5: Load Tokens

Read `tokens.yaml` from `design_system_path` and inject ALL tokens into the Tailwind config:
- Brand colors (primary, secondary, accent -- full 50-950 scales)
- Neutral scale (full 50-950)
- Semantic colors (success, warning, error, info -- light/DEFAULT/dark)
- Surface colors (every declared background name and its paired foreground roles from surface_foreground)
- Typography colors (primary, secondary, muted, inverse)
- Border colors (default, subtle)
- Font families (heading, body, mono)
- Font loading from `_font-delivery.json` beside `_component-map.json`
- Accessibility settings (contrast, focus, touch target, reduced motion)

### Step 5.5: Stage Media Context (when `media_path` available)

When `media_path` is present, run once before writing assignments:

```bash
bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <repo root> --output-path <output_path>
```

This stages the declared pool into `<output_path>/assets/photos/` and writes `<output_path>/assets/provenance.json` covering the pool entries plus every file already under `assets/` (as `kind: 'asset'` entries); the script reruns the optimizer itself when the pool result is stale, and prep fails to stage when the result still is not current. The same call also stages declared video uses (video, poster and caption files under `assets/videos/`) and writes `video_groups[]` into `assets/provenance.json`; staged video `delivered_path`s still join `asset_paths` (video file paths may appear there — they are read-only references, builders never write them). Record `media_context` in `_page-assignments.yaml` with `media_path` naming the staged bundle root and `provenance_path` pointing at `assets/provenance.json`; every staged `delivered_path` joins the page `asset_paths`.

### Step 6: Write _page-assignments.yaml

Write `_page-assignments.yaml` into `output_path` with:

```yaml
meta:
  total_pages: 0
  component_library_path: "[component_library_path]"
  chosen_variant_path: "[chosen_variant_path]"
  tokens_path: "[design_system_path]/tokens.yaml"
  content_path: "[content_path]"
  composition_maps_path: "[composition_maps_path]"
media_context:  # present only when media_path provided and Step 5.5 staged the pool
  media_path: "[output_path]/assets/"  # staged bundle root, not the pool
  provenance_path: "[output_path]/assets/provenance.json"
asset_paths: ["assets/…"]  # staged delivery files; present only when Step 5.5 ran
pages:
  - page_type: "homepage"
    composition_path: "[composition_maps_path]/custom/homepage.json or null"
    content_file: "[content_path path for homepage content]"
    output_file: "[output_path]/homepage.html"
    section_component_map: []
```

For each page, include the chosen section order, content file, component IDs, and any missing component notes. Use the composition maps as the section-to-component source of truth.

### Step 6.5: Map Reference Sections (BLOCKING)

The handoff carries exactly one of `reference_site_path` or `reference_url` (enforced by `one_of`).

1. Resolve the reference source from `reference_site_path` or `reference_url` in the handoff.
2. Apply `kit/contracts.md` → "Reference Section Mapping" before writing any HTML.
3. Record each unmapped reference section as an `UNMAPPED_REFERENCE_SECTION: [name]` finding — never silently drop it.

### Step 7: Compose Each Page HTML

For each page entry:

1. Read only that page entry from `_page-assignments.yaml`
2. Read the IA section order
3. Read the writer content from `content_path`
4. Read component definitions from `_component-library.html`
5. Read the page's composition JSON:
   - For custom pages: `composition_maps_path/custom/[slug].json`
   - For template types: `composition_maps_path/templates/[type].json`
6. Compose the page from components in the mapped section order
7. Apply the locked aesthetic from `chosen_variant_path`
8. Inject the full Tailwind config and load fonts from `_font-delivery.json`
9. Preserve component classes and component internal structure from the library
10. Write `[page-type].html` to `output_path`

When the staged `video_groups[]` in `media_context.provenance_path`'s `provenance.json` contains a use the design assigns to a page's section, emit the `kit/video-playback.md` markup for its role — background video emits the contract's markup plus its reference controller verbatim (adapt only the toggle's markup, styling, and accessible-name text; the reference controller already syncs aria-pressed and the label span); every video reference resolves inside the delivery folder.

If a composition references a component that is missing from the component library, halt with actionable context:

`HALT: MISSING_COMPONENT -- [component_id] required by [composition_path] but not found in component library. Re-run design-create-components with content_path to generate missing components.`

### Step 8: Validate Page Outputs

Validate every generated page:
- All page files listed in `_page-assignments.yaml` exist
- Component classes from `_component-library.html` are preserved
- No lorem ipsum or placeholder content remains
- Writer content is represented without dropped paragraphs
- Locked aesthetic is consistent across pages
- Tailwind config includes all token categories
- Responsive behavior works at 375px, 768px, 1024px, and 1440px
- Reduced-motion behavior respects accessibility tokens
- When `media_path` is present, every photo `src` resolves relative to the HTML file's directory to a staged file inside the delivery folder (`assets/…`)
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

### Step 9: Write _page-mockup-notes.md

Write `_page-mockup-notes.md` with:
- Design source (`chosen_variant_path`)
- Component library source
- Composition map source
- Page list and generated page files
- Any missing or adapted components
- Locked aesthetic consistency notes
- Handoff Notes for downstream implementation

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Page count, locked aesthetic source, component library source
- **Deliverables Created**: Paths to all page HTML files and `_page-mockup-notes.md`
- **Decisions**: Component mapping, composition handling, any adaptations
- **Handoff Notes**: Instructions for downstream page build

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
