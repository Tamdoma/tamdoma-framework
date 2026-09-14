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
3. Validate threshold calibration.

## Outputs

- Preflight evidence in the execution log.

## Halt Conditions

- `MISSING_INPUTS`
- `THRESHOLDS_NOT_CALIBRATED`
- Tool-version mismatch halt codes
