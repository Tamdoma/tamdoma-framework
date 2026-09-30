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
      description: Analytics config with security headers for middleware output.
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

1. Write the EmDash profile:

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
  --project <project_path>
```

4. Crawl and compare:

```bash
bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts \
  --project <project_path>
```

5. Run the verification gates:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-gates.ts \
  --project <project_path>
```

6. Export the site package:

```bash
bun .claude/skills/dev-build-emdash/scripts/export.ts \
  --project <project_path>
```

Pass `--redirect-map <redirect_map_path>` to build-seed when the handoff carries it. Pass `--offer-slug <offer_slug>` to write-profile and build-seed when the handoff carries it. Do not reorder, skip, or retry a failed step; the first non-zero exit ends the route.
