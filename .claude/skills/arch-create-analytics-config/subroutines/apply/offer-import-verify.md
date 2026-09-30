---
name: apply/offer-import-verify
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Runs the offer-import-verify gate over the operator import evidence and
  reports the diff result.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory holding the branch artifact and operator evidence"
outputs:
  - key: verify_path
    type: string
    description: "Path to offer-import-verify.json written by the gate"
---

# Offer Import Verify

## Purpose

Runs the `offer-import-verify` gate over the before-export, import file,
after-export, and preview screenshot collected by the earlier checkpoints.
Passes only when the after-export equals the before-export plus exactly the
planned import-file resources for this offer.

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

### Step 2: Report the Result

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
