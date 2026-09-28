---
name: validation/check-link-payload
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate configured client link placements.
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

# Subroutine: validation/check-link-payload

## Purpose

Confirm the built site contains the configured client-link placements.

## Inputs

- `04-content/link-plan.json`
- `04-content/refusals.json`
- `07-build/dist/**/*.html`
- `satellite-network-config.json`

## Steps

1. Run `scripts/check-link-payload.ts` with the handoff path.
2. Count expected body and footer client links.
3. Excuse an absent placement when `04-content/refusals.json` holds a refusal for that page and target URL.
4. Halt when any configured placement is absent without a matching refusal.

## Outputs

- Check evidence in `deploy-readiness.json`.

## Halt Conditions

- `CLIENT_LINK_PAYLOAD_MISSING`
- `MISSING_INPUTS`
