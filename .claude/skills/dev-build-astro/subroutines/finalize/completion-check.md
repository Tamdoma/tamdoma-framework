---
name: finalize/completion-check
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Verify all content extraction batch units completed or failed before
  single-writer integrations run.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to content manifest"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
outputs:
  - key: batch_status
    type: object
    description: "Completed/failed page counts from the manifest"
---

# Subroutine: finalize/completion-check

## Purpose

Verify batch completion before media and team integrations run.

## When to Use

Invoke first on the data-extraction-finalize route, before phases/media-asset-integration.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Path to content manifest |
| `output_path` | path | Yes | Astro project root |

## Process

### Step 1: Verify Batch Completion

1. Read manifest at `manifest_path`
2. Verify no units are `pending` or `in_progress`
3. Count completed vs failed
4. If any units still pending: `HALT: BATCH_INCOMPLETE: [N] pages still pending - batch agents may not have finished`
5. Log: `Batch complete: [N] completed, [M] failed out of [total]`


## Validation Checklist

- [ ] All batch pages verified complete before starting
