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
  - key: forms_path
    type: path
    description: Path to the forms manifest forms.yaml required by the build-verify handoff after forms declaration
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
  - key: bundle_path
    type: path
    description: Reviewed mockup bundle root (design-create-mockup deliverable); forwarded to the build entry as --bundle-root
  - key: site_media_map_path
    type: path
    description: Explicit media map location, forwarded to the build entry as --map-path. Defaults to public/site-media-map.json, or public/offers/<slug>/site-media-map.json when offer-scoped.
  - key: page_plan_path
    type: path
    description: "Path to the stamped page-plan.yaml, forwarded to the build entry as --page-plan verbatim when bound. The blueprint's marker-rooted /.spec/... form is not a native OS path and is never pre-resolved: extract-template-family.ts resolves it against the repository root at the plan read"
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
    - key: meta_mapping_path
      type: path
      description: Path to seo-planning meta-mapping.md; forwarded to the build entry as --meta-mapping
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

## Process

### Step 0: Runtime Scripts Pre-Check (BLOCKING)

Before running any build command, verify the `build` script exists in package.json:

1. Read `<project_path>/package.json`
2. Confirm `scripts.build` is defined
3. If missing → **STOP**. Do not run `npm run build`. Return to environment-check to add missing scripts.

This pre-check is required because resume paths (`environment_check` → `optimize` → `build`) bypass Gate 2 entirely.

### Step 1: Run the Build Entry

Every framework build of the website lane runs through the one build entry
command, which owns the strict chain media publish → page-data derivation →
CSP policy compile → `npm run build`:

```bash
bun .claude/skills/dev-build-astro/scripts/build-entry.ts \
  --project <project_path> \
  --writer-content <writer_content_path> \
  --compositions <composition_maps_path> \
  --component-map <component_library_path>/_component-map.json \
  [--bundle-root <bundle_path>] \
  [--map-path <site_media_map_path>] \
  [--analytics <analytics_config_path>] \
  [--forms <forms_path>] \
  [--meta-mapping <meta_mapping_path>] \
  [--page-plan <page_plan_path>] \
  [--embed <note.json>]... \
  [--design-system <design_system_path>]
```

Pass `--analytics` and `--forms` only for the files that exist and one
`--embed` per provider-embed note as in the setup contract, on both the
`page-assembly-finalize` and `build-verify` routes. Pass `--meta-mapping`
whenever `meta_mapping_path` is bound and `--page-plan` whenever
`page_plan_path` is bound. Pass `--bundle-root`/
`--map-path`/`--design-system` only when the matching input is bound. The
entry runs the CSP compiler itself with `--project <project_path>` immediately
before the build, discovering any notes written by font setup
(`font-delivery.json` and `src/offers/<slug>/font-delivery.json`); no separate
compile step exists outside the entry any more.

When `offer_slug` is bound, the entry skips media publish and derivation (the
offer lane owns both): pass `--offer-slug <offer_slug>` and omit
`--writer-content` and `--compositions`.

The derivation step rewrites every resolved unit's page data from the writer
census and compositions and sweeps the files of removed units, so the build
always reflects the current writer pages with no intermediate step. A writer
page that does not fit its composition fails the entry with file and line
before any build runs — the failure is the build failure; do not retry the
build around it, report the misfit to the writer or composer lane.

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

Mockup Coverage:
- Mockup sections: [N]
- Built sections: [N]
- Coverage: [%]

Status: [PASS/FAIL]
```

## Validation

- [ ] Build completes with 0 errors
- [ ] All routes generate HTML
- [ ] Mockup coverage >= 95%
- [ ] Report generated and logged

## Failure Recovery

| Issue | Action |
|-------|--------|
| Build errors | Fix TypeScript/syntax errors, re-run build |
| Missing routes | Check page file naming, re-run build |
| Low mockup coverage | Return to Phase 7/10, add missing sections |
