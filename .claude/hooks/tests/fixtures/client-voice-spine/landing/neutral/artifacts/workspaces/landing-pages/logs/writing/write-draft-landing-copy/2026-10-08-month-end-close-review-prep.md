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

# write-draft-landing-copy: prep for month-end-close-review

Handoff: `landing-neutral-copy-prep-001` (route prep, scope prep). Only the four prep subroutines ran. No section copy, legal pages or field mapping were written, because they are outside this route.

## Voice source check

- `/.spec/shared/business/brand/approved-copy.md`: absent.
- `/.spec/shared/business/brand/voice.md`: absent.
- Exception applied: the handoff carries `inputs.neutral_draft_approval`. Recorded approval: "operator, 2026-10-08, approved neutral draft for fixture run". Drafting stays plain and neutral. No `MISSING_VOICE_SOURCE` halt.

## Input checks

- `wireframe_path`: exists, but it is the campaign brief and has no section structure. `section-sequence.md` now supplies the structure. The prep route does not need a prior wireframe.
- `offer_description`: specific. Passed.
- `target_audience`: one audience. Passed.
- `primary_pain`: a real frustration. Passed.
- `cta_goal`: one action (form submit). Passed.
- `/.spec/shared/business/goals/conversion.md`: absent. CTA friction was read from the handoff `cta_goal`.
- `/.spec/shared/business/voc/testimonials.md` and `research.md`: absent. Testimonials were read from `/.spec/shared/business/customers/testimonials.md`. No research exists.

## Proper-noun evidence

Allowlist built from `business/info.md` and `customers/testimonials.md`: Ledgerline, Priya Raman, Toast, Square, Clover, and two role-and-place testimonial attributions. The brief does not call for named proof, so `MISSING_LANDING_PROPER_NOUN_EVIDENCE` does not apply. All source records are marked FIXTURE.

## Decisions

- Stage Pain Aware, commitment Medium, copy mode Long.
- Nine sections, Long default plus a final CTA from the Step 4 list. No pricing section.

## Findings for the operator

1. Both testimonials describe the ongoing Ledgerline service, not the free review. The page must not present "prime cost before the month was over" or "Sundays back" as results of the review.
2. The offer description does not say the review delivers food cost or labor percentages. The primary pain is about those numbers. The page must not promise them unless the operator confirms.
3. The records do not state what the owner sends, turnaround time, data handling, or any obligation after the review. The mechanism and FAQ cannot cover these until the operator supplies them.
4. The only trust assets are two anonymous fixture testimonials and the business facts. Guarantees, certifications, logos and case studies are empty.
5. "Accountant calls in April" and "Sunday nights" are operator-written, not customer quotes. VOC is thin, so pain and objection items are marked as inferred.
6. The $450 per location per month price is kept off the page. Adding it to the FAQ is an operator decision.
