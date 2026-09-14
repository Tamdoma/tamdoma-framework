---
name: validation/check-cross-site-content-overlap-deferred
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Emit per-site content shingle payload data.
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

# Subroutine: validation/check-cross-site-content-overlap-deferred

## Purpose

Write deterministic per-page content shingles for later network pairwise comparison.

## Inputs

- `07-build/dist/**/*.html`
- `persona.json`

## Steps

1. Run `scripts/check-cross-site-content-overlap-deferred.ts` with the handoff path.
2. Normalize page text into five-word shingles.
3. Suppress site-invariant shingles and emit sorted fingerprint arrays into the per-site payload.

## Outputs

- `per-site-comparison-payload.json` content shingle entries.

## Halt Conditions

- Standard per-site input halt codes.
