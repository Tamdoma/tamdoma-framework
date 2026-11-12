---
name: mapping/render-site-table
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render the one-row-per-site status table.
---

# Subroutine: mapping/render-site-table

## Purpose

Provide a scannable network table for site state, domain, hosting account, audit, halt, and next-action fields. The Account column shows `label (account_id)` for purchase-set members and deployed sites, the pick-halt code and message on a listed assignment halt, the ledger or override label, or "no purchase planned".

## Inputs

- Normalized network state

## Steps

1. Run `scripts/render-site-table.ts` with the handoff path.
2. Gather normalized state through the shared prep path.
3. Render each site row with escaped text and safe URL handling.

## Outputs

- Site-table HTML fragment

## Halt Conditions

- Structured halt codes from state gathering
