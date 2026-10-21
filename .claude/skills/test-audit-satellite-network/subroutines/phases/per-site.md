---
name: phases/per-site
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Run the per-site audit phase.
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

# Subroutine: phases/per-site

## Purpose

Run every per-site Quality Gate and write deterministic site audit artifacts.

## Inputs

- `handoff.inputs.site_root`
- `handoff.inputs.network_config_path`
- `handoff.outputs.site_audit_dir`
- `handoff.outputs.log_path`

## Steps

1. Run `scripts/run-per-site.ts` with the handoff path.
2. Execute preflight, the eleven validation checks, artifact writing, and post-audit validation in one deterministic process.
3. Halt on the first failing check and write the failure code to the execution log.

## Outputs

- `08-audit/audit-report.md`
- `08-audit/deploy-readiness.json`
- `08-audit/per-site-comparison-payload.json`
- `handoff.outputs.log_path`

## Halt Conditions

- `INVALID_HANDOFF`
- `MISSING_INPUTS`
- `FAVICON_RECORD_MISMATCH` — the favicon record, redrawn PNG or linked bytes disagree
- `ICON_LINK_TARGET_MISSING` — a recordless site's local `rel=icon` href resolves outside dist or to no file
- Any per-site Quality Gate halt code
