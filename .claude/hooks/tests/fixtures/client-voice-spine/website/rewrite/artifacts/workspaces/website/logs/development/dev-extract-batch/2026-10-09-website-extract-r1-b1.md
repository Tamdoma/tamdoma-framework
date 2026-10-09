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
      - "CTA_BUTTON_BORROWED: cta section has no button text in the writer source. ctaText 'Book a one-on-one visit' and ctaHref '/contact/' were taken from the hero link on the same page."
      - "STRUCTURE_CHOICE: services-overview block heading is plain text with the writer link target stored in block href."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings:
      - "CTA_BUTTON_BORROWED: cta ctaText and ctaHref taken from the hero link on the same page."
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings:
      - "CTA_BUTTON_BORROWED: cta ctaText and ctaHref taken from the hero link on the same page."
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings:
      - "CTA_BUTTON_BORROWED: cta ctaText and ctaHref taken from the hero link on the same page."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "CTA_BUTTON_BORROWED: cta ctaText and ctaHref taken from the hero link on the same page."
  - unit_id: contact
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/contact.json
    findings: []
inventory:
  - /website/hollow-brook-site/src/data/pages/homepage.json
  - /website/hollow-brook-site/src/data/pages/contact.json
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/services/pelvic-floor.json
  - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
  - /website/hollow-brook-site/src/data/locations/summit.json
local_plans: []
---

# Extraction log: website-extract-r1-b1

Six page units extracted from writer deliverables into per-page data files. Meta title and description on every page come verbatim from `meta-lookup.json`. CUSTOM pages (homepage, contact) store entries under `sections[consumerId]`. TEMPLATE pages (services, location) store entries at `data[consumerId]`. Each entry carries `sectionId`, `parseStatus`, `component`, and `blocks[]`, plus component-shaped fields (`heading`, `headline`, `items`, `ctaText`, `ctaHref`). Handoff notes and anchor comments were excluded.
