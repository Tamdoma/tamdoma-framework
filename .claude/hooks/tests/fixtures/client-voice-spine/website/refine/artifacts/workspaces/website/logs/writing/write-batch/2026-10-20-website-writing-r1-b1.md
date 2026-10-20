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
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - unit_id: services
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
  - unit_id: new-patients
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
  - unit_id: contact
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/services.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/custom-pages/new-patients.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md
---

# Write batch log: website-writing-r1-b1

Six pages written from their unit specs, using `brand/voice.md` (owner-approved voice description, no exact wording) and `voc/research.md`.

## Voice and customer words

- Voice: plain, short sentences, honest about timelines, no hype or guarantees.
- The VOC file holds only `competitor` and `market` quotes and no Hollow Brook outcomes, so none were quoted. Their language (aide handoffs, cost worries) shaped headings and answers.
- The homepage testimonials are the three quotes in the homepage spec, verbatim.

## Decisions

- Services page: `has_child_pages` is true, so the overview is headline plus framing copy only. No child page is named, listed or linked, and the sports-injury link from the spec was left out.
- New-patients page: `has_child_pages` is false, so no overview.
- Summit page: no `area_facts` in the spec. Area content comes only from `location_details.areas_served`.
- Contact H1 follows the core-contact subroutine ("Contact" plus business name).
- Pages without an address in their spec link to the Summit clinic page instead.

## Approved-text conflicts

None.
