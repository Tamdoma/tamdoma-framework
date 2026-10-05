---
name: design-create-components
description: |
  Extracts a reusable design component library from the chosen mockup variant. Defines comp-* components as isolated blocks, builds the component-map JSON with Astro mapping, categorizes components with the Atomic Design taxonomy, and produces the developer handoff component system for the build.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
workspace: design
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/component-taxonomy.md
      purpose: Atomic Design taxonomy and category assignment rules
    - path: libraries/tailwind-rule.md
      purpose: Tailwind-only component library rule
    - path: libraries/naming-convention.md
      purpose: Design component naming and handoff convention
    - path: libraries/aesthetic-doctrine.md
      purpose: Variant-preserving frontend aesthetic doctrine
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/component-taxonomy.md
        - libraries/tailwind-rule.md
        - libraries/naming-convention.md
        - libraries/aesthetic-doctrine.md
    subroutines:
      analysis/gap-analysis:
        libraries:
          - libraries/component-taxonomy.md
          - libraries/naming-convention.md
      analysis/section-extraction:
        libraries: []
      analysis/shape-merge:
        libraries:
          - libraries/naming-convention.md
      build/component-construction:
        libraries:
          - libraries/component-taxonomy.md
          - libraries/tailwind-rule.md
          - libraries/naming-convention.md
          - libraries/aesthetic-doctrine.md
      phases/whole-skill-default:
        libraries:
          - libraries/component-taxonomy.md
          - libraries/tailwind-rule.md
          - libraries/naming-convention.md
          - libraries/aesthetic-doctrine.md
      prep/compute-batch-assignments:
        libraries: []
      prep/content-shape-extraction:
        libraries: []
      targeted/apply-change:
        libraries:
          - libraries/component-taxonomy.md
          - libraries/tailwind-rule.md
          - libraries/naming-convention.md
          - libraries/aesthetic-doctrine.md
      validation/markdown-field-coverage:
        libraries: []
      validation/visual-validation:
        libraries:
          - libraries/tailwind-rule.md
          - libraries/aesthetic-doctrine.md
parallelizable: true
parallel_max: 5
parallel_reason: "Content shape extraction (prep round) is parallelizable; build and finalize are sequential"
unit_execution:
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "design-shape-extraction-batch"
  batching:
    units_per_agent_per_round: 8
  allowed_prep:
    - "prep/compute-batch-assignments"
parallel_dimension: pages
output_structure: per-page
shared_inputs:
  - design_system_path
  - content_path
  - chosen_variant_path
unique_inputs:
  - batch_assignments_path
  - batch_id
parallel_notes: |
  Only the prep round (content-shape-extraction) is parallelizable.
  Build and finalize rounds are sequential and must not be batch-spawned.
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write component library deliverables"
    - key: chosen_variant_path
      type: path
      description: "Path to the selected variant HTML file"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: pages
      type: array
      description: "All page types to build components for"
  optional:
    - key: business_scope
      type: string
      description: "Project business scope. PLB and SAB trigger the Local-Business Coverage Contract when paired with supported industry and pageType inputs."
    - key: industry
      type: string
      description: "Project industry. plumbing, hvac, electrical, and roofing trigger the Local-Business Coverage Contract when paired with supported scope and pageType inputs."
    - key: brand_assets_path
      type: path
      description: "Path to logo/images"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory (hero images, team portraits, location shots)."
    - key: ia_path
      type: path
      description: "Path to IA deliverable. When present, navigation hierarchy must be represented."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory."
  variants:
routes:
  default:
    - phases/whole-skill-default
  prep:
    - prep/compute-batch-assignments
  targeted:
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS" --page 10`

# Create Component Library

## Purpose

Extract reusable design components from a chosen mockup variant and produce `_component-library.html`, `_component-map.json`, `_component-notes.md`, `_variant-code/` (carried variant styles and scripts with `manifest.json`), and `_motion-record.json`. The skill keeps Direct Mode usable by planning from the advertised catalog when the resolved route carries no entries.

## Startup Contract

Before dispatching or local-planning, read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*`, `handoff.outputs.*`, and required input paths, then run startup checks before any output is written. Write execution logs exactly to `handoff.outputs.log_path`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `analysis/gap-analysis` | Cross-references section inventory, content shapes, and navigation needs into a prioritized build table. | Component build needs coverage decisions. | yes | section_inventory, content_only_sections, pages | gap table |
| `analysis/section-extraction` | Parses the chosen variant HTML into reusable section inventory. | Variant sections need extraction. | yes | chosen_variant_path | section inventory |
| `analysis/shape-merge` | Deduplicates content shapes across pages and merges them with variant sections. | Content-derived components need consolidation. | yes | content_path, pages | merged shape inventory |
| `build/component-construction` | Builds `_component-library.html`, `_component-map.json`, carried `_variant-code/`, `_motion-record.json`, and component notes from the gap table. | Gap analysis is complete and deliverables should be written. | yes | gap_table, chosen_variant_path, design_system_path | component library, map, notes, `_variant-code/`, `_motion-record.json` |
| `phases/whole-skill-default` | Executes the full component extraction sequence for omitted-target Direct Mode. | Full design component library extraction or omitted-target whole-skill default path. | yes | output_path, chosen_variant_path, design_system_path, content_path | component library, map, notes, execution log |
| `prep/compute-batch-assignments` | Partitions pages into content-shape extraction batches. | Preparation is needed before batch extraction. | yes | output_path, pages, content_path | `_batch-assignments.yaml`, manifest |
| `prep/content-shape-extraction` | Extracts semantic content shapes from writer pages. | Page content needs component shape analysis. | yes | content_path, pages | content shape inventory |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing component-library artifact edits. | A bounded component library, component map, or component notes change is requested. | yes | component_library_path | affected_files |
| `validation/markdown-field-coverage` | Validates that writer-prose-rendering components declare `markdownFields` and structural containers omit empty declarations. | Component map markdown typing needs validation before dev-build-astro consumes it. | yes | component_map_path, component_library_path | validation notes |
| `validation/visual-validation` | Validates `_component-library.html` in a browser and checks Tailwind gates. | Component library visual QA is required. | yes | component_library_path | validation notes |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Choose `phases/whole-skill-default` for full component library extraction, or choose a narrower advertised subroutine when the objective clearly names one. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Universal Rules

| rule | invariant | executable owner |
|---|---|---|
| Component library authority | `_component-library.html` is the authoritative reference for component internal structure. | `build/component-construction` |
| Component map authority | `_component-map.json` maps every `comp-*` ID to source, status, category, and optional image/content metadata. | `build/component-construction`, `kit/contracts.md` |
| Markdown field coverage | Writer-authored prose props are declared in component-map `markdownFields` and consumed by dev-build-astro as markdown-typed fields. | `build/component-construction`, `validation/markdown-field-coverage`, `kit/contracts.md` |
| Component notes handoff | `_component-notes.md` records decisions, taxonomy, and developer handoff notes. | `build/component-construction` |
| Styling source | Styling comes from Tailwind utility classes or the variant's carried CSS (`_variant-code/`); scoped CSS is prohibited. | `libraries/tailwind-rule.md`, `build/component-construction`, `validation/visual-validation` |
| Taxonomy | Every component belongs to exactly one of the 10 standard categories. | `libraries/component-taxonomy.md`, `analysis/gap-analysis` |
| Naming convention | Design IDs, Astro filenames, and `data-section` values derive from the same root. | `libraries/naming-convention.md`, `build/component-construction` |
| Content shape coverage | Every semantic content shape becomes a component or causes a blocking halt, including pageType-derived e-commerce shapes and local-business canonical sections per `kit/contracts.md` coverage contracts. | `analysis/gap-analysis`, `build/component-construction` |
| Navigation coverage | IA dropdown and mega-menu requirements produce standalone navigation components for the render-time typed nav contract. | `analysis/gap-analysis`, `build/component-construction`, `/.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` |
| Image independence | Base and image variants are structurally different; image removal must break the image variant layout. | `build/component-construction`, `validation/visual-validation` |

## Prohibited Operations

| prohibition | rationale | enforcement owner |
|---|---|---|
| Placeholder or lorem ipsum content | The component library must preserve real writer content. | `build/component-construction` |
| Scoped CSS for Tailwind-expressible styles (applies only when the variant uses Tailwind; carried variant CSS is allowed) | Creates a second visual source of truth. | `libraries/tailwind-rule.md`, `validation/visual-validation` |
| Dropping content shapes | Silent omissions break page assembly. | `analysis/gap-analysis` |
| Embedding dropdown or mega-menu requirements only inside a flat header | Downstream dev needs standalone navigation components. | `analysis/gap-analysis` |
| Sibling dispatch from leaf subroutines | Subroutines are execution procedures, not miniature orchestrators. | all subroutines |

## Final Verification

Before completing, run visual validation for `_component-library.html`, confirm `_component-map.json` covers every `comp-*` ID, confirm `_component-notes.md` exists, confirm `_variant-code/manifest.json` matches `variant-code-v1` and `_motion-record.json` matches `motion-record-v1`, and record `DONE` plus `Log: [handoff.outputs.log_path]`. The framework migration also requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.

## Sources

- `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`
- `/.claude/workflow/skill-shape-contract.md#omitted-target-local-planning`
- `/.claude/workflow/skill-shape-contract.md#skill-md-allowed-content`
- `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`
- `libraries/component-taxonomy.md`
- `libraries/tailwind-rule.md`
- `libraries/naming-convention.md`
- `libraries/aesthetic-doctrine.md`
