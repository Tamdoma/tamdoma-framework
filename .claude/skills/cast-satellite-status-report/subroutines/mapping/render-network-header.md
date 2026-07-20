---
name: mapping/render-network-header
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render the network summary header block.
---

# Subroutine: mapping/render-network-header

## Purpose

Show the operator the network identity, state, package, geography, generated time, and partial-render count.

## Inputs

- Normalized network state

## Steps

1. Run `scripts/render-network-header.ts` with the handoff path.
2. Gather normalized state through the shared prep path.
3. Render the header fragment with escaped operator-controlled fields.

## Outputs

- Header HTML fragment

## Halt Conditions

- Structured halt codes from state gathering
