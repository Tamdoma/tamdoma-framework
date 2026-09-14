---
name: prep/gather-network-state
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Normalize ledger, config, per-site artifacts, and risk defaults into report state.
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

# Subroutine: prep/gather-network-state

## Purpose

Build the schema-validated network state consumed by every renderer block.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- Foundation network config and ledger
- Per-site persona, deploy, audit, and drip artifacts
- `data/risk-register-defaults.json`

## Steps

1. Run `scripts/gather-network-state.ts` with the handoff path.
2. Read config and ledger from resolved paths.
3. Read per-site artifacts, adding typed partial-render entries for recognized artifact failures.
4. Attach risk defaults and validate the final state against `data/network-state.schema.json`.

## Outputs

- Normalized JSON network state

## Halt Conditions

- `MISSING_INPUT`
- `RULES_VERSION_DRIFT`
- `NETWORK_STATE_MODEL_VERSION_DRIFT`
- Unrecognized runtime exceptions
