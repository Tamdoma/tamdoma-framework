---
name: validation/check-dom-uniqueness-deferred
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Emit per-site DOM structural payload data.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-dom-uniqueness-deferred

## Purpose

Write deterministic DOM structural digests for later network pairwise comparison.

## Inputs

- `07-build/dist/**/*.html`
- Build record per contract: `07-build/anonymizer-summary.json` (legacy contract) or `07-build/build-record.json` (renderer contract)

## Steps

1. Run `scripts/check-dom-uniqueness-deferred.ts` with the handoff path.
2. Hash tag names, class-list shape, and nesting depth.
3. Emit structural digests into the per-site payload.

## Outputs

- `per-site-comparison-payload.json` structural entries.

## Halt Conditions

- `DOM_DIGEST_FAILED`
- `MISSING_INPUTS`
