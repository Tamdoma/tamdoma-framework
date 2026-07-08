---
name: "phases/build-identity"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R4 resonance identity audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing manifesto.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/identity.md"
    description: "R4 resonance identity audit part for the client audit run."
outputs:
  - key: "identity_path"
    type: "path"
    description: "Written R4 identity audit part."
---

# Subroutine: phases/build-identity

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/persuasion-doctrine/resonance-model.md`
- `../_shared/libraries/ocean/ocean.md`
- `../_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `manifesto.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, `resonance-model.md`, `ocean.md`, and `three-brain-blueprint.md`.
3. Build identity findings for brand-audience fit, personality signals, brain-ordering alignment, and the brand-side WHO answer — checking the identity holds one primary archetype rather than a blend (Mark & Pearson, *The Hero and the Outlaw*, 2001), distinctive assets are judged on uniqueness and fame with the audience (Romaniuk, *Building Distinctive Brand Assets*, 2018), and any WHO answer remains falsifiable against the audience-side `social brain / Personal Trust / WHO` layer.
4. Write `identity.md` under `run_path`.
5. Log handoff readiness for the R4 worldview checkpoint and `nurture`.

## Verification

- [ ] `identity.md` exists under the client run path.
- [ ] OCEAN and brain-ordering observations are kept distinct.
- [ ] Any brand-side WHO answer is checked against the audience-side Personal Trust layer.
- [ ] The output is ready for the R4 checkpoint.
