---
name: validation/preflight
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Validate report inputs, DS compatibility, and output writability before rendering.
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
  - key: operator_ds_root
    type: path
    description: Operator design-system root directory.
  variants: []
---

# Subroutine: validation/preflight

## Purpose

Stop before rendering when the network inputs, operator DS, or output target are not ready.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- Foundation network config and ledger schemas
- Operator DS token and design-system files
- Output path

## Steps

1. Run `scripts/preflight.ts` with the handoff path.
2. Validate config and ledger against foundation schemas.
3. Verify operator DS files exist and token schema version is compatible.
4. Create and check the output directory.

## Outputs

- Preflight success evidence

## Halt Conditions

- `MISSING_INPUT`
- `INVALID_NETWORK_CONFIG`
- `INVALID_LEDGER`
- `OPERATOR_DS_MISSING`
- `OPERATOR_DS_TOKEN_VERSION_DRIFT`
- `OUTPUT_DIR_NOT_WRITABLE`
