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
      - "cta: no button in writer content. ctaText 'contact the clinic' and ctaHref '/contact/' taken from the body link."
      - "services-overview: H3 headings carried markdown links. Link targets stored in block href, heading text stored plain."
      - "testimonials: attribution source is unconfirmed per writer handoff notes. Extracted verbatim."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings:
      - "what-to-expect: bold-lead step numbers stored as block step, not in item titles. Trailing cost line stored as steps note."
      - "cta: ctaText 'Book a visit' and ctaHref '/contact/' taken from the body link."
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings:
      - "what-to-expect: bold-lead step numbers stored as block step, not in item titles. Trailing cost line stored as steps note."
      - "cta: ctaText 'Book a visit' and ctaHref '/contact/' taken from the body link."
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings:
      - "what-to-expect: bold-lead step numbers stored as block step, not in item titles. Trailing cost line stored as steps note."
      - "cta: ctaText 'Book a visit' and ctaHref '/contact/' taken from the body link."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "location-details: hours table stored as structured table plus markdown content. Services list stored as items with a closing paragraph."
      - "cta: ctaText 'Book a visit' and ctaHref '/contact/' taken from the body link."
  - unit_id: contact
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/contact.json
    findings:
      - "hero: ctaText 'Call (908) 555-0142' and ctaHref 'tel:+19085550142' from the writer CTA link."
      - "visit-info: hours table stored as structured table plus markdown content."
inventory:
  - /website/hollow-brook-site/src/data/pages/homepage.json
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/services/pelvic-floor.json
  - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
  - /website/hollow-brook-site/src/data/locations/summit.json
  - /website/hollow-brook-site/src/data/pages/contact.json
---

# dev-extract-batch website-extract-r1-b1

Extracted six page data files. Meta title and description come verbatim from meta-lookup.json. CUSTOM pages (homepage, contact) store entries under `sections[consumerId]`. TEMPLATE pages (services, locations) store entries at `data[consumerId]`. Writer metadata after the METADATA delimiter was not extracted.
