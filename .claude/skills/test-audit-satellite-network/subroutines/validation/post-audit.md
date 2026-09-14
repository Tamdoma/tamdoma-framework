---
name: validation/post-audit
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Verify audit outputs after checks run.
inputs:
  required: []
  optional:
  - key: network_root
    type: path
    description: Satellite network root directory.
  - key: ledger_path
    type: path
    description: Network ledger JSON path.
  variants:
  - when:
      mode: per-site
    required:
    - key: site_root
      type: path
      description: Site root required when mode is per-site
---

# Subroutine: validation/post-audit

## Purpose

Validate emitted artifacts and ledger compatibility after audit work finishes.

## Inputs

- Audit output paths
- `ledger.schema.json`
- Artifact schemas under `data/`

## Steps

1. Run `scripts/post-audit.ts` with the handoff path.
2. Validate readiness and comparison JSON shapes.
3. Validate audit ledger encoding against the live ledger schema.

## Outputs

- Post-audit verification evidence in the execution log.

## Halt Conditions

- `AUDIT_OUTPUT_INVALID`
- `LEDGER_AUDIT_EVENT_INVALID`
