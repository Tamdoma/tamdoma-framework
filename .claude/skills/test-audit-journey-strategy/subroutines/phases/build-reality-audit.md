---
name: "phases/build-reality-audit"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R7 category reality audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing reality-pr.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/reality-audit.md"
    description: "R7 category reality audit part for the client audit run."
outputs:
  - key: "reality_audit_path"
    type: "path"
    description: "Written R7 reality category audit part."
---

# Subroutine: phases/build-reality-audit

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `reality-pr.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `digital-pr-proof-ledger.md`.
3. Read `diffusion-curve.md` when present in `run_path`: the category-reality claim is sized to the measured category band (a pre-chasm category cannot claim standard-of-category reality yet; the proof ledger targets the crossing instead). When the part is absent or its bundle is demoted, fall back to the substrate's directional `diffusion_*` fields.
4. Build category-reality findings for proof ledger strength, public evidence, and reality gaps — checking the category claim frames the problem before the solution (Ramadan, Peterson, Lochhead & Maney, *Play Bigger*, 2016).
5. Write `reality-audit.md` under `run_path`.
6. Log handoff readiness for the R7 category checkpoint and `report`.

## Verification

- [ ] `reality-audit.md` exists under the client run path.
- [ ] Proof ledger claims are distinguishable from PR-angle suggestions.
- [ ] The output is ready for the R7 checkpoint.
