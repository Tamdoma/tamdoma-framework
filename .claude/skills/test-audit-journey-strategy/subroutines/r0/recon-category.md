---
name: "r0/recon-category"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Gather competitive and category context for the Journey Strategy audit substrate.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing harvest.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/recon.md"
    description: "R0 competitive and category recon record for the client audit run."
outputs:
  - key: "recon_path"
    type: "path"
    description: "Written R0 recon record."
---

# Subroutine: r0/recon-category

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/recon.md`
- `../_shared/libraries/r0-intel-method/intel-sources.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `harvest.md`.
2. Read `libraries/run-spine.md`, `recon.md`, and `intel-sources.md`.
3. Record category themes, competitors with the angle each leads with as its strategy-in-use (Porter, *Competitive Strategy*, 1980), search context with the SERP feature mix as intent evidence (cf. Google, *Search Quality Evaluator Guidelines*), intent classified from what actually ranks rather than query phrasing alone (Broder, 2002; Moz, Search Intent Guide), valence, and brain-layer signals including `social brain / Personal Trust / WHO` when SERP or competitor demand checks people, accountability, or reputation.
4. Place the brand and rivals on the FCB grid from the rival angles, brain-layer notes, and SERP intent distribution, and record the named fields `fcb_quadrant_occupants`, `fcb_owned_quadrant_or_gap`, `fcb_persuasion_order`, `fcb_evidence_basis`, `fcb_honesty_label` (directional analyst judgement).
5. Write `recon.md` under `run_path`.
6. Log category coverage and handoff readiness for `sweep`.

## Verification

- [ ] `recon.md` exists under the client run path.
- [ ] Competitor and category observations remain evidence-bound.
- [ ] Search and native-context signals are not collapsed into one undifferentiated list.
- [ ] Brain-layer notes admit `social brain / Personal Trust / WHO` without conflating it with social media.
- [ ] The FCB named fields (`fcb_quadrant_occupants`, `fcb_owned_quadrant_or_gap`, `fcb_persuasion_order`, `fcb_evidence_basis`, `fcb_honesty_label`) are present in `recon.md` and labeled directional.
