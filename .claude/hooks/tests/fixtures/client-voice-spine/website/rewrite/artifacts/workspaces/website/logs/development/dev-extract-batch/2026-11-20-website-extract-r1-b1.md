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
      - "Testimonials section carries cost and insurance facts, not patient quotes. items is [] because no sourced quotes exist in the spec (writer handoff open item). The cost text is kept in blocks."
      - "CTA ctaText and ctaHref come from the writer's inline Contact link (Contact, /contact/) because the spec has no standalone CTA button."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings:
      - "CTA ctaText and ctaHref come from the writer's inline Contact link (Contact, /contact/)."
      - "Step numbers dropped from items[].title and kept in blocks[].heading. Array order carries the sequence."
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings:
      - "CTA ctaText and ctaHref come from the writer's inline Contact link (Contact, /contact/)."
      - "Step numbers dropped from items[].title and kept in blocks[].heading. Array order carries the sequence."
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings:
      - "Hero has one paragraph, so body is omitted. No writer line exists for it."
      - "CTA ctaText and ctaHref come from the writer's inline Contact link (Contact, /contact/)."
      - "Step numbers dropped from items[].title and kept in blocks[].heading. Array order carries the sequence."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "areas-served names no nearby town because the writer had no area facts (writer handoff open item). Content is kept verbatim."
      - "CTA ctaText and ctaHref come from the writer's inline Contact link (Contact, /contact/)."
  - unit_id: contact
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/contact.json
    findings:
      - "Hero CTA is the writer's phone link (Call (908) 555-0142, tel:+19085550142)."
inventory:
  - /website/hollow-brook-site/src/data/pages/homepage.json
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/services/pelvic-floor.json
  - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
  - /website/hollow-brook-site/src/data/locations/summit.json
  - /website/hollow-brook-site/src/data/pages/contact.json
---

# Extract batch b1 (website-extract-r1-b1)

Six page units extracted to their output_path data files. CUSTOM pages (homepage, contact) store entries under `sections[consumerId]`. TEMPLATE pages (three services, one location) store entries at `data[consumerId]`. Every composition section produced one entry with `sectionId`, `parseStatus`, `component` and `blocks`. Hero H1 text feeds `heading` only. meta.title and meta.description come verbatim from meta-lookup.json, and no value differed from what extraction would otherwise write, so no META_PLAN_OVERRIDE warning applies. No images were bound.
