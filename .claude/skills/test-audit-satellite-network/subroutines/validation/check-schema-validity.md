---
name: validation/check-schema-validity
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate JSON-LD parse and persona consistency.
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

# Subroutine: validation/check-schema-validity

## Purpose

Confirm structured data parses and matches the site persona and type.

## Inputs

- `07-build/dist/**/*.html`
- `01-persona/persona.json`

## Steps

1. Run `scripts/check-schema-validity.ts` with the handoff path.
2. Parse JSON-LD blocks.
3. Halt when schema payload contradicts the persona or site type.

## Outputs

- Structured-data evidence in the audit report.

## Halt Conditions

- `SCHEMA_VALIDITY_FAILED`
- `MISSING_INPUTS`
