---
name: apply/offer-import-preflight
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Records the offer-import branch decision, collects the operator-saved
  before-export of the shared container, prepares the plan import inputs,
  and serializes the offer import.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory receiving analytics-apply-branch.json, the before-export, and the serialized import"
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
  - key: plan_backup_path
    type: string
    description: "Path to gtm-desired-state.plan.json (original plan output backup)"
  - key: import_path
    type: string
    description: "Path to the serialized gtm-container-import.json"
---

# Offer Import Preflight

## Purpose

Records the `offer-import` branch decision for a landing offer, collects the
operator-saved before-export of the shared container, prepares the plan import
inputs, and serializes the offer import against that before-export. Everything on this route
happens through files and operator checkpoints: no `outputs.json` is written
here, and nothing produced here satisfies the apply-elected shape of the
`analytics-apply-output` gate.

## When to Use

- Landing blueprint `analytics-apply-preflight` phase, route `offer-import-preflight`
- Before `apply/offer-import`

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

### Step 4: Prepare the Offer Import Inputs

```
Run: node scripts/prepare-offer-import.js --deliverable-dir {deliverable_dir} --offer-slug {offer_slug} --integrations /.spec/shared/business/integrations/google-analytics.yaml
```

The preparation backs up the plan output to `gtm-desired-state.plan.json` only
if absent, then writes the prepared `gtm-desired-state.json` in place with
`measurement_id` and `_metadata.import_requirements`. It halts
`OFFER_IMPORT_MISSING_MEASUREMENT`, `OFFER_IMPORT_MISSING_PUBLIC_ID`, or
`OFFER_IMPORT_MISSING_CLARITY` (naming the `--clarity-project-id` operator action).

```
plan_backup_path = "{deliverable_dir}/gtm-desired-state.plan.json"
IF prepare exit status != 0:
  HALT: OFFER_IMPORT_PREPARE_FAILED: {prepare findings}; fix the inputs, then re-run this subroutine
Log: "Offer import inputs prepared: {deliverable_dir}/gtm-desired-state.json (backup {plan_backup_path})"
```

### Step 5: Serialize the Offer Import

```
Run: node scripts/serialize-gtm-import.js --desired-state {deliverable_dir}/gtm-desired-state.json --output {deliverable_dir}/gtm-container-import.json --offer-slug {offer_slug} --before-export {deliverable_dir}/gtm-export-before.json
```

The serializer reads the prepared state, allocates per-kind IDs after the
before-export max, drops unchanged shared resources, and resolves offer
references against the emitted set plus retained before-export shared resources.

```
import_path = "{deliverable_dir}/gtm-container-import.json"
IF serializer exit status != 0:
  HALT: OFFER_IMPORT_SERIALIZE_FAILED: {serializer findings}; fix the desired state or before-export, then re-run this subroutine
Log: "Offer import serialized: {import_path}"
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `branch_artifact_path` | path | Path to `analytics-apply-branch.json` (decision `offer-import`) |
| `before_export_path` | path | Path to `gtm-export-before.json` |
| `plan_backup_path` | path | Path to `gtm-desired-state.plan.json` |
| `import_path` | path | Path to `gtm-container-import.json` |
