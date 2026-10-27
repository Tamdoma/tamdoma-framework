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
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Project output directory under the active workspace artifact root"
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
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |
| `project_name` | string | Yes | Project name for package.json |

## Process

### Step 0: Documentation preload

Invoke `connectors/context7` once per entry in the skill's declared `docs:` list (search mode, then fetch mode for the picked candidate). Resolve each `installed:<pkg>` version from `<output_path>/node_modules/<pkg>/package.json` `.version`, else the declared spec in `<output_path>/package.json`, else `ASTRO_BASELINE` in `kit/astro-baseline.mjs` (astro only). The resolved package name plus resolved version is the `subject` for the lookup. Keep the returned evidence blocks in context for the run.

### Step 1: output_path Resolution (BLOCKING)

1. Require the resolved `output_path` supplied by the handoff.
2. Verify sentinel folders exist at the repository root:
   - `.spec/` must exist
   - `.claude/` must exist
   - If missing → WARN and confirm with user

### Step 2: package.json Compatibility Check

- If root has existing `package.json` with `"type": "commonjs"`:
  - Do NOT change to `"type": "module"`
  - Astro works fine with `.mjs` config files
  - Merge dependencies without changing module type

### Step 2B: Scripts Block Enforcement

> Existing-project branch (`package.json` with an `astro` dep plus `astro.config.mjs` present): do NOT run this step in place. Enter `phases/version-migration` first; script enforcement runs inside the transaction on a temp copy. The rules below apply to fresh projects, which include these scripts at creation.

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

> Existing-project branch: this step moved inside the `phases/version-migration` transaction and no longer runs in place here. Enter version-migration before this step. The numbered rules below are the recognition logic the transaction applies on the temp copy.

1. If `astro.config.mjs` does not exist, continue to Step 4; Phase 2 owns new-project materialization.
2. If the config binds `./sitemap-finalizer.cjs` through `createRequire`, calls `finalizeSitemapOutput(fileURLToPath(dir))` from `astro:build:done`, and the sibling helper is byte-equal to `kit/pattern-sitemap-finalizer.cjs`, the migration is complete.
3. If the config carries the recognized legacy `single-sitemap-output` integration with its `readdirSync` / `renameSync` / `rmSync` collapse hook, replace only that integration and its Node imports with the import and hook from `kit/pattern-astro-config-template.mjs`, then copy `kit/pattern-sitemap-finalizer.cjs` byte-unchanged to `<output_path>/sitemap-finalizer.cjs`.
4. For every other existing config/helper shape, **HALT** with `SITEMAP_FINALIZER_MIGRATION_REQUIRED` and name the config/helper mismatch. Never regenerate or overwrite an unrecognized project-authored config.

### Step 3C: Site URL Migration (BLOCKING)

Run this migration beside Step 3B before Step 4 can skip an existing config:

> Existing-project branch: this step moved inside the `phases/version-migration` transaction and no longer runs in place here. Enter version-migration before this step. The numbered rules below are the recognition logic the transaction applies on the temp copy.

1. If `astro.config.mjs` does not exist, continue to Step 4; Phase 2 owns new-project materialization.
2. If the config's `site:` calls `resolveSiteUrl(` and the sibling `site-url.cjs` is byte-equal to `kit/pattern-site-url.cjs`, the migration is complete.
3. If the config's `site:` carries the placeholder literal `'https://[your-domain].com'`, replace the `site:` expression with the `resolveSiteUrl(process.env, loadEnv(...))` call from `kit/pattern-astro-config-template.mjs` (including its `createRequire` binding), then copy `kit/pattern-site-url.cjs` byte-unchanged to `<output_path>/site-url.cjs`.
4. For every other `site:` expression, **HALT** with `SITE_URL_MIGRATION_REQUIRED` and name the config/helper mismatch. Never regenerate or overwrite an unrecognized project-authored config.

### Step 4: Decision Logic

On the existing-project branch, `phases/version-migration` runs before Step 2B/3B/3C; when the handoff carries `site_url` it is passed to version-migration so the migrator writes `.env.production`. A halted migration surfaces its halt code and the real project is untouched; the table below is unchanged.

| State | Action |
|-------|--------|
| NO project | Proceed to `setup` |
| Config exists and Steps 3B and 3C pass | Start at `tailwind` |
| src/ exists | Start at `mockup_analysis` |
| Pages exist | Start at `optimize` |

**BLOCKING:** If project exists, NEVER run `npm create astro@latest`.

Dependency-selection boundary: before choosing to skip setup via the Step 4 table, and whenever the installed astro version differs from `ASTRO_BASELINE.astro`, when the preloaded evidence does not answer the dependency question, invoke `connectors/context7` once at the `dependency-selection` boundary with the real question and resolved version. The execution log records the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup (`proof: yes` only when `served_version` equals `requested_version` verbatim; rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`), never the excerpt.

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
- [ ] Site URL config/helper pair migrated or verified (Step 3C)
- [ ] Starting phase determined
