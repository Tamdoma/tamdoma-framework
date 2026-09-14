---
name: validation/network-url-slug-jaccard
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Compare URL slug set overlap across sites.
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/network-url-slug-jaccard

## Purpose

Halt a network when two sites share too many URL slug tokens.

## Inputs

- Per-site comparison payloads
- `url_slug_jaccard_threshold`

## Steps

1. Run `scripts/network-url-slug-jaccard.ts` with the handoff path.
2. Compute Jaccard overlap for every site pair.
3. Record failed pairs.

## Outputs

- Jaccard pairwise decisions in `network-comparison.json`.

## Halt Conditions

- `URL_SLUG_JACCARD_TOO_HIGH`
- `STALE_PAYLOAD_DETECTED`
