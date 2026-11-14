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
      - "Re-extracted from the writer spec verbatim. Prior data had paraphrased copy, a rewritten what-to-expect (3 items plus note) and FAQ (6 items), and a rewritten cta headline; all replaced with spec text."
      - "Dropped prior hero images/image fields: the services template declares no image slots and no assignment-manifest entry was in the allowed inputs."
      - "what-to-expect item titles keep the writer's trailing period (bold lead sentence, number stripped)."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "Re-extracted from the writer spec verbatim. Prior data had paraphrased hero, reformatted hours (am/pm), invented areas-served and cta copy; all replaced with spec text."
      - "Dropped prior hero images/image fields: the locations template declares no image slots and no assignment-manifest entry was in the allowed inputs."
      - "Saturday Walk-in Screening and Our Services in Summit H3s kept as blocks inside location-details. Areas-served lead paragraph kept as a heading-less block ahead of the Getting here and Cost H3 blocks."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
local_plans: []
---

# dev-extract-batch log: website-extract-r2-b1

Extracted two page units from writer specs into per-page data files. meta.title and meta.description were set verbatim from meta-lookup.json for both routes. Both matched the values extraction would otherwise have written from the lookup, so no META_PLAN_OVERRIDE warning applies.
