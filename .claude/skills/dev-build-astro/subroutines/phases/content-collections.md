---
name: phases/content-collections
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Set up Astro Content Collections: src/content/config.ts with Zod
  schemas, collection folders, and type generation.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where to build the Astro project under the active workspace artifact root"
outputs:
  - key: content_config_path
    type: path
    description: "src/content/config.ts when collections are enabled"
---

# Subroutine: phases/content-collections

## Purpose

Set up Content Collections when `content_collections: true`.

## When to Use

Invoke on the data-extraction-prep route after phases/tailwind-setup when the handoff sets content_collections: true.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |

## Process


If `content_collections: true`:

1. Create `src/content/config.ts` with Zod schemas
2. Set up collection folders (blog/, docs/)
3. Configure type generation

**Reference:** `../../libraries/content-collections-guide.md`

