---
name: "phases/build-reach"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R1 reach audit part from the verified substrate and ranking/conversion method.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing substrate.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/reach.md"
    description: "R1 reach audit part for the client audit run."
outputs:
  - key: "reach_path"
    type: "path"
    description: "Written R1 reach audit part."
---

# Subroutine: phases/build-reach

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/seo-conversion-manual.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `substrate.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `seo-conversion-manual.md`.
3. Read `diffusion-curve.md` when present in `run_path`: its gated curve bands and per-market unified approach steer locale sequencing and channel ordering. When the part is absent or its bundle is demoted, fall back to the substrate's directional `diffusion_category_stage`/`diffusion_offer_stage` fields.
4. Build the reach audit part with ranked demand, Bullseye-ordered channels (Weinberg & Mares, *Traction*, 2015), sized segments with labeled estimates (Kotler & Keller, *Marketing Management*, 2016), audience entry points, and conversion implications.
5. Write `reach.md` under `run_path`.
6. Log handoff readiness for `relevance`.

## Verification

- [ ] `reach.md` exists under the client run path.
- [ ] Reach findings trace back to substrate and keyword evidence.
- [ ] The output does not skip the R1 commitment gate evidence.
