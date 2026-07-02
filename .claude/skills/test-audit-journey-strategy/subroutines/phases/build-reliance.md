---
name: "phases/build-reliance"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R6 reliance audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing crm.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/reliance.md"
    description: "R6 reliance audit part for the client audit run."
outputs:
  - key: "reliance_path"
    type: "path"
    description: "Written R6 reliance audit part."
---

# Subroutine: phases/build-reliance

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `crm.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `three-brain-blueprint.md`.
3. Build reliance findings for proof, trust, decision confidence, and brain-layer sequencing — checking default-positioning proof leads with what similar others already do (Cialdini, *Influence*, 1984) and trust evidence is independently verifiable, not brand self-claims (Edelman, *Trust Barometer*, 2024).
4. Write `reliance.md` under `run_path`.
5. Log handoff readiness for `reality-pr`.

## Verification

- [ ] `reliance.md` exists under the client run path.
- [ ] Trust and proof claims are evidence-bound.
- [ ] The output does not conflate reliance with reality proof.
