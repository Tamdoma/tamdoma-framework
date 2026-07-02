---
name: "phases/build-relatability"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R3 relatability audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing relevance.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/relatability.md"
    description: "R3 relatability audit part for the client audit run."
outputs:
  - key: "relatability_path"
    type: "path"
    description: "Written R3 relatability audit part."
---

# Subroutine: phases/build-relatability

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/persuasion-doctrine/relatability-model.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `relevance.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `relatability-model.md`.
3. Build recognition, mirror-before-lead, audience language, and trust-entry findings — checking the narrative casts the customer as hero and the brand as guide (Miller, *Building a StoryBrand*, 2017) and voice attributes sit on the four tone-of-voice dimensions (Nielsen Norman Group, "The Four Dimensions of Tone of Voice," 2016).
4. Write `relatability.md` under `run_path`.
5. Log handoff readiness for `manifesto`.

## Verification

- [ ] `relatability.md` exists under the client run path.
- [ ] Recognition findings are evidence-bound.
- [ ] The output does not jump into resonance before relatability is established.
