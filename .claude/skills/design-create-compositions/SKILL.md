---
name: design-create-compositions
description: |
  Produces per-page composition JSON files mapping written content to design components with rationale, image assignments, and sub-element design for each custom page and template type. Bridges the gap between component library and development by defining exactly which components appear on each page in what order.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
workspace: design
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
libraries:
  required: []
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    subroutines:
      targeted/missing-slots:
        libraries: []
# PE2: Parallel Execution Flags
parallelizable: true
parallel_max: 5
parallel_dimension: pages
parallel_reason: "Each page composition is independent; template compositions share structure but can be batched"
unit_execution:
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "design-compose-batch"
  batching:
    units_per_agent_per_round: 8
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
    - key: unit_specs_path
      type: path
      description: "Path to writer-copy unit specs consumed by the finalize validator to resolve propsSource bindings against canonical_section_props."
  variants:
    - when:
        blueprint:
          - local-business-website
          - ecommerce-website
          - national-brand-website
          - website/local-business-website
          - website/ecommerce-website
          - website/national-brand-website
      required:
        - key: wireframes_path
          type: path
          description: "Wireframe set root; the page planner names each unit's stem list through read-wireframes.ts."

produces:
  - key: composition_maps_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/"
    format: directory
    description: "Per-page composition JSON files"
routes:
  default:
    - prep/page-planner
    - build/page-composition
    - build/template-composition
    - finalize/composition-validator
  prep:
    - prep/page-planner
  finalize:
    - finalize/composition-validator
  apply-change:
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS" --page 10`

# Composition Maps

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `build/page-composition` | Build a bespoke composition JSON for a CUSTOM page by reading its written content and mapping content secti... | Invoke during Step 4 of design-create-compositions (Round 2, parallel). One agent processes a batch of CUST... | yes | pages, content_path, component_map, design_tokens, media_path | One composition JSON file per CUSTOM page at `output_path/custom/[slug].json`. |
| `build/template-composition` | Build template composition JSON for named template types (SERVICE, LOCATION, PRODUCT, etc.). Defines shared... | Invoke during Step 4 of design-create-compositions (Round 2, parallel alongside page-composition). | yes | template_types, content_path, component_map, design_tokens, output_path | One template composition JSON file per template type at `output_path/templates/[type].json`. |
| `finalize/composition-validator` | Validate all composition files for correctness, completeness, and safety. Ensures every composition referen... | Invoke during Step 5 of design-create-compositions (Round 3, sequential). Runs after all build subroutines... | yes | output_path, component_map, ia_path, content_path, unit_specs_path, design_system_path, component_library_path, composition_notes, vocabulary_manifest | Validation report written to `_composition-notes.md` at the output path: # Composition Validation Report |
| `prep/page-planner` | Classify all pages from the IA by their pageType and plan the composition strategy. Determines which pages... | Invoke during Step 3 of design-create-compositions (Round 1, sequential). | yes | ia_path, content_path, component_map, plan, batch_assignments | plan: custom_pages: |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing composition-map edits. | A bounded composition JSON or composition notes change is requested. | yes | composition_maps_path | affected_files |
| `targeted/missing-slots` | Repair a composition map that a gate flagged for missing slots; changes only the flagged parts. | A repair unit carries `repair.kind: missing_slots`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `targeted/rendered-review` | Repair a composition map that the rendered review flagged for a missing or flattened section action; changes only the flagged parts. | A repair unit carries `repair.kind: rendered_review`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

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

**Required on the website blueprints:**
- `wireframes_path`: Wireframe set root; the page planner names each unit's stem list through `read-wireframes.ts`

**Optional (null if not provided):**
- `media_path`: Path to user-provided photos directory
- `mockup_path`: Path to approved HTML mockup for extracting visual prop decisions on CUSTOM pages
- `unit_specs_path`: Path to writer-copy unit specs consumed by the finalize validator to resolve `propsSource` bindings against `canonical_section_props`

**Landing blueprint (`advertising-landing-page`):** `landing_copy_path` stands where `content_path` and `ia_path` stand on the website blueprints. The prep route consumes four census files under `landing_copy_path` — `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md` — and reads no writer manifest and no IA page list. `offer_slug` is a `blueprint_bindings` input on this blueprint and names the base page route `/<offer_slug>`. Composition batch units read `work.items`, whose `content_files` point into `<landing_copy_path>`: `landing-page.md` for the base unit, the legal files for the SECONDARY units.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised composition route.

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
  "page": "/about",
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
      "background": "base",
      "decorations": []
    },
    {
      "order": 2,
      "component": "comp-section-content",
      "variant": "base",
      "rationale": "Our Story section — long-form prose suits a clean content block",
      "content_source": "about-story",
      "background": "card",
      "decorations": ["accent-line-left"]
    },
    {
      "order": 3,
      "component": "comp-county-city-directory",
      "variant": "base",
      "rationale": "The section renders the IA-owned city inventory without writer duplication",
      "dataSource": {
        "kind": "canonical",
        "source": "navigation-spec-v1",
        "projection": "county-grouped-cities"
      },
      "background": { "component_owned": { "component": "comp-county-city-directory", "variant": "base" } },
      "decorations": []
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

When `navigation.md` exists alongside the IA deliverable (checked in Step 2), produce `_navigation-spec.json` with `$schema: "navigation-spec-v1"`:

```json
{
  "$schema": "navigation-spec-v1",
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      {
        "label": "Services", "href": "/services", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/plumbing" },
              { "label": "Electrical", "href": "/electrical" }
            ]
          }
        ]
      },
      { "label": "Contact", "href": "/contact", "type": "cta" }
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
          { "label": "Plumbing", "href": "/plumbing" }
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
- The Family Assignment Check runs first: `bun .claude/skills/_shared/scripts/family-membership.ts check` verifies every writer unit resolves to exactly one of a `custom/` composition, a template's `pages[]`, or the explicit SECONDARY list. Any error HALTs routed to its producer (composer, planner, or writer). This check is rerun on the consumed writer-manifest revision before the dev skill's extraction dispatch — a later writer revision that moved or added pages must re-pass before extraction
- Every component reference must exist in `_component-map.json`
- Every CUSTOM page in the IA must have a composition file
- Every named template type must have a template composition
- All image media_path references must use safe paths (no `../`, no external URLs)
- Composition section ordering must be sequential (no gaps)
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
|-- custom/
|   |-- home.json
|   |-- about.json
|   |-- pricing.json
|   |-- landing-page.json      # landing blueprint: the only CUSTOM page
|   `-- [page-slug].json
|-- templates/
|   |-- service.json
|   |-- location.json
|   |-- solution.json
|   `-- [template-type].json
|-- _navigation-spec.json    # Navigation hierarchy (when IA navigation.md present)
`-- _composition-notes.md
```

On the landing blueprint the tree holds `custom/landing-page.json` plus `_composition-notes.md`; `disclaimer` and `privacy-policy` are SECONDARY prose wrappers with no composition.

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
- [ ] Every composition section has exactly one content authority: `content_source`, `content_mapping`, or canonical `dataSource`
- [ ] No content gaps (composition sections without content assignment)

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
