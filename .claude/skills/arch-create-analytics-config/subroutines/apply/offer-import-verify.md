---
name: apply/offer-import-verify
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Runs the offer-import-verify gate over the operator import evidence,
  reports the diff result, and runs the live tracking check.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory holding the branch artifact, operator evidence, and tracking output"
outputs:
  - key: verify_path
    type: string
    description: "Path to offer-import-verify.json written by the gate"
  - key: tracking_path
    type: string
    description: "Path to offer-tracking.json written by the tracking check"
---

# Offer Import Verify

## Purpose

Runs the `offer-import-verify` gate over the before-export, import file,
after-export, and preview screenshot collected by the earlier checkpoints,
then runs the live tracking check. Passes only when the after-export equals
the before-export plus exactly the planned import-file resources for this
offer and the tracking check passes.

## When to Use

- Landing blueprint `analytics-apply-verify` phase, route `offer-import-verify`
- After `apply/offer-import` (preview screenshot and after-export present)

## Skip Conditions

None. This subroutine is the verify step of the offer-import route.

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |

## Process

### Step 1: Run the Gate

```
Run: node scripts/verify-offer-import.js --deliverable-dir {deliverable_dir}
```

The gate reads `offer_slug` from `analytics-apply-branch.json`, requires
`gtm-export-before.json`, `gtm-container-import.json`,
`gtm-export-after.json`, and `gtm-import-preview.png`, diffs before against
after, and writes `offer-import-verify.json`.

### Step 2: Run the Tracking Check

```
Run: bun scripts/verify-offer-tracking.ts --base-url {live_url} --offers-yaml {offers_yaml} --desired-state-dir {analytics_config_dir} --analytics-config {analytics_config_yaml} --out {deliverable_dir}/offer-tracking
```

The checker visits the live offer routes with the offers list, expected events
from the desired states, and consent mode from the analytics config, recording
aborted collect requests under `{deliverable_dir}/offer-tracking` with
`offer-tracking.json`. Live values come from project context: `{live_url}` is
the published site URL, `{offers_yaml}` the offers list, `{analytics_config_dir}`
the desired-state directory, and `{analytics_config_yaml}` the analytics config.

```
tracking_path = "{deliverable_dir}/offer-tracking/offer-tracking.json"
IF tracking exit status != 0:
  HALT: OFFER_TRACKING_FAILED: {tracking findings}; fix live tracking or consent, then re-run this subroutine
Log: "offer tracking passed: {tracking_path}"
```

### Step 3: Report the Result

```
verify_path = "{deliverable_dir}/offer-import-verify.json"
IF gate exit status != 0:
  HALT: OFFER_IMPORT_VERIFY_FAILED: {gate findings}; fix the container or re-run the import checkpoints, then re-run this subroutine
Log: "offer-import-verify passed"
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `verify_path` | path | Path to `offer-import-verify.json` |
| `tracking_path` | path | Path to `offer-tracking.json` |
