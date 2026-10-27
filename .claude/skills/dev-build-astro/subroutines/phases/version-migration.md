---
name: phases/version-migration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Migrate an existing Astro project to the skill baseline (kit/astro-baseline.mjs)
  as a byte-safe transaction: preflight, baseline capture, migrate steps on a temp
  copy, candidate build plus comparison, then a reviewed-patch apply.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Project output directory under the active workspace artifact root"
  optional:
    - key: site_url
      type: string
      description: "Approved canonical site URL. Written to <output_path>/.env.production as SITE."
outputs:
  - key: migration_report
    type: string
    description: "Migration transaction report with preflight, baseline, steps applied, comparison, and applied|halted result"
---

# Subroutine: phases/version-migration

## Purpose

Bring an existing Astro project to the baseline recorded in `kit/astro-baseline.mjs`
without ever leaving the real project half-migrated. All inspection is read-only;
all edits happen on a temp copy; the real project changes only through a reviewed
patch plus lockfile after the full comparison passes.

## When to Use

Entered from `phases/environment-check` on the existing-project branch (`package.json`
with an `astro` dependency plus `astro.config.mjs` present), before Step 2B/3B/3C.
Not route-dispatched; never entered directly from a route.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |
| `site_url` | string | No | Approved canonical site URL written to `.env.production` as SITE |

## Process

The transaction is executed mechanically by `scripts/migrate-to-baseline.js`:

```bash
node .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js <output_path> [--site-url <url>] [--apply] [--report-dir <dir>]
```

Default is dry-run: artifacts are emitted, the project is untouched. `--apply`
writes the patch plus lockfile to the real project after a full pass. Without
`site_url` the migrator writes no `.env.production` and the site keeps halting
`SITE_URL_MISSING` until SITE is supplied.

### Step 1: Preflight (read-only, BLOCKING)

1. `node --version` must be >= 22.12.
2. Resolve the astro version from `package.json` and the lockfile.
3. Inspect every shape the transaction would change:
   - `package.json` scripts (`build` must exist and be usable; `dev`/`preview` gaps are recorded for the merge step)
   - `astro.config.mjs` sitemap block (Step 3B recognition: finalizer pair or legacy `single-sitemap-output` hook)
   - `astro.config.mjs` site block (Step 3C recognition: `resolveSiteUrl` pair or placeholder literal)
   - layout router markers (ViewTransitions/ClientRouter import plus emission, `transition:*` directives, `astro:page-load` bridge)
   - content config `z` import (`astro:content` legacy vs `astro/zod` split)
   - `experimental.csp` (sole-key block) vs stable `security.csp`
   - `astro.config.mjs` helper loading (kit `.cjs` helpers bound through one `createRequire(import.meta.url)` block vs the ESM import form)
4. Any unrecognized shape halts before any edit, naming the file.
5. No usable `scripts.build` halts naming `package.json`: baseline capture is impossible without a build entry.

### Step 2: Baseline capture

1. Copy the project to a temp dir (excluding `node_modules`/`dist`/`.git`/`.astro`).
2. Install and build the copy unchanged.
3. Capture the route list, the sitemap URL set, and one analytics observation per navigation where the dist output carries analytics markers (Playwright against the copy's own server; transport hits counted per navigation; `skipped` when no markers).
4. Build failure halts with `MIGRATION_ORIGIN_UNBUILDABLE` naming the build error. There is no recovery path: fix the origin, then re-enter.

### Step 3: Migrate on the copy (idempotent steps)

1. Script enforcement: merge missing `dev`/`preview`/`check` keys, never overwrite existing keys.
2. Sitemap-finalizer plus site-URL migration (same recognition logic as environment-check Step 3B/3C, applied on the copy).
3. Router removal: ViewTransitions/ClientRouter import plus emission, `transition:*` attributes, and the `astro:page-load` bridge become DOMContentLoaded init, pageshow-persisted re-run, and pagehide teardown per `libraries/view-transitions-guide.md`.
4. `z` import split to `astro/zod`.
5. `experimental.csp` moved to the stable key (per unit 1's verified `security.csp` shape).
   - Helper-loading rewrite: ESM `import` lines for the kit `.cjs` helpers (including any the finalizer and site-URL steps just emitted) become one `createRequire` block. A helper-loading shape that is neither form halts `PREFLIGHT_UNRECOGNIZED_SHAPE`.
6. Dependency bump to `ASTRO_BASELINE` plus `engines.node`. Resolved versions (from the project's lockfile) at or above baseline are kept, never downgraded — a range spec resolved above baseline keeps its spec. The check toolchain (`@astrojs/check`, `typescript`) is added to devDependencies when absent, since Gate 3 runs `astro check`. `engines.node` is raised to the baseline floor only when the declared floor is lower. Needed structural steps still apply.

### Step 4: Candidate build plus compare

1. Build the copy, serve it, compare against baseline: route list, sitemap URL set, structural form check (form fields/action structure parity; delivery unverified), analytics observation (same per-navigation count as baseline).
2. Any mismatch halts; the real project is byte-unchanged.

### Step 5: Report, patch, reviewed apply

1. On a full pass the engine writes `migration_report` JSON (`preflight`, `baseline`, steps applied, `comparison`, `result: applied|halted`, routing note "routing changed to multi-page") plus a unified patch (origin to copy) and the new lockfile to the report dir.
2. Review the patch, then apply it plus the lockfile to the real project (`--apply`, or apply the emitted artifacts by hand).

## Halt codes

| Code | Meaning |
|------|---------|
| `PREFLIGHT_NODE_TOO_OLD` | The Node running the engine is below 22.12; upgrade Node, re-enter. |
| `PREFLIGHT_UNRECOGNIZED_SHAPE` | A shape the transaction would change is not in the recognized set; the halt names the file. Widening recognition is a later leaf, not a fallback. |
| `PREFLIGHT_MISSING_CONFIG` | `astro.config.mjs` is absent; names the expected path. |
| `PREFLIGHT_NO_BUILD_SCRIPT` | No usable `scripts.build`; names `package.json`. |
| `MIGRATION_ORIGIN_UNBUILDABLE` | Temp copy of the unchanged origin failed to build; detail names the build error. Fix the origin, re-enter. Locked design: halt-and-restore, no recovery path. |
| `MIGRATION_CANDIDATE_UNBUILDABLE` | Migrated copy failed to build; detail names the build error. Real project untouched. |
| `MIGRATION_COMPARISON_MISMATCH` | Routes, sitemap URLs, forms, or analytics diverged; detail names the checks. Real project untouched. |
| `MIGRATION_PLAYWRIGHT_UNAVAILABLE` | `@playwright/test` cannot be resolved from the framework repo's devDependencies; analytics observation cannot run. |
| `MIGRATION_KIT_SHAPE` | A kit template block the engine extracts does not parse; names the kit file. |
| `MIGRATION_USAGE` | Bad CLI invocation (missing path, unknown flag); detail names the problem. |
| `MIGRATION_FAILED` | Catch-all for an error without a specific halt code; detail carries the message. |

On any halt the real project is byte-unchanged.

## Output

Returns:

- `migration_report`: transaction report JSON with preflight, baseline, steps applied, comparison, and the applied|halted result.

## Validation

- [ ] Preflight passed read-only before any edit
- [ ] Baseline captured from the unchanged copy
- [ ] All needed structural steps applied on the copy
- [ ] Candidate comparison passed (routes, sitemap URLs, forms, analytics)
- [ ] Patch reviewed before apply
- [ ] Real project byte-unchanged on any halt
