---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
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
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/post-surgical-rehab.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Write batch log: website-writing-r1-b1

Six pages written: homepage, three service pages, the Summit location page and the contact page.

## Voice and customer words

All units read `brand/voice.md` (Dana Kessler, approved 2026-10-01, a voice description, no exact wording) and `voc/research.md`. Every VOC quote is tagged `competitor` or `market`, and none describes Hollow Brook, so no VOC quote appears on any page. The research shaped headings and objection answers (aide hand-offs, "same exercises I could do at home", cost, privacy in pelvic floor care). The only customer quotes on a page are the three homepage testimonials, used as recorded in the homepage spec.

## Decisions

- Contact H1: written as "Contact Hollow Brook Physical Therapy", matching the core-contact template and the spec's SEO title. The render-ready contract names `inputs.business.name` as the canonical H1 source for core-contact. Flagged for review.
- Location H1: "Summit", the spec's `inputs.primary_location`.
- Phone links use `tel:9085550142` and email links use `mailto:hello@hollowbrookpt.example`, both from the records.
- Route values are copied from the specs, with trailing slashes.

## Open items

- The Summit spec carries no `area_facts`. The page names no nearby towns, neighborhoods or landmarks.
- Vestibular and balance therapy appears in the Summit services list but not in the homepage services list. It has no service page. The Summit page names it in plain text with a one-line gloss.
- The records do not describe evaluation steps, pelvic floor treatment methods or return-to-sport test contents. No page describes them.
