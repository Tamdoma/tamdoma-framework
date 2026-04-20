---
name: design-create-compositions
description: |
  Produces per-page composition JSON files mapping written content to design components with rationale, image assignments, and sub-element design for each custom page and template type. Bridges the gap between component library and development by defining exactly which components appear on each page in what order.
version: "1.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: design
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
libraries:
  required: []
# PE2: Parallel Execution Flags
parallelizable: true
parallel_max: 5
parallel_dimension: pages
parallel_reason: "Each page composition is independent; template compositions share structure but can be batched"
unit_execution:
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/page-planner"
# Input Manifest
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write composition deliverables"
    - key: component_library_path
      type: path
      description: "Path to component library directory (_component-library.html + _component-map.json)"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: ia_path
      type: path
      description: "Path to IA deliverable (page list, pageType classifications)"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
  optional:
    - key: media_path
      type: path
      description: "Path to user-provided photos directory"
    - key: mockup_path
      type: path
      description: "Path to approved HTML mockup for extracting visual prop decisions (CUSTOM pages only)"
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., build/page-composition)"

produces:
  - key: composition_maps_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/"
    format: directory
    description: "Per-page composition JSON files"
---

# Composition Maps

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `prep/page-planner` | Classify pages, plan composition strategy per pageType, output `_batch-assignments.yaml` |
| `batch/composition-batch` | Process a batch of pages for composition building (bounded parallelization) |
| `build/page-composition` | Build composition JSON for a single CUSTOM page (called inline by batch) |
| `build/template-composition` | Build template composition JSON for named template types |
| `finalize/composition-validator` | Validate all compositions reference valid components and paths |

**Execution pattern:** Prep → Batch (parallel) → Finalize
- **Round 1 (sequential):** `prep/page-planner` — classifies pages and writes `_batch-assignments.yaml`
- **Round 2 (parallel):** `batch/composition-batch` — `parallel_max` agents, each processing a batch of pages inline
- **Round 3 (sequential):** `finalize/composition-validator`

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and Step 0.5 in ## Process. Skipping causes silent data loss.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

## Purpose

Creates the authoritative specification for how each page in the website is composed from the component library. For CUSTOM pages (homepage, about, pricing, etc.), each page gets a bespoke composition JSON defining section order, component assignments, image slots, and rationale. For template types (SERVICE, LOCATION, PRODUCT, etc.), a shared template composition defines chrome zones and content area structure.

## Input Specification

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**Required:**
- `component_library_path`: Path to component library (`_component-library.html` + `_component-map.json`)
- `content_path`: Path to content deliverables (manifest.yaml + page files)
- `ia_path`: Path to IA deliverable (page list with pageType classifications)
- `design_system_path`: Path to design system tokens
- `output_path`: Where to write composition deliverables

**Optional (null if not provided):**
- `media_path`: Path to user-provided photos directory
- `mockup_path`: Path to approved HTML mockup for extracting visual prop decisions on CUSTOM pages

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` and `handoff.outputs.*`
5. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `media/photos`, `brand`

### Step 1: Input Validation (BLOCKING)

Verify ALL required inputs:
- [ ] Component library: `_component-library.html` and `_component-map.json` exist
- [ ] Content deliverables: `manifest.yaml` exists at `content_path`
- [ ] IA deliverable exists at `ia_path`
- [ ] Design system tokens exist at `design_system_path`

If ANY required input is MISSING: `HALT: MISSING_INPUT: [list]`

### Step 2: Load Context

1. Read `_component-map.json` to get available components with their properties
2. Read IA deliverable to get page list with pageType classifications
3. Read content manifest to get page file paths
4. Read design system tokens for background/color decisions
5. **Extract navigation hierarchy from IA** — check for `navigation.md` companion file alongside `ia_path`. If present, parse the navigation specification:
   - Desktop items: top-level links, dropdown groups, mega-menu categories, non-clickable headers, CTA buttons
   - Mobile treatment: accordion groupings, drawer structure
   - Footer columns: organized link groups

### Step 3: Page Planning (prep/page-planner)

Classify all pages by their pageType and plan composition strategy:
- **CUSTOM pages** → each gets a bespoke composition JSON
- **Named template types** (SERVICE, LOCATION, PRODUCT, etc.) → share a template composition
- **SECONDARY pages** → simple prose wrapper (no composition needed, just a note)

Output: page plan with assignments.

### Step 4: Build Compositions (parallel)

**For CUSTOM pages** (build/page-composition):
For each CUSTOM page, read the written content and produce a composition JSON:

```json
{
  "$schema": "composition-v1",
  "page": "/about/",
  "pageType": "CUSTOM",
  "title": "About Us",
  "sections": [
    {
      "order": 1,
      "component": "comp-hero-about",
      "variant": "image",
      "rationale": "About page hero with team photo creates immediate personal connection",
      "content_source": "hero",
      "image": {
        "slot": "hero",
        "suggestion": "team group photo",
        "media_path": "/.spec/shared/business/media/photos/team/group.jpg"
      },
      "background": "bg-white",
      "decorations": []
    },
    {
      "order": 2,
      "component": "comp-section-content",
      "variant": "base",
      "rationale": "Our Story section — long-form prose suits a clean content block",
      "content_source": "about-story",
      "background": "bg-brand-50",
      "decorations": ["accent-line-left"]
    }
  ]
}
```

**For template types** (build/template-composition):
For each named template type, produce a template composition JSON:

```json
{
  "$schema": "template-composition-v1",
  "templateType": "SERVICE",
  "chrome": {
    "header": "comp-header-main",
    "footer": "comp-footer-main",
    "sidebar": null
  },
  "contentArea": {
    "sections": [
      {
        "order": 1,
        "component": "comp-hero",
        "variant": "image",
        "rationale": "Service hero with contextual image",
        "content_mapping": "hero",
        "image": {
          "slot": "hero",
          "suggestion": "service-specific photo"
        }
      },
      {
        "order": 2,
        "component": "comp-section-content",
        "variant": "base",
        "content_mapping": "service-intro"
      }
    ]
  }
}
```

### Step 4.5: Write Navigation Specification (conditional)

When `navigation.md` exists alongside the IA deliverable (checked in Step 2.5), produce `_navigation-spec.json` with `$schema: "navigation-spec-v1"`:

```json
{
  "$schema": "navigation-spec-v1",
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      {
        "label": "Services", "href": "/services/", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/services/plumbing/" },
              { "label": "Electrical", "href": "/services/electrical/" }
            ]
          }
        ]
      },
      { "label": "Contact", "href": "/contact/", "type": "cta" }
    ]
  },
  "mobile": {
    "strategy": "accordion",
    "items": "inherit"
  },
  "footer": {
    "columns": [
      {
        "heading": "Services",
        "links": [
          { "label": "Plumbing", "href": "/services/plumbing/" }
        ]
      }
    ]
  }
}
```

**Mandatory when source exists:** When `navigation.md` exists alongside the IA deliverable, production of `_navigation-spec.json` is **required**. If `navigation.md` is present but `_navigation-spec.json` cannot be produced -> `HALT: MISSING_NAV_SPEC — navigation.md exists but _navigation-spec.json was not generated`. When `navigation.md` is absent, skip nav-spec production; downstream blueprint flows must decide behavior explicitly (default fail-closed, legacy flat fallback only with explicit override).

Write `_navigation-spec.json` to `output_path` alongside composition files.

### Step 5: Validate Compositions (finalize/composition-validator)

Run validation across all composition files:
- Every component reference must exist in `_component-map.json`
- Every CUSTOM page in the IA must have a composition file
- Every named template type must have a template composition
- All image media_path references must use safe paths (no `../`, no external URLs)
- Section ordering must be sequential (no gaps)
- SECONDARY pages are excluded (they use prose wrapper)

### Final Step: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, Decisions, Handoff Notes.

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

## Output

```
/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
├── custom/
│   ├── home.json
│   ├── about.json
│   ├── pricing.json
│   └── [page-slug].json
├── templates/
│   ├── service.json
│   ├── location.json
│   ├── solution.json
│   └── [template-type].json
├── _navigation-spec.json    # Navigation hierarchy (when IA navigation.md present)
└── _composition-notes.md
```

## Validation Checklist

### Composition Coverage
- [ ] Every CUSTOM page in IA has a composition JSON in `custom/`
- [ ] Every named template type has a composition JSON in `templates/`
- [ ] SECONDARY pages are documented as prose-wrapper (no composition needed)

### Component References
- [ ] Every `component` field references a valid `comp-*` ID from `_component-map.json`
- [ ] Every `variant` field is either `base` or `image` (matching component capabilities)
- [ ] Image variant used only for image-eligible components

### Path Safety
- [ ] No `../` in any `media_path` values
- [ ] No external URLs in `media_path` values
- [ ] No `data:` or `javascript:` URLs
- [ ] All paths are repo-relative (start with `/.spec/` or `/public/`)

### Content Mapping
- [ ] Every section has a `content_source` or `content_mapping` referencing the written content
- [ ] No content gaps (sections without content assignment)

## Quality Criteria

**Strong composition:**
- Section order follows buyer journey (awareness → consideration → decision)
- Component choices match content shape (FAQ content → FAQ component, not generic prose)
- Image assignments are semantically appropriate (team photo on about, not on pricing)
- Rationale explains WHY this component was chosen, not just WHAT it is

**Weak composition:**
- Generic "content block" for everything
- No rationale for component choices
- Image assignments are random or missing
- Section order doesn't follow any logical structure
