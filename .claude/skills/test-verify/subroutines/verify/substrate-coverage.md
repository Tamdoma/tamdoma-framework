---
name: substrate-coverage
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  optional:
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff when verification needs upstream context
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
---

# Substrate Coverage

Read:
- `phase_handoff_path` (the `r0-substrate` producer handoff)
- the audit run directory — derived from the producer handoff as the directory containing `substrate.md` under the strategy run path
- `substrate.md` at the run directory
- the five upstream parts `intake.md`, `harvest.md`, `recon.md`, `sweep.md`, `keywords.md` at the run directory
- `source-choice.json` at the run directory
- the injected libraries `../_shared/libraries/r0-intel-method/input-distillation.md` (slot list) and `../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` (ontology)

Cross-reference:
- A. Slot coverage: all 16 input-distillation slots (geography, culture, psychology, jtbd, brand-job, tone, brand-OCEAN, audience-OCEAN, archetype, category-codes, whitespace, awareness, demand, channel-presence, trust-ledger, values) populated or explicitly gap-labeled; psychology ordered old→limbic→new.
- B. Provenance: every quoted claim located in its cited upstream part — census, not a sample.
- C. Measured-data integrity: every figure copied from upstream (esp. `keywords.md`) matches the source value, arithmetic rechecked.
- D. Labeling discipline: VOC vs inference labels preserved; measured vs analyst read preserved; no fabricated OCEAN scores (`not scorable` honored); secondhand stats stay labeled.
- E. Fork-seed consumption: fork seeds from `keywords.md`/`sweep.md` appear in the substrate body and its 7R feed.
- F. Source gate: `source-choice.json` exists (missing = FAIL, matching producer `SOURCE_CHOICE_MISSING`), and upstream `kind`/`source`/`date` provenance plus the `## Capabilities` record are carried into the substrate unchanged.
- G. Six diffusion fields `diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, `diffusion_honesty_label` present and labeled directional unless measured adoption data exists.

Coverage is every quoted claim and figure (census), never a sample. No exact-word/string-equality checks. The measured `diffusion-curve.md` part is out of scope; its absence is not a failure.

PASS threshold:
- PASS only if every check A–G holds: all 16 slots populated or gap-labeled with psychology ordered, every quoted claim and figure traced, all labels preserved, every fork seed consumed, the source gate satisfied, and all six diffusion fields present and labeled.

FAIL threshold:
- FAIL if any check A–G fails; cite the slot, claim, figure, label, fork seed, provenance record, or diffusion field that fails. Missing `source-choice.json` fails on check F.

coverage_basis: scope=census; surface=<slots, quoted claims, figures, fork seeds, source-choice, Capabilities, diffusion fields across substrate + five upstream parts>; renditions=substrate.md
