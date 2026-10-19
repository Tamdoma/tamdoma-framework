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
4. Resolve the threshold: an explicit number is used as configured; the legacy `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` marker resolves to the shipped schema default (`0.3`); missing or non-numeric values halt `THRESHOLDS_NOT_CALIBRATED`.

## Outputs

- Content-overlap pairwise decisions in `network-comparison.json`, each row recording `threshold`, `threshold_source` (`config` or `schema_default`) and, for the default policy, `threshold_source_version` carrying the config schema's `_schema_version`.

## Halt Conditions

- `PAYLOAD_SCHEMA_VERSION_MISMATCH`
- `STALE_PAYLOAD_DETECTED`
- `THRESHOLDS_NOT_CALIBRATED`
