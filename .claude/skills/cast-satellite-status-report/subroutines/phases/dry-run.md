---
name: phases/dry-run
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render the status report without writing STATUS.html.
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: phases/dry-run

## Purpose

Produce the same self-contained HTML as per-network mode without changing files.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- `handoff.inputs.network_id`
- `handoff.inputs.network_root`
- Operator DS files

## Steps

1. Run `scripts/run-dry-run.ts` with the handoff path.
2. Preflight required inputs and DS compatibility.
3. Gather normalized state, render fragments, assemble HTML, and validate the result.
4. Return the rendered HTML string.

## Outputs

- Rendered HTML on stdout

## Halt Conditions

- Structured halt codes emitted by preflight, gather, assemble, or post-render
