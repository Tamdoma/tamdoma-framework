---
name: validation/network-design-system-uniqueness
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate design system uniqueness across sites.
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/network-design-system-uniqueness

## Purpose

Confirm every site in the network uses a distinct design system slug.

## Inputs

- Per-site comparison payloads
- `design_system_slug`

## Steps

1. Run `scripts/network-design-system-uniqueness.ts` with the handoff path.
2. Read each payload's design system slug.
3. Halt on any duplicate slug.

## Outputs

- Design-system uniqueness evidence in `network-comparison.json`.

## Halt Conditions

- `DESIGN_SYSTEM_NOT_UNIQUE`
