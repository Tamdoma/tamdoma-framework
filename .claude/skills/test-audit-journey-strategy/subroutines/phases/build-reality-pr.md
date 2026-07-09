---
name: "phases/build-reality-pr"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Build the R7 reality PR audit part.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing reliance.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/reality-pr.md"
    description: "R7 reality PR audit part for the client audit run."
outputs:
  - key: "reality_pr_path"
    type: "path"
    description: "Written R7 reality PR audit part."
---

# Subroutine: phases/build-reality-pr

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r1-r7-execution-method.md`
- `../_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `../_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `reliance.md`.
2. Read `libraries/run-spine.md`, `r1-r7-execution-method.md`, `digital-pr-angle-library.md`, and `pr-angle-agent-checklist.md`.
3. Read `diffusion-curve.md` when present in `run_path`: PR angle selection follows each market's chasm-crossing strategy (pre-chasm bands favor category-education angles; post-chasm bands favor authority/standard-setting angles). When the part is absent or its bundle is demoted, fall back to the substrate's directional `diffusion_*` fields.
4. Build reality PR findings for externally legible proof, PR angles, and evidence readiness — ranking targets by topical relevance and E-E-A-T signal value (Google, *Search Quality Rater Guidelines*, 2022) and holding angles to novel, evidence-backed insight (Edelman & LinkedIn, *B2B Thought Leadership Impact Study*, 2020).
5. Write `reality-pr.md` under `run_path`.
6. Log handoff readiness for `reality-audit`.

## Verification

- [ ] `reality-pr.md` exists under the client run path.
- [ ] PR angles are grounded in proof already present or explicitly flagged as gaps.
- [ ] The output keeps PR opportunity separate from category audit proof.
