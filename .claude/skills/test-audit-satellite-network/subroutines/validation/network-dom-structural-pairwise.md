---
name: validation/network-dom-structural-pairwise
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Compare structural digests across sites.
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/network-dom-structural-pairwise

## Purpose

Halt a network when two sites share too much DOM structure.

## Inputs

- Per-site comparison payloads
- `dom_structural_similarity_threshold`

## Steps

1. Run `scripts/network-dom-structural-pairwise.ts` with the handoff path.
2. Compare structural digest similarity.
3. Record failed pairs.

## Outputs

- Structural pairwise decisions in `network-comparison.json`.

## Halt Conditions

- `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH`
- `STALE_PAYLOAD_DETECTED`
