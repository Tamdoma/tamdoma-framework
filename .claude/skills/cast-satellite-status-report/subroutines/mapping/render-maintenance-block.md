---
name: mapping/render-maintenance-block
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render the network maintenance summary block.
---

# Subroutine: mapping/render-maintenance-block

## Purpose

Summarize maintenance posture and drip cadence signals for the network.

## Inputs

- Normalized network state

## Steps

1. Run `scripts/render-maintenance-block.ts` with the handoff path.
2. Gather normalized state through the shared prep path.
3. Render maintenance counts and action summaries.

## Outputs

- Maintenance HTML fragment

## Halt Conditions

- Structured halt codes from state gathering
