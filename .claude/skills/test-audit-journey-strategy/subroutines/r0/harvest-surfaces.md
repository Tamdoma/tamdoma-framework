---
name: "r0/harvest-surfaces"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Harvest owned surfaces, prior assets, and voice-of-customer material for the R0 audit run.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing intake.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/harvest.md"
    description: "R0 harvested source and VOC record for the client audit run."
outputs:
  - key: "harvest_path"
    type: "path"
    description: "Written R0 harvest record."
---

# Subroutine: r0/harvest-surfaces

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/harvest-to-saturation.md`
- `../_shared/libraries/r0-intel-method/voc-mining.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `intake.md`.
2. Read `libraries/run-spine.md`, `harvest-to-saturation.md`, and `voc-mining.md`.
3. Record harvested source classes, saturation status, VOC phrases, and evidence gaps.
4. Write `harvest.md` under `run_path`.
5. Log source classes, saturation notes, and handoff readiness for `recon`.

## Verification

- [ ] `harvest.md` exists under the client run path.
- [ ] Source classes and VOC evidence are separated.
- [ ] The output names any missing source class instead of inventing it.
