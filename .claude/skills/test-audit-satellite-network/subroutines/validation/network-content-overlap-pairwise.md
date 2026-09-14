---
name: validation/network-content-overlap-pairwise
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Compare content overlap across sites.
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/network-content-overlap-pairwise

## Purpose

Block a network when two sites exceed the configured content-overlap threshold.

## Inputs

- Per-site comparison payloads
- `cross_site_content_overlap_threshold`

## Steps

1. Run `scripts/network-content-overlap-pairwise.ts` with the handoff path.
2. Reject payloads with a stale schema version and re-verify source artifact hashes.
3. Compute maximum pairwise shingle containment.

## Outputs

- Content-overlap pairwise decisions in `network-comparison.json`.

## Halt Conditions

- `PAYLOAD_SCHEMA_VERSION_MISMATCH`
- `STALE_PAYLOAD_DETECTED`
