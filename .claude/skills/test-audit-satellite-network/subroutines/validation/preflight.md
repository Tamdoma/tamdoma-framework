---
name: validation/preflight
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate audit inputs and peer tool state before audit work.
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants:
  - when:
      mode: per-site
    required:
    - key: site_root
      type: path
      description: Site artifact root; required only when mode is per-site.
---

# Subroutine: validation/preflight

## Purpose

Stop before audit work when required inputs, thresholds, or peer tools are not audit-ready.

## Inputs

- `handoff.inputs.*`
- `satellite-network-config.json`

## Steps

1. Run `scripts/preflight.ts` with the handoff path.
2. Resolve all files required by the selected mode.
3. Validate threshold calibration. `cross_site_content_overlap_threshold` resolves the legacy `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` marker to the shipped schema default; the other required thresholds still halt on the marker, and a missing or non-numeric value always halts.

## Outputs

- Preflight evidence in the execution log.

## Halt Conditions

- `MISSING_INPUTS`
- `THRESHOLDS_NOT_CALIBRATED`
- Tool-version mismatch halt codes
