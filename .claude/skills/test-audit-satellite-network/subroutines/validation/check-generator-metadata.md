---
name: validation/check-generator-metadata
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate generator metadata absence.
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

# Subroutine: validation/check-generator-metadata

## Purpose

Ensure built HTML does not expose generator metadata.

## Inputs

- `07-build/dist/**/*.html`
- `07-build/anonymizer-summary.json`

## Steps

1. Run `scripts/check-generator-metadata.ts` with the handoff path.
2. Check anonymizer summary.
3. Cross-check built HTML for generator meta tags.

## Outputs

- Generator-metadata evidence in the audit report.

## Halt Conditions

- `GENERATOR_METADATA_PRESENT`
- `MISSING_INPUTS`
