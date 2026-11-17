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
    findings:
      - Records are silent on what to bring to a first visit. The page makes no claim and points the reader to the phone number.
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

Six pages written for batch 1, all in create mode.

## Voice and customer words

Every unit read `brand/voice.md` (approved by Dana Kessler, voice description, not exact wording) and `voc/research.md`. The research file holds only competitor and market quotes, none about Hollow Brook, so no research quote appears on any page. Homepage testimonials come from the unit spec's sourced testimonials and are used as written.

## Notes by unit

- homepage: Only sports injury has a service route, so only it is linked from its paragraph. The vestibular paragraph omits BPPV because the records give no plain-word explanation.
- sports-injury: Steps limited to evaluation, one-on-one visits, return-to-sport testing and discharge. Dry needling is not mentioned.
- summit: No `area_facts` were supplied. Nearby towns and the one-line notes come from the owner's geo-areas record only.
- services: `has_child_pages` is true. The overview frames the service pages without naming them.
- new-patients: The "what to bring" topic has no source, so it is left out of the claims.
- contact: Phone and email only, since no booking form is in the records.

## Approved-text conflicts

None.
