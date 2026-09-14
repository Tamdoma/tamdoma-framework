---
name: validation/check-dilutor-liveness
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate dilutor URLs are live.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-dilutor-liveness

## Purpose

Confirm every authority dilutor URL returns an acceptable live page.

## Inputs

- `04-content/dilutors.json`
- `dilutor_liveness_concurrency`

## Steps

1. Run `scripts/check-dilutor-liveness.ts` with the handoff path.
2. Visit every configured dilutor URL.
3. Halt on any dead URL or browser-core connection loss.

## Outputs

- Per-URL evidence in the audit report.

## Halt Conditions

- `DILUTOR_LIVENESS_FAILED`
- `BROWSER_CORE_CONNECTION_LOST`
