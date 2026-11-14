---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
    findings:
      - "Testimonials come from the unit spec, not from voc/research.md, which says no client reviews exist. Confirm source and consent before publishing."
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - unit_id: pelvic-floor
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md
  - unit_id: post-surgical-rehab
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/post-surgical-rehab.md
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
    findings:
      - "No inputs.area_facts in the spec, so the areas-served section names no towns or landmarks."
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
    findings:
      - "H1 follows the contact unit template ('Contact' plus business name). The contract table lists business.name as the canonical H1 source, so the two sources differ."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/post-surgical-rehab.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Write batch log: website-writing-r1-b1

Six pages written, one per unit, from the unit specs, `voice.md` and `voc/research.md`. The manifest and batch assignments were not read or written.

## Voice

Applied `/.spec/shared/business/brand/voice.md` (approved by Dana Kessler on 2026-10-01, voice description, no exact wording, no approved copy). No neutral-draft approval was needed.

## Customer words

`voc/research.md` holds only competitor and market quotes, none about Hollow Brook. No research quote is placed on any page. The research shaped the angle: the same-therapist and no-aide points answer the recurring hand-off-to-an-aide objection, and the cost line answers the out-of-pocket objection.

## Decisions

- Facts come only from the unit specs. Claims with no record are left out: visit counts for sports and pelvic floor, evaluation contents, outcomes, reply times.
- Vestibular and balance therapy has no page or detail. It is listed without a link on the homepage and the Summit page.
- Plain words were put next to jargon: incontinence, post-prostatectomy, ACL reconstruction.

## Open items

- Confirm the two homepage testimonials (R.M., J.T.) have a real source and consent.
- Add area facts if the Summit page should name nearby towns.
- Confirm the contact H1 choice noted in the findings.
