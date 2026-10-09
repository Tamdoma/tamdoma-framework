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
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/harvest.md"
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
3. When `/.spec/shared/business/voc/research.md` exists, read it whole and carry its entries into `harvest.md` with their `source_tag` and `bucket`. Harvest only the source classes and VOC buckets it lacks.
4. Record harvested source classes with a competitor set spanning the category's strategic groups (Porter, *Competitive Strategy*, 1980), per-class saturation status — saturated only when new material adds no new themes (Glaser & Strauss, 1967; Guest, Bunce & Johnson, *Field Methods*, 2006) — VOC phrases with desired outcomes as directional outcome statements and triggers as switching moments (Ulwick, *Jobs to Be Done*, 2016; Moesta, *Demand-Side Sales 101*, 2020), and evidence gaps.
5. Write `harvest.md` under `run_path`.
6. Log source classes, saturation notes, and handoff readiness for `recon`.

## Verification

- [ ] `harvest.md` exists under the client run path.
- [ ] Source classes and VOC evidence are separated.
- [ ] The output names any missing source class instead of inventing it.
- [ ] When `voc/research.md` exists, its entries appear in `harvest.md` with their `source_tag` and `bucket`, and no source class or bucket it already covers was harvested again.
