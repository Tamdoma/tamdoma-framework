---
skill: dev-extract-batch
result: DONE
coverage: complete
units:
  - unit_id: homepage
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/homepage.json
    findings:
      - "SectionContent blocks have no link slot: the services-overview H3 links are preserved as block.headingHref."
      - "SectionCta Props carry one CTA: the primary (call) CTA is ctaText/ctaHref and the full three-link row is kept in links[]."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings: []
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings:
      - "SectionContent Props have no slot for list items: the service-intro bullet list is kept as block.items[] with its lead-in line in block.content."
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings:
      - "SectionContent Props have no slot for list items: the service-intro bullet list is kept as block.items[] with its lead-in line in block.content."
      - "SectionSteps items have no number field: step numbers are stripped from titles and carried as block.number."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "SectionContent Props have no slot for table rows: the location-details table is kept as block.rows[] of {label, value}."
      - "The Vestibular and Balance Therapy block has no link because the writer spec has no service page for it."
  - unit_id: contact
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/contact.json
    findings:
      - "SectionContent Props have no slot for list items: the Hours list is kept as block.items[]."
inventory:
  - /website/hollow-brook-site/src/data/pages/homepage.json
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/services/pelvic-floor.json
  - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
  - /website/hollow-brook-site/src/data/locations/summit.json
  - /website/hollow-brook-site/src/data/pages/contact.json
---

# dev-extract-batch website-extract-r1-b1

Six page data files written. meta.title and meta.description come verbatim from meta-lookup.json for every route. No composition props or images were present, so no override merge ran. Section markers and the metadata handoff notes were dropped before parsing.
