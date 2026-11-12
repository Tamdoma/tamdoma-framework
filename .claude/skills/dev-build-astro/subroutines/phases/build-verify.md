---
name: phases/build-verify
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Run production build and verify output. Includes bundle size checking
  and mockup coverage verification.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  - key: project_path
    type: path
    description: Path to the built Astro project root; bound by the post-build gates and dist_root resolution
  - key: component_library_path
    type: path
    description: Path to design component library HTML; bound by the composition-coverage and architecture-compliance gates
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory; bound by the composition-coverage, architecture-compliance and nav-closure gates
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml; bound by the consent-lifecycle, analytics-id-presence and script-execution gates
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations; bound by the schema-conformance gate
  optional:
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - auto
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: forms_path
    type: path
    description: Path to the forms manifest forms.yaml; bound by the pre-build CSP policy compile
  - key: font_delivery_path
    type: path
    description: Path to the font delivery manifest _font-delivery.json; bound by the pre-build CSP policy compile
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
outputs:
  - key: build_report
    type: string
    description: "Build verification report with build status, route generation, data artifact sizes, and mockup coverage"
  - key: dist_root
    type: path
    description: "Absolute path of the built root; published record at `.build-published.json`"
---

# Subroutine: phases/build-verify

## Purpose

Run production build and verify output. Includes bundle size checking and mockup coverage verification.

## When to Use

Invoke as Phase 15 of dev-build-astro, after all pages and components are created.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `project_path` | string | Yes | Path to Astro project |
| `mockup_path` | string | No | Path to original mockup for coverage comparison |
| `max_json_kb` | number | No | Maximum allowed JSON file size (default: 200KB) |

## Process

### Step 0: Runtime Scripts Pre-Check (BLOCKING)

Before running any build command, verify the `build` script exists in package.json:

1. Read `<project_path>/package.json`
2. Confirm `scripts.build` is defined
3. If missing → **STOP**. Do not run `npm run build`. Return to environment-check to add missing scripts.

This pre-check is required because resume paths (`environment_check` → `optimize` → `build`) bypass Gate 2 entirely.

### Pre-Build CSP Policy Compile

Run the pre-build CSP policy compile per the contract in `phases/setup.md` "Pre-build CSP policy", only when `csp-policy.json` exists in the project AND the handoff carries `forms_path`. Pass `--forms <forms_path>` only when that file exists, `--analytics <analytics_config_path>` only when that file exists, and `--font-delivery <font_delivery_path>` only when that file exists; never pass `--embed`.

When the new CSP header drops any source the previous header granted under a directive: restore the previous `csp-policy.json`, `public/_headers` and, when it exists, `src/emdash/csp-policy.json`; report the dropped `directive source` pairs; continue the build.

### Step 1: Run Production Build

```bash
npm run build
```

The `astro:build:done` sitemap finalizer is the only post-build sitemap mutator. It
prunes rendered noindex routes and collapses a single remaining chunk before the
build command returns. Do not run a second prune command or hand-edit
`sitemap({ filter })` in `astro.config.mjs`.

**Expected outcomes:**
- 0 build errors
- Built root (`dist_root`) populated
- All routes generate HTML
- Bundle size reasonable

### Step 2: Verify Build Output

**Checks:**
- [ ] Build completed without errors
- [ ] Built root (`dist_root`) exists
- [ ] All expected HTML files generated
- [ ] No missing route files

### Step 3: Data Artifact Size Check

**REQUIRED when site has public JSON or JSON endpoints.**

List largest JSON files in the built root (`dist_root`):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js . --max-json-kb 200 --dist-root <dist-root>
```

Or manually (Windows PowerShell):
```powershell
Get-ChildItem dist -Recurse -File -Filter *.json |
  Sort-Object Length -Descending |
  Select-Object -First 20 FullName,Length
```

**If any single JSON exceeds budget (e.g., 200KB):**
- Split by page (one file per route)
- Load via `import.meta.glob()` or per-slug endpoints

### Step 4: Verify Mockup Coverage (Phase 16)

Compare built output to original mockup and/or page composition specs:

1. Count sections in mockup
2. Count sections in built pages
3. Calculate coverage percentage

**Page composition path** (when `composition_maps_path` provided):
- For each template type, compare built section count and order against the composition spec's `sections` array
- Verify all `comp-*` references in the composition are rendered in the built output
- This is the primary verification path for blueprint workflows

**Mockup comparison fallback** (for mockup-only workflows without `composition_maps_path`):
- Fall back to comparing built output against `mockup_path`

**Threshold:** >= 95% completeness required

**If below 95%:**
- Document justified omissions
- Or return to earlier phases to add missing sections

## Output

Build verification report:

```
BUILD VERIFICATION REPORT
=========================
Date: [YYYY-MM-DD]
Project: [project-name]

Build Status:
- Errors: [0/N]
- Warnings: [count]
- dist/ size: [size]

Route Generation:
- Expected: [N] routes
- Generated: [N] HTML files
- Coverage: [%]

Data Artifact Sizes:
- Largest JSON: [filename] ([size])
- Files > 100KB: [count]
- Files > 200KB: [count] (SHOULD BE 0)

Mockup Coverage:
- Mockup sections: [N]
- Built sections: [N]
- Coverage: [%]

Status: [PASS/FAIL]
```

## Validation

- [ ] Build completes with 0 errors
- [ ] All routes generate HTML
- [ ] No JSON files exceed size budget
- [ ] Mockup coverage >= 95%
- [ ] Report generated and logged

## Failure Recovery

| Issue | Action |
|-------|--------|
| Build errors | Fix TypeScript/syntax errors, re-run build |
| Missing routes | Check page file naming, re-run build |
| Large JSON files | Split into per-page modules |
| Low mockup coverage | Return to Phase 7/10, add missing sections |
