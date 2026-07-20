---
name: validation/preflight
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate audit inputs and peer tool state before audit work.
---

# Subroutine: validation/preflight

## Purpose

Stop before audit work when required inputs, thresholds, embedding fixtures, or peer tools are not audit-ready.

## Inputs

- `handoff.inputs.*`
- `satellite-network-config.json`
- `data/embedding-fixture.json`

## Steps

1. Run `scripts/preflight.ts` with the handoff path.
2. Resolve all files required by the selected mode.
3. Validate threshold calibration and embedding fixture availability.

## Outputs

- Preflight evidence in the execution log.

## Halt Conditions

- `MISSING_INPUTS`
- `THRESHOLDS_NOT_CALIBRATED`
- `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`
- Tool-version mismatch halt codes
