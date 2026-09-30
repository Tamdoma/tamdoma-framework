---
name: apply/offer-import
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Runs the operator import checkpoint: merges the offer container file into the
  shared container and collects the preview screenshot and after-export.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory holding the branch artifact, import file, and operator evidence"
    - key: offer_slug
      type: string
      description: "Offer slug scoping the import (kebab-case, matches offers.yaml)"
outputs:
  - key: preview_path
    type: string
    description: "Path to the operator-saved gtm-import-preview.png"
  - key: after_export_path
    type: string
    description: "Path to the operator-saved gtm-export-after.json"
---

# Offer Import

## Purpose

Runs the operator import checkpoint: the operator merges
`gtm-container-import.json` into the shared container through the Tag Manager
web console, then saves the preview screenshot and the after-export. This route
writes no `outputs.json`; nothing produced here satisfies the apply-elected
shape of the `analytics-apply-output` gate.

## When to Use

- Landing blueprint `analytics-apply-execute` phase, route `offer-import`
- After `apply/offer-import-preflight` (branch artifact and before-export present)

## Skip Conditions

None. This subroutine is the execute step of the offer-import route.

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |
| `offer_slug` | Handoff (`offers.yaml` entry) | Offer slug scoping the import |

## Process

### Step 1: Verify Preflight Artifacts

```
branch = Read({deliverable_dir}/analytics-apply-branch.json)
IF branch.decision != "offer-import":
  HALT: OFFER_IMPORT_BRANCH_INVALID: expected decision "offer-import", got {branch.decision}
IF branch.offer_slug != offer_slug:
  HALT: OFFER_IMPORT_SLUG_MISMATCH: branch offer_slug {branch.offer_slug} does not match {offer_slug}
FOR each of gtm-export-before.json, gtm-container-import.json:
  IF {deliverable_dir}/{file} does not exist:
    HALT: OFFER_IMPORT_EVIDENCE_MISSING: {file} not found; re-run offer-import-preflight first
```

### Step 2: Checkpoint — Operator Imports, Captures Evidence, Publishes

```
Emit checkpoint prompt:
  "In the Tag Manager web console, import {deliverable_dir}/gtm-container-import.json
   into the shared container using Merge with the overwrite-conflicting choice.
   Review the import preview: it must show no Deleted rows and no overwrite of a
   resource whose name belongs to another offer. Save a screenshot of the preview
   as {deliverable_dir}/gtm-import-preview.png, confirm the import, export the
   resulting container version as {deliverable_dir}/gtm-export-after.json, then
   publish the container."
STOP: wait for the operator to confirm the import, evidence, and publish.
```

On resume:

```
preview_path = "{deliverable_dir}/gtm-import-preview.png"
after_export_path = "{deliverable_dir}/gtm-export-after.json"
IF preview_path does not exist:
  HALT: OFFER_IMPORT_PREVIEW_MISSING: {preview_path} not found; re-run this subroutine after the operator saves the preview screenshot
IF after_export_path does not exist:
  HALT: OFFER_IMPORT_AFTER_MISSING: {after_export_path} not found; re-run this subroutine after the operator saves the after-export
Parse after_export_path as JSON
IF parse fails:
  HALT: OFFER_IMPORT_AFTER_INVALID: {after_export_path} is not valid JSON
Log: "Offer import evidence collected for {offer_slug}"
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `preview_path` | path | Path to `gtm-import-preview.png` |
| `after_export_path` | path | Path to `gtm-export-after.json` |
