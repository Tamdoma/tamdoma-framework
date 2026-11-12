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
3. Derive the network's planned purchase set once through `plannedPurchaseSites(ledger, config)` (the same derivation the gate's approval records). Purchase-set members show planned domain plus `label (account_id)`; other sites show the ledger `cf_hosting_label`, else their `per_site_overrides` label, else "no purchase planned". A listed pick halt (`PURCHASE_ACCOUNT_UNASSIGNED`, `EMPTY_HOSTING_POOL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, `STICKY_REQUIRES_LABEL`) renders its code and message in each member's account cell and warnings instead of failing; any other error propagates.
4. Read per-site artifacts, adding typed partial-render entries for recognized artifact failures. The deploy log validates against `dev-cf-pages-deploy/data/deploy-log.schema.json` (the deploy step's own contract) and reads `_deployment_id`, `cf_hosting_label`, `cf_account_id`, `live_url`.
5. A site is halted when its ledger row carries `halt_reason`, or when the latest phase-log entry covering it for some phase is `failed`. An entry covers a site when it names the site or is a `site_id: null` `completed` entry; a `site_id: null` `failed` entry covers no site.
6. Attach risk defaults and validate the final state against `data/network-state.schema.json`.

## Outputs

- Normalized JSON network state

## Halt Conditions

- `MISSING_INPUT`
- `RULES_VERSION_DRIFT`
- `NETWORK_STATE_MODEL_VERSION_DRIFT`
- Unrecognized runtime exceptions
