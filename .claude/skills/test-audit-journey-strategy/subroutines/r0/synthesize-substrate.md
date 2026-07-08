---
name: "r0/synthesize-substrate"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Synthesize the audience-concept substrate that feeds the seven reaches.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing R0 evidence."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/substrate.md"
    description: "R0 audience-concept substrate for the client audit run."
outputs:
  - key: "substrate_path"
    type: "path"
    description: "Written audience-concept substrate."
---

# Subroutine: r0/synthesize-substrate

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/persuasion-doctrine/resonance-model.md`
- `../_shared/libraries/r0-intel-method/input-distillation.md`
- `../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `intake.md`, `harvest.md`, `recon.md`, `sweep.md`, and `keywords.md`.
2. Read `libraries/run-spine.md`, `resonance-model.md`, `input-distillation.md`, and `audience-concept-substrate.md`.
3. Read `<run_path>/source-choice.json`; HALT `SOURCE_CHOICE_MISSING` when it is absent, and carry the upstream `kind`/`source`/`date` provenance and the `## Capabilities` record from `sweep.md` and `keywords.md` into the substrate outputs unchanged.
4. Synthesize the 16 audience/concept inputs — jtbd with the circumstance clause mandatory (Christensen et al., *HBR*, 2016), one evidence-justified dominant archetype held consistently (Mark & Pearson, *The Hero and the Outlaw*, 2001) — OCEAN application notes, the `social brain / Personal Trust / WHO` audience layer where evidence exists, the awareness stage led by each segment's modal Schwartz stage (Schwartz, *Breakthrough Advertising*, 1966), and 7R feed.
5. Read the diffusion/chasm staged-market synthesis from the 7d awareness distribution and 7e demand landscape, and record the named fields `diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, `diffusion_honesty_label` (directional unless measured adoption data exists).
6. Write `substrate.md` under `run_path`.
7. Log substrate coverage and handoff readiness for substrate verification.

## Verification

- [ ] `substrate.md` exists under the client run path.
- [ ] The upstream `kind`/`source`/`date` provenance and `## Capabilities` record are carried into the substrate outputs.
- [ ] The 16 input slots are represented or explicitly gap-labeled.
- [ ] The psychology and trust-ledger outputs carry the `social brain / Personal Trust / WHO` layer where WHO-shaped evidence exists.
- [ ] The diffusion named fields (`diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, `diffusion_honesty_label`) are present in `substrate.md` and labeled directional unless measured.
- [ ] The output is ready for `test-verify` with `scope=substrate-coverage`.
