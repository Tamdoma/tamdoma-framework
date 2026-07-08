---
name: "phases/build-nurture"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R5 relationship nurture audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing identity.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/nurture.md"
    description: "R5 relationship nurture audit part for the client audit run."
outputs:
  - key: "nurture_path"
    type: "path"
    description: "Written R5 nurture audit part."
---

# Subroutine: phases/build-nurture

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/conversion-copy.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `identity.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, and `conversion-copy.md`.
3. Build nurture findings for relationship depth, awareness calibration, and conversion continuity — checking flow triggers and exits fire on observed behavior, not elapsed time (Halligan & Shah, *Inbound Marketing*, 2009), and every touch delivers value the recipient anticipates (Godin, *Permission Marketing*, 1999).
4. Write `nurture.md` under `run_path`.
5. Log handoff readiness for `crm`.

## Verification

- [ ] `nurture.md` exists under the client run path.
- [ ] Nurture recommendations connect to identity and awareness evidence.
- [ ] Conversion-copy method references stay external, not inlined.
