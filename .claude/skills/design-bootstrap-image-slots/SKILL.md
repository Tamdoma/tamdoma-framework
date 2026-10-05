---
name: design-bootstrap-image-slots
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Creates deterministic SVG logo, background, and OG-card reference assets for satellite-network sites. Builds a 06-images folder, image-manifest JSON, helper prompt, and per-page image slot folders from persona, page-schema, slot-plan, design-token, and geography inputs without raster generation, image APIs, external fonts, or model-emitted SVG.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Bash
output-type: artifact
workspace: seo
output_scope: workspace
context: fork
allowed-tools: [Read, Write, Glob, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
  helper-prompt-template: kit/helper-prompt-template.md
inputs:
  required:
    - key: persona_path
      type: path
      description: "Persona handoff JSON for the site."
    - key: page_schema_path
      type: path
      description: "Page-schema JSON with keyed page slugs and kinds."
    - key: design_tokens_path
      type: path
      description: "Satellite design-system tokens YAML."
    - key: geography
      type: string
      description: "Human-readable target geography."
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Site root where 06-images will be written."
  optional:
routes:
  default:
    - targeted/regenerate-manifest-only
    - targeted/regenerate-svg-only
  manifest-only:
    - targeted/regenerate-manifest-only
  svg-only:
    - targeted/regenerate-svg-only
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS" --page 10`


# Design Bootstrap Image Slots

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/regenerate-manifest-only` | Regenerate the image manifest, helper prompt, and page folder markers. | Page schema changed but design tokens and SVG references remain valid. | no | persona_path, page_schema_path, design_tokens_path, geography, output_path | image-manifest.json, helper-prompt.md, page .gitkeep files |
| `targeted/regenerate-svg-only` | Regenerate logo, background, and OG-card template SVG files. | Design tokens changed and the slot plan stays unchanged. | no | persona_path, page_schema_path, design_tokens_path, geography, output_path | logo.svg, background.svg, og-card-template.svg |

When the resolved route carries no entries, use `handoff.objective` and resolved `handoff.inputs.*` to choose the whole-skill path or one advertised subroutine, or HALT with `NEEDS_CLARIFICATION`. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run Step 0 and every startup validation before dispatch. A resolved route with entries executes exact targets in order, including the length-1 case `subroutines: ["targeted/regenerate-svg-only"]`; never use a singular target field. A resolved route with no entries delegates local planning to this `SKILL.md`.

## Purpose

This skill owns the `06-images/` bootstrap layer for satellite-network sites. It creates deterministic SVG reference assets and operator-facing raster instructions from upstream persona, page-schema, design-token, and geography artifacts.

The runtime must not ask a model to draw SVGs. All SVG output comes from deterministic shared rendering libraries and all manifest/helper-prompt text comes from one shared image model.

### SVG-Only Path (v2)

On the satellite-network v2 route the handoff carries `inputs.svg_only: true`. That path writes only `logo.svg`, `background.svg`, and `og-card-template.svg`: no `image-manifest.json`, no `helper-prompt.md`, and no `pages/<slug>/` folders, and no `slot-plan.json` is read or required. Step 5 and the manifest/page-folder checklist items do not apply on this path.

## Input

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

Required inputs:
- `persona_path`: persona handoff JSON.
- `page_schema_path`: keyed page-schema JSON.
- `design_tokens_path`: satellite design-system tokens YAML.
- `geography`: human-readable target geography scalar.
- `output_path`: site root where `06-images/` will be written.

## Process

### Step 0: Load Handoff

1. Read handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.*` and `handoff.outputs.*`.
4. HALT with `HALT: INVALID_HANDOFF` when the handoff is missing or malformed.

### Step 1: Validate Inputs

Verify the four required input paths exist and geography is non-empty before any output is written:

- [ ] `persona_path`
- [ ] `page_schema_path`
- [ ] `design_tokens_path`
- [ ] `geography`
- [ ] `output_path`
- [ ] `output_path/06-images/slot-plan.json` when present (optional file input, written by `arch-plan-satellite-network` route `plan`)

If any required path is missing, HALT with `HALT: MISSING_INPUT`. When `slot-plan.json` is absent, this skill derives the slot plan in memory via `planImageSlots` from `arch-plan-satellite-network/scripts/slot-planner.ts` and never writes the file.

### Step 2: Check Coordination Versions

Validate the persona and page-schema JSON documents, parse and validate the satellite token YAML, then resolve the slot plan (`06-images/slot-plan.json` when present, otherwise derived in memory via `planImageSlots`), and read `.claude/shared/logo-templates/version.json` and `.claude/shared/background-patterns/version.json`.

HALT conditions:
- `PERSONA_SCHEMA_DRIFT` when persona JSON does not match its producer schema.
- `PAGE_SCHEMA_DRIFT` when page-schema JSON does not match its producer schema.
- `LIBRARY_VERSION_MISMATCH` when a previous manifest records a different shared library version.
- `SATELLITE_TOKEN_SCHEMA_DRIFT` when satellite design tokens do not match the shared token projection contract.
- `SLOT_PLAN_SCHEMA_DRIFT` when `06-images/slot-plan.json` does not match `schemas/slot-plan.schema.json` (file present only).
- `SLOT_PLAN_DRIFT` when the file slot plan's `site_id` or `persona_id` does not match the loaded inputs (file present only).

### Step 3: Build Image Model

Build one in-memory model from persona, keyed page schema, the slot plan, satellite design tokens, geography, background weights, prompt components, and axis vocabulary. The manifest and helper prompt must consume this same model.

### Step 4: Emit SVG References

Generate:
- `06-images/logo.svg`
- `06-images/background.svg`
- `06-images/og-card-template.svg`

The SVG emitters must use shared rendering libraries under `.claude/shared/` and must not include script, remote hrefs, remote fonts, or embedded raster data.

### Step 5: Emit Manifest And Helper Prompt

Generate:
- `06-images/image-manifest.json`
- `06-images/helper-prompt.md`
- `06-images/pages/<slug>/.gitkeep`

Every slot in the manifest must have a matching helper-prompt instruction and every helper-prompt drop path must exist in the manifest.

### Step 6: Verify

Run the skill-local harness and framework verification named in `kit/quickref.md`. HALT rather than writing success-shaped output if any check fails.

## Output

Writes into `handoff.inputs.output_path`:

```text
06-images/
|-- logo.svg
|-- background.svg
|-- og-card-template.svg
|-- image-manifest.json
|-- helper-prompt.md
\-- pages/
    \-- <slug>/
        \-- .gitkeep
```

Under `inputs.svg_only` the output is the three SVG files only.

## Validation Checklist

Before completing:

- [ ] Handoff was loaded and validated before dispatch.
- [ ] Required input paths exist.
- [ ] Shared library versions are recorded in the manifest.
- [ ] SVG outputs are byte-deterministic for identical inputs.
- [ ] SVG portability assertions pass.
- [ ] Manifest validates against `schemas/image-manifest.schema.json`.
- [ ] Manifest and helper prompt slot/path parity passes.
- [ ] Page folders exist for every keyed page-schema slug.
- [ ] Execution log records generated files and verification output.

## Quality Criteria

Good outputs:
- Deterministic SVG files are plain, portable, and visually serviceable.
- Manifest and helper prompt are generated from the same model.
- Slot rules and prompt subjects match the page-schema producer enum exactly.
- Shared library versions are explicit and checked.

Bad outputs:
- A model-generated SVG is copied into the output.
- Helper prompt instructions drift from manifest paths.
- EXIF instructions name unverified platform shortcuts.
- Token, persona, or page-schema drift is ignored.
