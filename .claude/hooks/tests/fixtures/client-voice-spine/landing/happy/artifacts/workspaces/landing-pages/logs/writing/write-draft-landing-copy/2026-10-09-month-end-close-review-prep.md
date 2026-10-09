---
skill: write-draft-landing-copy
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/voc-synthesis.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md
local_plans:
  - prep/voc-research-synthesis
  - prep/awareness-stage-classifier
  - prep/section-sequence-planner
  - prep/trust-signal-planner
---

# write-draft-landing-copy: prep run, month-end-close-review

Handoff: `landing-happy-copy-prep-001`, route `prep`. Four prep subroutines ran in order. No landing copy, legal pages or field mapping were written (outside the prep route).

## Checks

- Handoff schema `handoff-v1`: valid.
- Voice source: `/.spec/shared/business/brand/approved-copy.md` exists (approved by Priya Raman, owner, 2026-09-22, all marketing copy). `voice.md` does not exist and is not required when approved copy exists.
- VOC check script on `/.spec/shared/business/voc/research.md`: `usable`. File read whole. 0 client quotes, 22 market quotes, 4 competitor quotes. Competitor and market quotes are not used as Ledgerline results.
- Proper-noun allowlist built: Ledgerline, Priya Raman, Toast, Square, Clover, and the two testimonial attributions. No named proof is missing, so no `MISSING_LANDING_PROPER_NOUN_EVIDENCE`.
- Input checks: offer, audience, pain and CTA are specific. `wireframe_path` points to the campaign brief, which has no section list. The prep route builds the section order in `section-sequence.md`, so this did not block prep. A wireframe with sections is needed before the execution route.

## Notes for the operator

- `/.spec/shared/business/goals/conversion.md` does not exist. The awareness classifier used `cta_goal` from the handoff instead.
- `testimonials.md` and `info.md` carry "FIXTURE: invented. Never publish." banners.
- Approved hero line "Your books, closed by the 10th. Every month." describes the ongoing service. Use it as what Ledgerline does, not as what the free review delivers.
- Records are silent on turnaround time, data handling, follow-up and guarantees. The draft must not claim them.
