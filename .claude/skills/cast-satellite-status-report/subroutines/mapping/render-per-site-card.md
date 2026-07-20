---
name: mapping/render-per-site-card
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Render expandable per-site detail cards with partial-render fallback cards.
---

# Subroutine: mapping/render-per-site-card

## Purpose

Give operators per-site persona, deploy, audit, drip, and next-action detail while preserving fail-loud behavior for unknown renderer errors.

## Inputs

- Normalized network state
- `partial_render.sites[]`

## Steps

1. Run `scripts/render-per-site-card.ts` with the handoff path.
2. Gather normalized state through the shared prep path.
3. Emit fallback cards for gather-layer partials and recognized render malformity.
4. Let unrecognized exceptions propagate.

## Outputs

- Per-site cards HTML fragment

## Halt Conditions

- Structured halt codes from state gathering
- Unrecognized renderer exceptions
