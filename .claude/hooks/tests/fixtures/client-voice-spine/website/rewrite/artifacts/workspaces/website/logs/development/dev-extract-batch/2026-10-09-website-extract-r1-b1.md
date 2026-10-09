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
      - "services-overview block headings were markdown links in the writer source. Stored as plain heading text plus an href field so {heading} does not render literal markdown."
  - unit_id: services-sports-injury
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/sports-injury.json
    findings: []
  - unit_id: services-pelvic-floor
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/pelvic-floor.json
    findings: []
  - unit_id: services-post-surgical-rehab
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/services/post-surgical-rehab.json
    findings: []
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings: []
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
local_plans: []
---

# Batch b1 extraction log

Six page units extracted in composition-driven mode. Homepage and contact are CUSTOM pages with entries under `sections`. Service and location pages are TEMPLATE pages with entries at the top level. Each page carries `meta` from `meta-lookup.json`, which matched on every route. No META_PLAN_OVERRIDE warnings were needed because the writer files carry no meta values.
