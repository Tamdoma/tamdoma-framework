---
name: "phases/build-relevance"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R2 relevance and information-architecture audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing reach.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/relevance.md"
    description: "R2 relevance and information-architecture audit part for the client audit run."
outputs:
  - key: "relevance_path"
    type: "path"
    description: "Written R2 relevance audit part."
---

# Subroutine: phases/build-relevance

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/usability-readability.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `reach.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `usability-readability.md`.
3. Read `diffusion-curve.md` when present in `run_path`: message depth and proof weighting follow where each market's band sits (pre-chasm bands lean replacement framing; post-chasm bands lean proof/price framing). When the part is absent or its bundle is demoted, fall back to the substrate's directional `diffusion_*` fields.
4. Build relevance findings for information structure, scannability, comprehension, and task fit — checking that positioning names the real competitive alternative, never a strawman (Dunford, *Obviously Awesome*, 2019), and that navigation labels are self-evident in customer vocabulary (Krug, *Don't Make Me Think*, 2000).
5. Write `relevance.md` under `run_path`.
6. Log handoff readiness for `relatability`.

## Verification

- [ ] `relevance.md` exists under the client run path.
- [ ] Information-architecture findings are grounded in reach and substrate evidence.
- [ ] Readability/usability claims cite the mapped method library.
