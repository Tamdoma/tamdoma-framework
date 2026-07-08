---
name: "phases/build-manifesto"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R4 resonance manifesto audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing relatability.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/manifesto.md"
    description: "R4 resonance manifesto audit part for the client audit run."
outputs:
  - key: "manifesto_path"
    type: "path"
    description: "Written R4 manifesto audit part."
---

# Subroutine: phases/build-manifesto

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/persuasion-doctrine/resonance-model.md`
- `../_shared/libraries/copywriting/joanna-wiebe-methodology.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `relatability.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, `resonance-model.md`, and `joanna-wiebe-methodology.md`.
3. Build manifesto findings for belief, differentiation, resonance, and conversion copy discipline — checking the manifesto leads with why the brand exists before what it sells (Sinek, *Start with Why*, 2009).
4. Write `manifesto.md` under `run_path`.
5. Log handoff readiness for `identity`.

## Verification

- [ ] `manifesto.md` exists under the client run path.
- [ ] Manifesto claims trace to substrate and relatability evidence.
- [ ] Copywriting recommendations do not invent unsupported voice-of-customer proof.
