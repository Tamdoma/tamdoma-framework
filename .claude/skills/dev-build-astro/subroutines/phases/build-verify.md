---
name: phases/build-verify
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Run production build and verify output. Includes bundle size checking
  and mockup coverage verification.
inputs:
  required:
    - key: project_path
      type: path
      description: "Path to Astro project"
  optional:
    - key: mockup_path
      type: path
      description: "Path to original mockup for coverage comparison"
    - key: max_json_kb
      type: number
      description: "Maximum allowed JSON file size (default: 200KB)"
outputs:
  - key: build_report
    type: string
    description: "Build verification report with build status, route generation, data artifact sizes, and mockup coverage"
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

### Step 1: Run Production Build

```bash
npm run build
```

**Expected outcomes:**
- 0 build errors
- `dist/` folder populated
- All routes generate HTML
- Bundle size reasonable

### Step 2: Verify Build Output

**Checks:**
- [ ] Build completed without errors
- [ ] `dist/` directory exists
- [ ] All expected HTML files generated
- [ ] No missing route files

### Step 3: Data Artifact Size Check

**REQUIRED when site has public JSON or JSON endpoints.**

List largest JSON files in `dist/`:
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js . --max-json-kb 200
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
