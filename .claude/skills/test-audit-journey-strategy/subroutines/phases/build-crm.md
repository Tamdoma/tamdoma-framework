---
name: "phases/build-crm"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R5 relationship CRM audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing nurture.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/crm.md"
    description: "R5 relationship CRM audit part for the client audit run."
outputs:
  - key: "crm_path"
    type: "path"
    description: "Written R5 CRM audit part."
---

# Subroutine: phases/build-crm

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/conversion-copy.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `nurture.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `conversion-copy.md`.
3. Build CRM findings for segmentation, retention, lifecycle messaging, and relationship continuity — checking each captured field names the decision it informs and per-stage health metrics tie to retention and customer-value outcomes (Kumar & Reinartz, *Customer Relationship Management*, 2018).
4. Write `crm.md` under `run_path`.
5. Log handoff readiness for `reliance`.

## Verification

- [ ] `crm.md` exists under the client run path.
- [ ] CRM recommendations are tied to nurture and substrate evidence.
- [ ] The output does not create a separate CRM skill or workflow.
