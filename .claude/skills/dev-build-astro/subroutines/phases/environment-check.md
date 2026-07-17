---
name: phases/environment-check
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Validate project state before any operations. Determines starting phase
  based on existing project artifacts.
inputs:
  required:
    - key: project_name
      type: string
      description: "Project name for package.json"
  optional:
    - key: output_path
      type: path
      description: "Project output directory (default: .)"
outputs:
  - key: starting_phase
    type: string
    description: "Which phase to begin execution at"
  - key: project_state
    type: string
    description: "Summary of existing project artifacts"
  - key: warnings
    type: array
    description: "Any compatibility warnings for user confirmation"
---

# Subroutine: phases/environment-check

## Purpose

Validate project state before any operations. Determines starting phase based on existing project artifacts.

## When to Use

Invoke at the start of dev-build-astro execution, before any file creation or modification.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | string | No | Project output directory (default: `.`) |
| `project_name` | string | Yes | Project name for package.json |

## Process

### Step 1: output_path Resolution (BLOCKING)

1. If `output_path` not provided → use `.` (project root)
2. If `output_path` is a subfolder (e.g., `site/`, `web/`, `app/`):
   - Check if blueprint specifies `multi_project: true`
   - If NOT multi-project → **BLOCK** with error:
     ```
     ERROR: Subfolder output_path requires multi_project blueprint.
     For single-project blueprints, use output_path: "."
     ```
3. Verify sentinel folders exist at output_path parent:
   - `.spec/` must exist
   - `.claude/` must exist
   - If missing → WARN and confirm with user

### Step 2: package.json Compatibility Check

- If root has existing `package.json` with `"type": "commonjs"`:
  - Do NOT change to `"type": "module"`
  - Astro works fine with `.mjs` config files
  - Merge dependencies without changing module type

### Step 2B: Scripts Block Enforcement

Ensure the three standard Astro runtime scripts are present in `<output_path>/package.json`.

1. Read `<output_path>/package.json`
2. **Guard:** Only proceed if `astro` is in `dependencies` or `devDependencies`
3. Check for `scripts.dev`, `scripts.build`, `scripts.preview`
4. If any are missing, merge the defaults into the existing `scripts` block:
   - `"dev": "astro dev"`
   - `"build": "astro build"`
   - `"preview": "astro preview"`
5. **Do NOT overwrite** existing scripts with the same key (e.g., a custom `"build": "astro check && astro build"` must be preserved)
6. If `package.json` does not yet exist (fresh project), these scripts must be included when it is created during the setup phase

### Step 3: Project State Validation

1. Check working directory (not nested)
2. Check for existing `package.json` with "astro" dependency
3. Check for existing `astro.config.mjs`
4. Check for existing `src/` directory

### Step 3B: Sitemap Finalizer Migration (BLOCKING)

Run this migration before Step 4 can skip an existing config:

1. If `astro.config.mjs` does not exist, continue to Step 4; Phase 2 owns new-project materialization.
2. If the config imports `./sitemap-finalizer.cjs`, calls `finalizeSitemapOutput(fileURLToPath(dir))` from `astro:build:done`, and the sibling helper is byte-equal to `kit/pattern-sitemap-finalizer.cjs`, the migration is complete.
3. If the config carries the recognized legacy `single-sitemap-output` integration with its `readdirSync` / `renameSync` / `rmSync` collapse hook, replace only that integration and its Node imports with the import and hook from `kit/pattern-astro-config-template.mjs`, then copy `kit/pattern-sitemap-finalizer.cjs` byte-unchanged to `<output_path>/sitemap-finalizer.cjs`.
4. For every other existing config/helper shape, **HALT** with `SITEMAP_FINALIZER_MIGRATION_REQUIRED` and name the config/helper mismatch. Never regenerate or overwrite an unrecognized project-authored config.

### Step 4: Decision Logic

| State | Action |
|-------|--------|
| NO project | Proceed to `setup` |
| Config exists and Step 3B passes | Start at `tailwind` |
| src/ exists | Start at `mockup_analysis` |
| Pages exist | Start at `optimize` |

**BLOCKING:** If project exists, NEVER run `npm create astro@latest`.

## Output

Returns determination of:
- `starting_phase`: Which phase to begin execution at
- `project_state`: Summary of existing project artifacts
- `warnings`: Any compatibility warnings for user confirmation

## Validation

- [ ] output_path resolved correctly
- [ ] No nested project risk identified
- [ ] package.json type field preserved (if exists)
- [ ] package.json scripts contain dev, build, and preview
- [ ] Starting phase determined
