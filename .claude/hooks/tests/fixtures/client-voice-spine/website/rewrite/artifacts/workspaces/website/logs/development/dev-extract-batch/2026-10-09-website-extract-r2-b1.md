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
      - "meta.title and meta.description set verbatim from meta-lookup for /services/sports-injury/. Values match the prior file, so no META_PLAN_OVERRIDE."
      - "Existing file's hero images block dropped: the services composition declares no images and the writer spec carries none."
      - "what-to-expect has four H3 units (same therapist, return-to-sport testing, Run Lab, cost and insurance). comp-section-steps takes them as ordered items. The writer text has no strict sequence, so this is a form question for the owning agent."
      - "cta spec has no button label. ctaText uses the writer link text 'Contact Hollow Brook Physical Therapy' and ctaHref /contact/. The body also carries that link inline."
  - unit_id: locations-summit
    result: done
    outputs:
      - /website/hollow-brook-site/src/data/locations/summit.json
    findings:
      - "meta.title and meta.description set verbatim from meta-lookup for /locations/summit/. Values match the prior file, so no META_PLAN_OVERRIDE."
      - "Existing file's hero images block dropped: the locations composition declares no images and the writer spec carries none."
      - "location-details hours kept as a table block with columns and rows arrays, plus the markdown table in content. Address and contact kept as a structured contact block."
      - "The insurance and self-pay line after the services list has no heading, so it is a separate paragraph block."
      - "areas-served H2 intro paragraph is stored in the entry body. H3 area notes are blocks."
inventory:
  - /website/hollow-brook-site/src/data/services/sports-injury.json
  - /website/hollow-brook-site/src/data/locations/summit.json
---

# dev-extract-batch website-extract-r2-b1

Both units extracted from their writer specs per the template compositions. Section keys follow the composition `content_mapping` IDs. Handoff notes in the specs (after the METADATA delimiter) were excluded.
