---
name: validation/check-reachability
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Check rendered same-origin reachability from the homepage.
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

# Subroutine: validation/check-reachability

## Purpose

Run the shared rendered-reachability rule over the built site.

## Inputs

- `03-ia/sitemap.json`
- `07-build/dist/**/*.html`
- `07-build/build-record.json`
- `satellite-network-config.json`
- The handoff's `ledger_path`.

## Steps

1. Run `scripts/check-reachability.ts` with the handoff path.
2. Read the check details for `site_id`, `routes_checked` and `unreached`.
3. Halt on an unreached route and retain the route names in the execution log.

## Outputs

- Check evidence in `deploy-readiness.json` when run by the per-site audit.

## Halt Conditions

- `UNREACHED_PAGE`
- `MISSING_INPUTS`
- Build-record contract errors naming the missing or invalid field.
