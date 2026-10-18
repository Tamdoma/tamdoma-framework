---
skill: write-draft-landing-copy
result: DONE
status: success
coverage: complete
local_plans:
  - prep/voc-research-synthesis
  - prep/awareness-stage-classifier
  - prep/section-sequence-planner
  - prep/trust-signal-planner
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/voc-synthesis.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md
---

# write-draft-landing-copy: month-end close review, copy-prep

Handoff: `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-prep-001.json` (route `prep`, blueprint `advertising-landing-page`).

## Checks

- Voice source: `/.spec/shared/business/brand/approved-copy.md` exists (approved by Priya Raman, owner, 2026-09-22, all marketing copy). `voice.md` does not exist, which the check allows.
- Inputs: campaign brief, audience and conversion files exist.
- VOC check: `check-voc-research.ts` printed `usable`. File read whole. 36 entries: 31 market, 5 competitor, 0 client. No `no_customer_words_approval` was needed.
- Proper-noun evidence: the allowlist is in `voc-synthesis.md` (Ledgerline, Priya Raman, Toast, Square, Clover, two role-and-place testimonial attributions). The prep route calls for no named proof beyond these, so `MISSING_LANDING_PROPER_NOUN_EVIDENCE` did not apply.

## Decisions

- Stage Pain Aware, offer commitment Low, copy mode Long. Long because of the trust friction on handing over books. Low commitment is kept light through a 4-field form and tight sections.
- Sequence: hero, problem, solution, benefits, mechanism, proof, CTA form, FAQ, final CTA. No price section (free offer). Mechanism and proof sit before the form to answer the trust friction.
- Approved hero line ("Your books, closed by the 10th. Every month.") and both testimonials describe the ongoing service. The prep files tell the drafter not to present them as what the free review delivers.

## Open items for the owner before drafting

1. What the owner sends and whether access is view-only.
2. How the books are handled and kept.
3. Turnaround for the one-page list.
4. What happens after the list is sent.
5. Whether `testimonials.md` ("FIXTURE ... Never publish") may be used on a live page. `business/info.md` carries the same marker.

Unanswered items are omitted from the copy, never guessed.
