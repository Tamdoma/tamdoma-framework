---
name: "report/build-report"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "report"
description: |
  Build the client-facing Journey Strategy audit report from the complete R0-R7 run.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing all producer parts."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/report.md"
    description: "Client-facing Journey Strategy audit report for the client audit run."
outputs:
  - key: "report_path"
    type: "path"
    description: "Written client-facing Journey Strategy audit report."
---

# Subroutine: report/build-report

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/report-build-method.md`
- `../_shared/libraries/report-structure.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `recon.md`, `substrate.md`, `reach.md`, `relevance.md`, `relatability.md`, `manifesto.md`, `identity.md`, `nurture.md`, `crm.md`, `reliance.md`, `reality-pr.md`, and `reality-audit.md`.
2. Read `libraries/run-spine.md`, `report-build-method.md`, and `report-structure.md`.
3. Build the client report from the audit parts without changing upstream findings; lead each section with its conclusion and stack the part evidence beneath it (Minto, *The Pyramid Principle*).
4. Sections 3 and 4 render the audience-side `social brain / Personal Trust / WHO` layer from substrate/recon evidence whenever sections 11 or 15 render WHO/Personal Trust.
5. Sections 9 (FCB grid) and 10 (market & chasm) distill the named `fcb_*` fields from `recon.md` and the named `diffusion_*` fields respectively, without changing those upstream findings. For section 10, `diffusion-curve.md` is the source when present: render its per-market mechanism and offer bands with the bundle-stamped provenance label (`modeled (semantic-mix)`, or the demoted `analyst/directional` with its stamped reason — label owner: `_shared/libraries/diffusion-curve-method/INDEX.md`); when the part is absent, distill the substrate's directional `diffusion_*` fields as before. Section 12's per-R strategy rows reflect the curve part's per-market unified approach and cross-market sequencing when present.
6. Write `report.md` at the root of `run_path`.
7. Log report coverage and handoff readiness for report verification.

## Verification

- [ ] `report.md` exists at the root of the client run path.
- [ ] Every R0-R7 producer part is represented or explicitly gap-labeled — stated gaps over fabricated numbers (Fogg, *Stanford Web Credibility Project*).
- [ ] Sections 3/4 carry the social audience-analysis layer whenever sections 11/15 render WHO/Personal Trust.
- [ ] Sections 9/10 preserve the named upstream `fcb_*` fields from `recon.md` and `diffusion_*` fields from `diffusion-curve.md` (when present) or `substrate.md` without changing upstream findings; section 10 carries the curve part's provenance label verbatim.
- [ ] The output is ready for `test-verify` with `scope=report-coverage`.
