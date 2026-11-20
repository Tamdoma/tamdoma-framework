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
      - "BLOCK_DETECTION_GAP: Section what-makes-us-different on / has 3 paragraphs / 0 list items but no block structure detected."
      - "cta: ctaText/ctaHref taken from the section's [Contact us](/contact/) link; the writer spec has no button field."
      - "hero: the CTA sentence tail ('to book a one-on-one visit.') is kept in the cta block only; ctaText/ctaHref carry the link."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings:
      - "cta: ctaText/ctaHref taken from the section's [Contact us](/contact/) link; the writer spec has no button field."
      - "hero: the CTA sentence tail ('to book your evaluation.') is kept in the cta block only; ctaText/ctaHref carry the link."
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings:
      - "cta: ctaText/ctaHref taken from the section's [Contact us](/contact/) link; the writer spec has no button field."
      - "hero: the CTA sentence tail ('to book your first visit.') is kept in the cta block only; ctaText/ctaHref carry the link."
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings:
      - "cta: ctaText/ctaHref taken from the section's [Contact us](/contact/) link; the writer spec has no button field."
      - "hero: the CTA sentence tail ('to book your first visit.') is kept in the cta block only; ctaText/ctaHref carry the link."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "cta: ctaText/ctaHref taken from the section's [Contact us](/contact/) link; the writer spec has no button field."
      - "hero: the CTA sentence tail ('to book a one-on-one visit.') is kept in the cta block only; ctaText/ctaHref carry the link."
  - unit_id: contact
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/pages/contact.json
    findings: []
inventory:
  - /website/hollow-brook-site/src/data/pages/homepage.json
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/services/pelvic-floor.json
  - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
  - /website/hollow-brook-site/src/data/locations/summit.json
  - /website/hollow-brook-site/src/data/pages/contact.json
---

# dev-extract-batch log: website-extract-r1-b1

Six units extracted, one data file each. Meta title and description came verbatim from meta-lookup.json for every route. The writer specs carried no meta values, so no META_PLAN_OVERRIDE warnings. Handoff Notes after the METADATA marker were excluded.
