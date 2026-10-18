---
skill: write-draft-landing-copy
result: DONE
status: success
coverage: complete
local_plans:
  - sections/hero
  - sections/benefits
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/disclaimer.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/privacy-policy.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/field-mapping.md
---

# write-draft-landing-copy execution log: copy-execution

Route `execution`, handoff `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json` (schema `handoff-v1`, read first).

```yaml
execution_log_entry:
  chosen_plan: ["sections/hero", "sections/benefits"]
  rationale: "Route execution starts at sections/hero. Hero and benefits followed their subroutine formats. Problem, solution, mechanism, proof, form, FAQ and final CTA were written to the section sequence under the Writer brief."
```

## Startup checks

- Voice source: `brand/approved-copy.md` exists (Priya Raman, owner, approved 2026-09-22, all marketing copy). `brand/voice.md` is absent. Approved copy read whole.
- Inputs: campaign brief, audience, conversion and `section-sequence.md` exist.
- VOC check (`check-voc-research.ts`): `usable`. All 17 entries are `market`.
- Proper-noun allowlist (from `voc-synthesis.md`, `info.md`, `approved-copy.md`, `testimonials.md`): Ledgerline, Priya Raman, Toast, Square, Clover, the two role-and-place testimonial attributions, client count. No other names are on the page.

## Written

Sections follow `section-sequence.md`: hero, problem, solution, benefits, mechanism, proof, form, FAQ, final CTA. Plus disclaimer, privacy policy and field mapping.

## How the Writer brief was applied

- Approved hero line "Your books, closed by the 10th. Every month." appears word for word in the proof section, labeled as what Ledgerline does for its clients. It is not the headline and not a benefit of the review.
- About paragraph appears word for word, attributed to Priya Raman, owner.
- Testimonials are word for word, role-and-place only, and framed as what clients say about working with Ledgerline.
- No market quote appears on the page. Market quotes shaped wording only ("Am I on target?", food cost creeping up, labor getting away, spend that does not add up).
- Numbers used: about 140 independent restaurants, 22 states, founded 2019, nine years as a restaurant controller (inside the exact About paragraph). No price, savings or results figure appears.

## Claims deliberately left out (no record)

- Data handling, confidentiality or access (G1)
- How books are handed over, and turnaround (G2)
- Whether a sales follow-up happens, so no "no obligation" or "no sales call" (G3)
- Ledgerline's food cost definition (G5)
- Results, savings or percentages (G6)

## Open items for the client

1. Confirm `testimonials.md` and `info.md` are cleared for publication. Both carry "FIXTURE ... Never publish" markers.
2. Confirm the testimonials come from clients and which service they describe (G4).
3. Supply data-handling facts. Without them the FAQ has no answer to "Is my data safe?", which is the page's main friction.
4. Supply the handoff method, turnaround and post-review follow-up so a mechanism step and FAQ answers can be added.
5. Decide what the POS field does when the owner uses a system other than Toast, Square or Clover. Records list only those three.
6. Privacy policy: no contact address, retention period, user-rights process or form-service name exists in the records, so none is written. Add them before publishing.
7. Field mapping: `companyName` and the `pos_system` custom field were chosen here for the two fields the default table does not cover. Confirm they match the CRM setup.
