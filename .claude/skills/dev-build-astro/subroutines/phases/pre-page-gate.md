---
name: phases/pre-page-gate
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Pre-page assembly checkpoint gate. Blocks page assembly until data
  files, section components, and composition consumption checks pass.
inputs:
  optional:
  - key: project_path
    type: path
    description: "Astro project path."
  - key: mockup_path
    type: path
    description: "Path to HTML/Tailwind mockup file(s) to convert"
  - key: chosen_variant_path
    type: path
    description: "Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority"
  - key: composition_maps_path
    type: path
    description: "Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions)."
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where the Astro project was built under the active workspace artifact root"
outputs:
  - key: checkpoint_report
    type: object
    description: "Gate 2 checkpoint outcome"
---

# Subroutine: phases/pre-page-gate

## Purpose

Run the Gate 2 pre-page assembly checkpoint (BLOCKING).

## When to Use

Invoke on the page-assembly-prep route before page batches start; a non-zero exit blocks page assembly.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `project_path` | string | No | Astro project path |
| `output_path` | string | No | Path to Astro project |
| `mockup_path` | string | No | Path to original mockup |
| `chosen_variant_path` | string | No | Path to client-chosen mockup variant |
| `composition_maps_path` | string | No | Path to composition maps directory |

## Process

### Gate 2: Pre-Page Assembly (CHECKPOINT - BLOCKING)

Runs before page assembly.

**Manual verification checklist:**

| # | Check | Command | Expected |
|---|-------|---------|----------|
| 1 | No `pages.json` exists | `ls src/data/pages.json 2>/dev/null` | File not found |
| 2 | No centralized bundles | `ls src/data/services.{ts,json} 2>/dev/null` | File not found |
| 3 | Per-page data files exist | `ls src/data/pages/*.json \| wc -l` | >= page count |
| 4 | Section components created | `find src/components -name "*.astro" \| wc -l` | >= mockup sections * 0.8 |
| 5 | No inline HTML planned | Review Phase 7 output | All sections are components |
| 6 | Page composition alignment (when `composition_maps_path` present) | Compare data files against composition spec | Section order matches template composition |
| 7 | Astro scripts in package.json | Check package.json scripts block | dev, build, preview all present |
| 8 | Composition consumption proof (when `composition_maps_path` provided) | For each page with a composition JSON: inspect the data file for an entry per composition-declared section carrying content. CUSTOM pages must have a `sections` wrapper object (blocking). | **HALT** if a composition-declared section or its content is absent, naming the page and section. Absent `sectionId`/`parseStatus`/`component`/`blocks[]` markers are review findings, not HALT. Report: "N sections present per page, M marker findings." |

**If ANY check fails:**
1. STOP - Do not proceed to Phase 10
2. IDENTIFY which phase was incomplete
3. RETURN to incomplete phase
4. RE-RUN this checkpoint

**Automated check** (include `--mockup-path` only when `mockup_path` is available):
```bash
# With mockup path:
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path>

# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path>
```

`--composition-maps-path` is dropped here because checks 16–18 resolve through `.page-map.json`, which does not exist before pages are assembled.
