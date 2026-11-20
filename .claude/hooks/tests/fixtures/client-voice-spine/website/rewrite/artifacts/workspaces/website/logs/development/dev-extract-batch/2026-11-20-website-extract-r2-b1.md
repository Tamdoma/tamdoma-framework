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
      - "Re-extracted from the rewritten spec: step 3 now carries the Maple Street Run Lab sentence."
      - "Removed content absent from the spec: the Discharge step, the third FAQ item, and the extra service-intro sentence about the same therapist."
      - "Dropped the hero image entries: the composition declares no images and no assignment-manifest was supplied, so no media_path is emitted."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "Re-extracted from the rewritten spec: added the Saturday Walk-in Screening item after Hours in location-details."
      - "Dropped the hero image entries: the composition declares no images and no assignment-manifest was supplied, so no media_path is emitted."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
local_plans: []
---

# Extract batch b1

Both units are TEMPLATE pages. Sections follow the template composition order. Meta title and description match the meta lookup entry for each route, so no META_PLAN_OVERRIDE warning applies.
