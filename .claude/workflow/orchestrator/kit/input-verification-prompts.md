# Input Verification Reference

## Scope

**Read this when:** Performing invoke-contract Step 3 (Pre-Handoff Input Verification) before writing a handoff JSON.
**Skip this when:** Inputs are trivially verifiable (single known path, already confirmed).

## Overview

This reference defines what to verify per input type. All patterns use the orchestrator's own tools (Glob + targeted Read) — no sub-agents needed.

**Source of truth for expected paths:** `/.claude/workflow/skill-dependencies.yaml` (`output_path_pattern` field).

**Maintenance note:** The path patterns in this file are derived from `skill-dependencies.yaml`. When skills are added, renamed, or their output paths change, run `bun run generate:deps` first, then update the corresponding patterns here. After regeneration, verify consistency: each `output_path_pattern` in the registry should match the Glob pattern in this file for the same input key.

## Verification Modes

| Mode | When | Tool Calls | What It Checks |
|------|------|------------|----------------|
| **Quick** | Single-file `type: path` inputs | 1 Glob | File exists |
| **Deep** | Multi-file inputs, structural inputs, `type: object` referencing deliverables | 1 Glob + 1 Read | File exists + expected structure present |

**Default to quick mode.** Use deep mode only when the skill depends on specific structural properties of the input (e.g., navigation hierarchy, manifest page list).

## Per-Input Verification Patterns

### `ia_path` (Information Architecture)

**Mode:** Deep (when downstream skill needs navigation or page structure)

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md
   → Confirm single file exists

2. Read (lines 80-120, or search for "Navigation Structure"):
   → Confirm: Navigation Structure section exists
   → Note: primary nav item count, has dropdowns (yes/no), has footer nav (yes/no)
   → This metadata helps the orchestrator decide if `navigation` input is needed separately
```

**Producer:** `arch-create-ia`

### `composition_maps_path` (Composition Maps Directory)

**Mode:** Deep

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
   → Confirm directory exists

2. Glob: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/**/*.json
   → List composition JSON files present
   → Confirm coverage matches expected pages from IA (custom/ and templates/ subdirectories)

3. Check: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/_navigation-spec.json
   → If present: confirm $schema is "navigation-spec-v1"
   → If absent AND navigation.md exists alongside ia_path: HALT: NAV_SPEC_MISSING (nav-spec expected but missing)
```

**Producer:** `design-create-compositions`
**Prerequisite:** `component_library_path`

### `design_system_path` (Design Tokens)

**Mode:** Quick

```text
1. Glob: /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml
   -> Confirm project-local tokens file exists

2. If not found, resolve shared deliverable `design/brand-tokens`
   -> Confirm shared tokens directory exists
   -> Confirm shared `tokens.yaml` exists inside it
```

**Producer:** `design-create-design-system`

### `content_path` / `writer_content_path` (Page Content)

**Mode:** Deep
**Enforcement:** `content_path` is `type: path` in skill manifests — hooks check its path security, not its existence.

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/manifest.yaml
   → Confirm manifest exists

2. Read manifest (first 30 lines):
   → List pages with status (complete/draft/pending)
   → Confirm the specific page(s) needed for this handoff are listed and complete

3. For each page needed:
   Glob: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[type]-pages/[page].md
   → Confirm page file exists
```

**Producer:** `write-content`
**Prerequisite:** `ia_path`

### Navigation (from `composition_maps_path`)

**Mode:** Deep (verify as part of `composition_maps_path` verification)

Navigation structure is produced as `_navigation-spec.json` inside `composition_maps_path` by `design-create-compositions`. The spec captures dropdown groupings, mega-menu categories, mobile strategy, and all labels verbatim from the IA.

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/_navigation-spec.json
   → Confirm _navigation-spec.json exists

2. If _navigation-spec.json exists:
   Read first 20 lines → Confirm $schema is "navigation-spec-v1"
   → Cross-reference: navigation.md should exist alongside ia_path

3. If _navigation-spec.json absent AND navigation.md exists alongside ia_path:
   → HALT: NAV_SPEC_MISSING (navigation.md exists but _navigation-spec.json was not produced)
```

**No inline navigation in handoffs.** Skills read navigation from `_navigation-spec.json` at runtime. The orchestrator's job is to verify the spec exists and is consistent with the IA — not to extract and transcribe it.

**Producer:** `design-create-compositions`

### `chosen_variant_path` (Chosen Mockup Variant)

**Mode:** Quick

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/variant-*-*.html
   → List available variants
   → Confirm the chosen variant file exists
   → Persist the confirmed choice at /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html before downstream handoffs
```

**Producer:** `design-create-mockup`

### `component_library_path` (Component Library)

**Mode:** Deep

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/
   → Confirm directory exists

2. Glob: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-library.html
   → Confirm component library HTML exists

3. Glob: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_component-map.json
   → Confirm component map exists
```

**Producer:** `design-create-components`
**Prerequisite:** `chosen_variant_path`

### `business_info_path` (Business Information)

**Mode:** Quick

```
1. Glob: /.spec/shared/business/business/info.md
   → Confirm file exists
```

**Producer:** User-provided (no producer skill)

### `brand_assets_path` (Brand Assets)

**Mode:** Quick

```
1. Glob: /.spec/shared/business/brand/
   → Confirm directory exists
   → Optionally Glob for specific asset types (*.png, *.svg, *.jpg)
```

**Producer:** User-provided

### `media_manifest_path` (Media Manifest)

**Mode:** Quick

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json
   → Confirm manifest exists
```

**Producer:** `dev-build-astro`

### `analytics_config_path` (Analytics Configuration)

**Mode:** Quick

```
1. Glob: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/analytics-config.yaml
   → Confirm file exists
```

**Producer:** `arch-create-analytics-config`

## High-Risk Handoff Checklists

### `design-create-mockup` (6 inputs from 4 prior phases)

This is the highest-risk handoff in the standard blueprint chain. Verify all inputs:

```
Step 3 checklist for design-create-mockup:

[ ] ia_path              → Glob + Read (confirm nav structure)
[ ] design_system_path   → Glob (confirm tokens.yaml)
[ ] content_path         → Glob manifest + Read (confirm pages complete)
[ ] brand_assets_path    → Glob (confirm directory exists)
[ ] asset_map (optional) → If provided, verify referenced asset paths exist

If any FAIL → HALT with specific missing input and producer skill reference.
```

### `dev-build-astro` (5+ inputs from 5 prior phases)

```
Step 3 checklist for dev-build-astro:

[ ] component_library_path  → Glob (confirm _component-library.html + _component-map.json)
[ ] composition_maps_path   → Glob (confirm compositions directory exists with JSON files for all IA pages)
[ ] writer_content_path     → Glob manifest + Read (confirm pages complete)
[ ] design_system_path      → Glob (confirm tokens.yaml)
[ ] ia_path                 → Glob (confirm IA file)
[ ] media_manifest_path     → Glob (if media_manifest_mode == require). Only 'require' needs a pre-existing manifest — authored by media/resolve-assets or provided manually.
[ ] media_path              → Glob /.spec/shared/business/media/web/photos/ (the managed pool). If the directory exists and contains files, set media_path. If it is empty or absent, leave media_path unset — the media lane gracefully no-ops. Do NOT HALT on a missing/empty pool directory.
[ ] chosen_variant_path     → Glob (page-assembly only; confirm final.html is the client-chosen variant HTML file)

If any FAIL → HALT with specific missing input and producer skill reference.
```

### `design-create-components` (4 inputs + 1 conditional)

```
Step 3 checklist for design-create-components:

[ ] chosen_variant_path  → Glob (confirm variant HTML file)
[ ] design_system_path   → Glob (confirm tokens.yaml)
[ ] content_path         → Glob manifest + confirm page content available
[ ] pages                → Confirm non-empty page array from IA

If any required FAIL → HALT with specific missing input and producer skill reference.
```

## Failure Handling

When verification fails:

1. **Path doesn't exist:** Look up the input in `skill-dependencies.yaml` to find the `producer_skill`
2. **Report to user:** "The [input_name] deliverable is missing at [expected_path]. Producer skill: [producer_skill]. Run [producer_skill] first?"
3. **Do NOT guess alternative paths** — if the deliverable isn't where it should be, either the prior phase wasn't run or something went wrong
4. **Do NOT proceed with a placeholder** — skills will fail or produce wrong output with incorrect paths

## Anti-Patterns

| Anti-Pattern | Correct Approach |
|---|---|
| Writing `ia_path` from a log you read 3 phases ago | Glob the expected path right now |
| Reconstructing navigation from "I remember the IA had 5 items" | Read the IA file and extract navigation verbatim |
| Guessing `content` structure based on skill documentation | Read the manifest to see actual page list and status |
| Skipping verification because "I just ran this phase" | Always verify — files could be missing, stale, or at unexpected paths |
| Writing paths with typos or wrong project slugs | Glob first, use what Glob returns |

## Related

- [../invoke-contract.md](../invoke-contract.md) - Canonical verification step definition
- [../input-resolution.md](../input-resolution.md) - Pre-Handoff Verification integration
- [../handoff-schema.md](../handoff-schema.md) - Path requirements and verification rules
- [../../skill-dependencies.yaml](../../skill-dependencies.yaml) - Input producer registry with output_path_pattern
