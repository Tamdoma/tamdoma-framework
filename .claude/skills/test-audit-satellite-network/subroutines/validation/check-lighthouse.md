---
name: validation/check-lighthouse
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate Lighthouse page-kind sample floors.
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

# Subroutine: validation/check-lighthouse

## Purpose

Confirm every sampled page meets configured Lighthouse category floors.

## Inputs

- `05-design-system/layout-plan.json`
- `07-build/dist/**/*.html`
- `lighthouse_floors`
- `lighthouse_sample_size_per_site`

## Steps

1. Run `scripts/check-lighthouse.ts` with the handoff path.
2. Select home, one page per page kind, and deterministic extras.
3. Use recorded Lighthouse JSON in test mode or real Lighthouse in integration mode.

## Outputs

- Lighthouse sample evidence in the audit report.

## Halt Conditions

- `LIGHTHOUSE_SAMPLE_TOO_SMALL`
- `LIGHTHOUSE_SAMPLE_DRIFT`
- `LIGHTHOUSE_VERSION_MISMATCH`
- `LIGHTHOUSE_RUN_FAILED`
