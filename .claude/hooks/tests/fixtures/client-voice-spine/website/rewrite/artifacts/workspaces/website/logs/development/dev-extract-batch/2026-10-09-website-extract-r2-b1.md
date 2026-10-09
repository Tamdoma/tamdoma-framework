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
      - "META_LOOKUP_APPLIED: /services/sports-injury/ meta.title and meta.description set verbatim from meta-lookup.json; no override difference."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "META_LOOKUP_APPLIED: /locations/summit/ meta.title and meta.description set verbatim from meta-lookup.json; no override difference."
      - "FORM_QUESTION: cta section has no button text or href in the writer spec, and SectionCta declares ctaText and ctaHref as required. Left unset rather than invented; owning agent to decide."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
local_plans: []
---

# Batch b1 extraction log

Both units extracted from their writer specs using the template composition maps (services, locations). Writer metadata after the METADATA delimiter was excluded. Hero entries take the page H1 as `heading` only.
