---
name: design-create-mockup
description: |
  Creates multiple homepage mockup variants in different visual styles so the client can choose a direction. Produces interactive, responsive HTML prototypes for browser preview, built with Tailwind and inline motion (CSS and JS), exploring diverse aesthetic directions such as brutalist, luxury, minimal, and editorial.
version: "3.1.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash, WebSearch
output-type: artifact
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
workspace: design

inputs:
  required:
    - key: pages
      type: array
      description: "Array of page types to create variants for (initially: ['homepage'])"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: output_path
      type: path
      description: "Where to write variant mockups"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
    - key: client_direction
      type: string
      description: "Operator direction for this job; hard requirements plus softer guidance. 'explore freely' is valid."
  optional:
    - key: ia_path
      type: path
      description: "Path to IA deliverable (for navigation structure)"
    - key: brand_assets_path
      type: path
      description: "Path to logo/images"
    - key: asset_map
      type: object
      description: "Per-section asset metadata: dimensions, aspect ratios, prominence, design notes. When present, enforces content-first layout decisions."
    - key: media_path
      type: path
      description: "Declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`). Prep stages the pool into the delivery folder; when present, variants use real photos and photo treatment decisions are documented in _photo-treatments.yaml."
    - key: reskin
      type: boolean
      description: "True only when the job re-skins the reference; reference binds only then."
    - key: component_library_path
      type: path
      description: "Path to component library directory (page-mockups mode)"
    - key: chosen_variant_path
      type: path
      description: "Path to client-chosen variant HTML (page-mockups mode -- locked aesthetic source)"
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (page-mockups mode -- required for section mapping)"
    - key: annotations_path
      type: path
      description: "Path to the pulled Lens annotation snapshot JSON (mockup-refine mode). On round N re-entry, chosen_variant_path names the prior final.html."
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
    - key: landing
      type: boolean
      description: "True for landing jobs; planner writes meta.landing and the landing data block."
    - key: assignments_path
      type: path
      description: "Path to _variant-assignments.yaml declaring the planned active set; defaults to the walk's unit-specs location."
    - key: state_path
      type: path
      description: "Workspace runtime state.md carrying the mockup selection record; defaults to the active workspace state."
  one_of:
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "Accept at most one reference site source: reference_site_path OR reference_url (or none)"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: []
    subroutines:
      build/page-builder:
        libraries: []
      build/variant-builder:
        libraries: []
      finalize/page-assembler:
        libraries: []
      finalize/variant-assembler:
        libraries: []
      phases/whole-skill-mockup-refine:
        libraries: []
      phases/whole-skill-page-mockups:
        libraries: []
      prep/page-planner:
        libraries: []
      prep/variant-planner:
        libraries: []
      targeted/apply-change:
        libraries: []
      validation/visual-validation:
        libraries: []
parallelizable: true
parallel_dimension: variants
parallel_max: 5
unit_execution:
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "design-variant-batch"
  batching:
    units_per_agent_per_round: 1
  allowed_prep:
    - "prep/variant-planner"
    - "prep/page-planner"
shared_inputs:
  - design_system_path
  - ia_path
  - brand_assets_path
  - reference_site_path
  - reference_url
unique_inputs:
  - brief_path
  - section_ids
parallel_notes: |
  The planner writes N briefs (the operator's ask, default 3); each brief drives one independent variant HTML file.
  One worker per variant; all N variants build concurrently after tokens are loaded.
routes:
  default:
    - phases/whole-skill-page-mockups
  mockup-refine:
    - phases/whole-skill-mockup-refine
  variant-planner:
    - prep/variant-planner
  variant-finalize:
    - finalize/variant-assembler
  targeted:
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS" --page 10`

# Create Mockup Variants

## Purpose

Create distinctive homepage variant mockups and definitive page mockups from the approved component library. The skill keeps Direct Mode usable by planning from the advertised catalog when the resolved route carries no entries.

## Startup Contract

Before dispatching or local-planning, read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*`, `handoff.outputs.*`, and all required input paths, then run startup checks before any output is written. Write execution logs exactly to `handoff.outputs.log_path`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `build/page-builder` | Builds one definitive page mockup from a locked aesthetic and component library. | Page Mockups Mode needs one page HTML file. | yes | page_type, assignments_path, master_handoff_path | `[page-type].html`, execution log |
| `build/variant-builder` | Builds one complete homepage variant HTML mockup from its injected unit brief. | Homepage Variant Exploration needs one variant. | yes | unit_id, spec_path, tokens_path, content_files, ia_path | `variant-NN-[slug].html`, execution log |
| `finalize/page-assembler` | Validates page mockup outputs, writes notes, and records final execution. | Page Mockups Mode build agents have completed. | yes | assignments_path, output_path, master_handoff_path | `_page-mockup-notes.md`, execution log |
| `finalize/variant-assembler` | Validates variant outputs, writes notes, and records final execution. | Homepage Variant Exploration build agents have completed. | yes | assignments_path, output_path, master_handoff_path | `_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml` |
| `phases/whole-skill-mockup-refine` | Executes the full annotation-driven refine path when Direct Mode selects the refine flow. | Mockup refine when `chosen_variant_path` and `annotations_path` are both present and `composition_maps_path` is absent. | yes | chosen_variant_path, annotations_path, content_path, output_path, design_system_path | `final.html`, `_applied-annotations.json`, execution log |
| `phases/whole-skill-page-mockups` | Executes the full page mockup composition path when Direct Mode selects the page flow. | Page mockups composition when `chosen_variant_path` and `composition_maps_path` are both present. | yes | chosen_variant_path, composition_maps_path, component_library_path, content_path, output_path, design_system_path, pages | page HTML files, notes, execution log |
| `prep/page-planner` | Reads IA, component library, chosen variant, and composition maps, then writes page assignments. | Page Mockups Mode needs prep before page builds. | yes | master_handoff_path, composition_maps_path | `_page-assignments.yaml`, execution log |
| `prep/variant-planner` | Loads handoff, tokens, and client direction, then writes N variant briefs and assignments. | Homepage Variant Exploration needs prep before variant builds. | yes | master_handoff_path, variant_count, supplied_briefs | `_variant-assignments.yaml`, `_batch-assignments.yaml`, execution log |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing mockup artifact edits. | A bounded mockup HTML or notes change is requested without rerunning planners or assemblers. | yes | mockup_path | affected_files |
| `validation/visual-validation` | Runs browser-based validation of mockup outputs. | Visual QA is requested for generated mockups. | yes | mockup_path | validation notes |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Choose `phases/whole-skill-page-mockups` when both `chosen_variant_path` and `composition_maps_path` are present. Choose `phases/whole-skill-mockup-refine` when `chosen_variant_path` and `annotations_path` are both present and `composition_maps_path` is absent. Choose `prep/variant-planner` when both are absent. Halt with `NEEDS_CLARIFICATION` only when the objective and inputs do not identify a safe advertised route.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Universal Rules

| rule | invariant | executable owner |
|---|---|---|
| Bold aesthetic direction | Commit to a clear conceptual direction and execute it with precision. | `libraries/aesthetic-doctrine.md`, `build/variant-builder` |
| Brief ownership | Read `client_direction`, research the industry frame, and write N briefs that each own one variant's direction and section order. | `prep/variant-planner` |
| All-token injection | Inject all tokens from `tokens.yaml`, not only colors. | `build/variant-builder`, `build/page-builder` |
| Content completeness | Use real content verbatim and pass paragraph census before completion. | `test-verify/verify/mockup-content-coverage` |
| Delivery folder containment | Every `<img src>` resolves inside the delivery folder (`assets/…` relative to the HTML file); workers never write binaries. | `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` |
| Video playback markup | `kit/video-playback.md` is the video markup authority: every `<video>` carries `data-video-role` + `data-use-id`, and every `src`/`data-src`/`poster`/`<track src>` names a `video_groups[]` `delivered_path` inside the delivery folder. | `build/variant-builder`, `build/page-builder`, `phases/whole-skill-page-mockups`, `finalize/variant-assembler`, `finalize/page-assembler` |
| Page mode lock | Page Mockups Mode preserves the chosen variant aesthetic and component classes. | `prep/page-planner`, `build/page-builder`, `finalize/page-assembler` |
| Output contracts | Preserve variant HTML, notes, and photo treatment deliverables. | `finalize/variant-assembler`, `finalize/page-assembler` |
| Refine shared-string parity | Refine writes one shared replacement string into the HTML and records it in the round block. The writer applies that string to the paired writer deliverable after refine returns. Refine never writes the writer deliverable. | `phases/whole-skill-mockup-refine` |
| Reference site binds only on reskin | The reference site's section inventory and order bind the mockup only when `reskin: true`; otherwise the reference is inspiration or absent. | `build/variant-builder`, `build/page-builder`, `phases/whole-skill-page-mockups` |

## Prohibited Operations

| prohibition | rationale | enforcement owner |
|---|---|---|
| Placeholder or stock imagery when project media exists | Mockups must use real project photos when supplied. | `build/variant-builder`, `build/page-builder` |
| Dropping source paragraphs to fit a layout | Silent content loss breaks downstream design and build. | `test-verify/verify/mockup-content-coverage` |
| Generic AI aesthetics | The skill exists to produce specific, memorable design directions. | `libraries/aesthetic-doctrine.md`, `build/variant-builder` |
| Inventing component classes in page mode | Component library is authoritative after variant selection. | `build/page-builder` |
| Sibling dispatch from leaf subroutines | Subroutines are execution procedures, not miniature orchestrators. | all subroutines |
| Layout redesign under refine | Refine preserves the base variant's section inventory and order; structural change requests route to the operator. | `phases/whole-skill-mockup-refine` |

## Final Verification

Before completing, run the relevant validation subroutine(s), verify every output path in the owning subroutine, confirm no placeholder content was emitted, and record `DONE` plus `Log: [handoff.outputs.log_path]`. The phase-boundary content-coverage verifier `test-verify/verify/mockup-content-coverage` is the authoritative enforcement surface for the Content completeness Universal Rule. Build-time paragraph census steps are advisory. When `targeted/apply-change` runs outside a blueprint phase with no subsequent `test-verify` phase wired, the operator runs `test-verify/verify/mockup-content-coverage` against the touched mockup, refreshes `selected_artifact_hash` through `select-mockup.ts select` when the touched artifact is the recorded selection, and reruns the rendered-variant review unless the refine-round exemption applies before accepting the change. The framework migration also requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.

## Operator Overrides

Use `<!-- mockup-skip: <reason> -->` immediately above a writer paragraph only when the paragraph is intentionally absent from the mockup. Empty reasons, whitespace-only reasons, and markers with no following paragraph fail the verifier. The verifier logs the reason verbatim.

## Sources

- `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`
- `/.claude/workflow/skill-shape-contract.md#omitted-target-local-planning`
- `/.claude/workflow/skill-shape-contract.md#skill-md-allowed-content`
- `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`
- `libraries/aesthetic-doctrine.md`
