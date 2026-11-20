---
skill: dev-extract-batch
result: DONE
coverage: complete
units:
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings:
      - "Re-extracted from the current spec: added the Maple Street Run Lab step and the Saturday Walk-in Screening FAQ, replaced the earlier FAQ and intro content that the spec no longer carries."
      - "Hero and cta ctaHref set to /contact/ from the spec's Contact link; cta ctaText set to Contact from the same link text. The spec carries no explicit cta button fields."
      - "No images emitted: the services template composition declares no image slots and the spec carries none."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "Re-extracted from the current spec: added the Saturday Walk-in Screening to location-details, replaced the earlier areas-served and phone block content with the spec text."
      - "Hero and cta ctaHref set to /contact/ from the spec's Contact link; cta ctaText set to Contact from the same link text. The spec carries no explicit cta button fields."
      - "No images emitted: the locations template composition declares no image slots and the spec carries none."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
---

# dev-extract-batch website-extract-r2-b1

Both units extracted from their writer specs per the template compositions. meta.title and meta.description set verbatim from meta-lookup.json for both routes. No lookup value differed from a writer value, so no META_PLAN_OVERRIDE warning.
