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
      - "Page was rewritten from the new spec. All sections replaced; prior FAQ, steps, and hero/cta text no longer present in the spec were dropped."
      - "Prior hero image binding dropped: no assignment-manifest.json was in context and the composition declares no images, so no media_path was emitted. Media integration (Step 5) owns image binding."
      - "cta: SectionCta requires ctaText and ctaHref but the spec cta has no button. Took ctaText 'Contact us' and ctaHref '/contact/' from the body link."
      - "No META_PLAN_OVERRIDE: meta-lookup values for /services/sports-injury/ match the written meta."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "Page was rewritten from the new spec. Hours are now a table block with headers and cell arrays; the Saturday Walk-in Screening is its own block; services are a list block with items."
      - "Prior hero image binding dropped: no assignment-manifest.json was in context and the composition declares no images, so no media_path was emitted. Media integration (Step 5) owns image binding."
      - "cta: SectionCta requires ctaText and ctaHref but the spec cta has no button. Took ctaText 'Contact us' and ctaHref '/contact/' from the body link."
      - "The services block carries a trailing prose line (same therapist, insurance, self-pay) in content because the spec places it under the 'Our services in Summit' H3."
      - "No META_PLAN_OVERRIDE: meta-lookup values for /locations/summit/ match the written meta."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
local_plans: []
---

# dev-extract-batch website-extract-r2-b1

Extracted two template pages (services-sports-injury, locations-summit) from the rewritten writer specs into their data files. Hero entries follow the section declared as hero in the template composition. The page H1 feeds hero `heading` only.
