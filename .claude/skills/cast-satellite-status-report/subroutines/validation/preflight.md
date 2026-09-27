---
name: validation/preflight
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Validate report inputs and output writability before rendering.
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional:
  - key: ledger_path
    type: path
    description: Network ledger JSON path.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  variants: []
---

# Subroutine: validation/preflight

## Purpose

Stop before rendering when the network inputs or output target are not ready.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- Foundation network config and ledger schemas
- Output path

## Steps

1. Run `scripts/preflight.ts` with the handoff path.
2. Validate config and ledger against foundation schemas.
3. Create and check the output directory.

## Outputs

- Preflight success evidence

## Halt Conditions

- `MISSING_INPUT`
- `INVALID_NETWORK_CONFIG`
- `INVALID_LEDGER`
- `OUTPUT_DIR_NOT_WRITABLE`
