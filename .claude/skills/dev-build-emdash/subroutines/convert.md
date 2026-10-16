---
name: convert
parent_skill: dev-build-emdash
version: "1.0.0"
description: Run the six convert scripts in order on the static project and halt on the first non-zero exit.
inputs:
  required:
    - key: project_path
      type: path
      description: Verified static Astro project root to convert.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with account_label for registry lookup.
    - key: composition_maps_path
      type: path
      description: Composition maps directory with section roles for seed building.
    - key: analytics_config_path
      type: path
      description: Analytics config used by conversion and verification gates.
  optional:
    - key: redirect_map_path
      type: path
      description: Approved redirect map for seed and worker table split.
    - key: offer_slug
      type: string
      description: Landing offer slug for per-offer collection and routes.
outputs:
  - key: conversion-receipt
    type: path
---

# Convert

Run the six scripts in order. Halt on the first non-zero exit with its code and detail.

Resolve the evidence dir once before running the scripts:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/
```

`<repo_root>` is the repository root, resolved by running `git rev-parse --show-toplevel` in the checkout holding `.spec`. Pass that absolute path as `--evidence-dir <evidence_dir>` to fill-local and export; the import route passes it to import.

1. Write the EmDash profile. The verified static project must contain the build owner’s compiled `csp-policy.json`. Conversion copies it byte-equal to `src/emdash/csp-policy.json` for the Worker, and the export inventory includes that file. It also writes `src/emdash/security-headers.json` as the merged map of the baseline security headers plus the analytics `security.headers` overrides, and `src/emdash/canonical-host.json` from the deploy config’s `worker.canonical_host`. The Worker response wrapper applies the merged security headers, the compiled CSP, and `noindex` on non-canonical hosts; the middleware no longer merges security headers:

```bash
bun .claude/skills/dev-build-emdash/scripts/write-profile.ts \
  --project <project_path> \
  --deploy-config <deploy_config_path> \
  --analytics-config <analytics_config_path>
```

2. Build the setup and fill seeds:

```bash
bun .claude/skills/dev-build-emdash/scripts/build-seed.ts \
  --project <project_path> \
  --composition-maps <composition_maps_path>
```

3. Fill the local site:

```bash
bun .claude/skills/dev-build-emdash/scripts/fill-local.ts \
  --project <project_path> \
  --evidence-dir <evidence_dir>
```

4. Crawl and compare:

```bash
bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts \
  --project <project_path>
```

5. Read `built_root` from `<project_path>/.build-published.json` after crawl-compare completes. Pass that exact absolute path as `<dist_root>` to the verification gates, together with the handoff analytics and composition inputs:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-gates.ts \
  --project <project_path> \
  --dist-root <dist_root> \
  --composition-maps-path <composition_maps_path> \
  --analytics-config-path <analytics_config_path>
```

6. Export the site package:

```bash
bun .claude/skills/dev-build-emdash/scripts/export.ts \
  --project <project_path> \
  --evidence-dir <evidence_dir>
```

Pass `--redirect-map <redirect_map_path>` to build-seed when the handoff carries it. Pass `--offer-slug <offer_slug>` to write-profile and build-seed when the handoff carries it. Do not reorder, skip, or retry a failed step; the first non-zero exit ends the route.
