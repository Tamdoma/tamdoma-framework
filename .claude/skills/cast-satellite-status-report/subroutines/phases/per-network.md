---
name: phases/per-network
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render and write the canonical network STATUS.html report.
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: phases/per-network

## Purpose

Run the full status-report pipeline for one network and write the output atomically.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- `handoff.inputs.network_id`
- `handoff.inputs.network_root`
- Optional output and log paths

## Steps

1. Run `scripts/run-per-network.ts` with the handoff path.
2. Preflight config, ledger, DS tokens, and output writability.
3. Gather normalized state, render fragments, assemble HTML, validate HTML, and write atomically.
4. Return the write result and log path.

## Outputs

- `seo/satellite-network/<network_id>/STATUS.html`
- Optional status-report execution log

## Halt Conditions

- Structured halt codes emitted by preflight, gather, assemble, post-render, or atomic-write
