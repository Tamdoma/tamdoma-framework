---
skill: write-draft-landing-copy
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/disclaimer.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/privacy-policy.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/field-mapping.md
local_plans:
  - sections/hero
  - sections/benefits
---

# write-draft-landing-copy: execution run, month-end-close-review

Handoff: `landing-happy-copy-execution-001`, route `execution`. Prep files were reused as written. No prep subroutine reran.

## execution_log_entry

```yaml
execution_log_entry:
  chosen_plan: ["sections/hero", "sections/benefits"]
  rationale: "Hero and benefits have advertised subroutines. Problem, solution, mechanism, social proof, form, FAQ, final CTA, legal pages and field mapping follow Steps 4, 7 and 8 of the skill with no dedicated subroutine."
```

## Checks

- Handoff schema `handoff-v1`: valid.
- Voice source: `approved-copy.md` read whole (approved by Priya Raman, owner, 2026-09-22, all marketing copy). `voice.md` does not exist and is not required.
- Exact wording used word for word: the about paragraph (Founder Note) and "Your books, closed by the 10th. Every month." The second appears as what Ledgerline does for clients and the page says the free review is separate from it.
- VOC check script on `voc/research.md`: `usable`. File read whole.
- Wireframe: `section-sequence.md` has the 9-section structure and was followed.
- Proper nouns on the page: Ledgerline, Priya Raman, Toast, Square, Clover, and the two testimonial attributions as recorded. No competitor names, forum handles or third-party product names.
- Customer words: only the two Ledgerline testimonials are quoted, as recorded. Market and competitor quotes shaped wording and are not quoted or attributed.
- Facts used: about 140 independent restaurants in 22 states, founded 2019, Priya Raman former restaurant controller, nine years at a restaurant group, Toast/Square/Clover. The $450 price is not on the page.
- Not claimed (records are silent): turnaround time, how books or POS data reach Ledgerline, follow-up after the review, guarantees, certifications, case studies, "no obligation".

## Notes for the operator

- `testimonials.md` and `info.md` carry "FIXTURE: invented. Never publish." banners. Replace with real approved records before a live page.
- `privacy-policy.md` is limited to what records support: the four form fields, books or POS data shared for the review, use for the review and contact, and form service storage. Records say nothing on retention, sharing, deletion rights, cookies or analytics. Confirm these and the "reply to any email" contact route before publishing.
- The POS system field in `field-mapping.md` is a dropdown with an "Other" option so no owner is blocked. The page claims only Toast, Square and Clover. Create the `pos_system` custom field in GHL before launch.
- `/.spec/shared/business/goals/conversion.md` and `voice.md` do not exist.
