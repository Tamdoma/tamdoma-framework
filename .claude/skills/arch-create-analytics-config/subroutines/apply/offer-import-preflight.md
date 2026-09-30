---
name: apply/offer-import-preflight
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Records the offer-import branch decision and collects the operator-saved
  before-export of the shared container.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory receiving analytics-apply-branch.json and the before-export"
    - key: offer_slug
      type: string
      description: "Offer slug scoping the import (kebab-case, matches offers.yaml)"
  optional:
    - key: gtm_container_public_id
      type: string
      description: "Public ID of the shared container the operator exports"
outputs:
  - key: branch_artifact_path
    type: string
    description: "Path to analytics-apply-branch.json with decision offer-import"
  - key: before_export_path
    type: string
    description: "Path to the operator-saved gtm-export-before.json"
---

# Offer Import Preflight

## Purpose

Records the `offer-import` branch decision for a landing offer and collects the
operator-saved before-export of the shared container. Everything on this route
happens through files and operator checkpoints: no `outputs.json` is written
here, and nothing produced here satisfies the apply-elected shape of the
`analytics-apply-output` gate.

## When to Use

- Landing blueprint `analytics-apply-preflight` phase, route `offer-import-preflight`
- Before `apply/offer-import`
- The deliverable directory already holds `gtm-container-import.json` for this offer

## Skip Conditions

```
IF mode == "plan":
  Log: "Skipping offer-import preflight (plan mode)"
  RETURN: branch_artifact_path = null
```

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |
| `offer_slug` | Handoff (`offers.yaml` entry) | Offer slug scoping the import |
| `gtm_container_public_id` | Handoff integrations | Shared container public ID (optional) |

## Process

### Step 1: Resolve the Offer Slug

```
IF offer_slug is missing or blank:
  HALT: OFFER_SLUG_MISSING: offer-import-preflight requires offer_slug (kebab-case, matching offers.yaml)
```

### Step 2: Write the Branch Artifact

Always write the branch artifact. It is the gate's source of truth and must
exist even though `outputs.json` never exists on this route.

```
branch_artifact_path = "{deliverable_dir}/analytics-apply-branch.json"
Write(branch_artifact_path):
{
  "$schema": "analytics-apply-branch-v1",
  "decision": "offer-import",
  "mode": "apply",
  "offer_slug": offer_slug,
  "existing_targets": {
    "gtm_container_public_id": gtm_container_public_id OR null,
    "ga4_measurement_id": null,
    "ga4_property_id": null
  },
  "plan_only_continue": false
}
Log: "Branch artifact written: {branch_artifact_path} (decision=offer-import, offer_slug={offer_slug})"
```

### Step 3: Checkpoint — Operator Saves the Before-Export

```
Emit checkpoint prompt:
  "In the Tag Manager web console, open container {gtm_container_public_id OR "the shared container"},
   export the current container version, and save it as {deliverable_dir}/gtm-export-before.json."
STOP: wait for the operator to confirm the file is saved.
```

On resume:

```
before_export_path = "{deliverable_dir}/gtm-export-before.json"
IF before_export_path does not exist:
  HALT: OFFER_IMPORT_BEFORE_MISSING: {before_export_path} not found; re-run this subroutine after the operator saves the before-export
Parse before_export_path as JSON
IF parse fails:
  HALT: OFFER_IMPORT_BEFORE_INVALID: {before_export_path} is not valid JSON
Log: "Before-export collected: {before_export_path}"
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `branch_artifact_path` | path | Path to `analytics-apply-branch.json` (decision `offer-import`) |
| `before_export_path` | path | Path to `gtm-export-before.json` |
