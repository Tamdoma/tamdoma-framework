---
name: mapping/render-risk-register
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render static and render-time network risk entries.
---

# Subroutine: mapping/render-risk-register

## Purpose

Surface the framework risk register, including a render-time partial-render risk when any site fails to gather or render cleanly.

## Inputs

- Normalized network state
- `data/risk-register-defaults.json`

## Steps

1. Run `scripts/render-risk-register.ts` with the handoff path.
2. Gather normalized state through the shared prep path.
3. Render static rule entries.
4. Append `partial_render_active` when partial-render evidence exists.

## Outputs

- Risk-register HTML fragment

## Halt Conditions

- Structured halt codes from state gathering
- `RULES_VERSION_DRIFT`
