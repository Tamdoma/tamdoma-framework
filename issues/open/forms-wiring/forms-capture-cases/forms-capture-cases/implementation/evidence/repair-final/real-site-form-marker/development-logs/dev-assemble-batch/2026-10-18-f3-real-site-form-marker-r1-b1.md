---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "contact form lacks data-source-fields and 7 hidden inputs (page_url, landing_url, 5 utm_*): CompSectionForm has no prop or slot"
    - "PageHero.eyebrow (both pages) and ContentBlock.heading (home) have no data source and render empty"
    - "src/utils/section-content.ts not installed yet: finalize installs it"
units:
  - unit_id: home
    result: done
    outputs:
      - website/f3-form-marker/src/pages/index.astro
    findings:
      - "ContentBlock.heading and PageHero.eyebrow have no data source"
  - unit_id: contact
    result: done
    outputs:
      - website/f3-form-marker/src/pages/contact.astro
    findings:
      - "source-field hidden inputs missing: CompSectionForm has no prop or slot"
inventory:
  - website/f3-form-marker/src/pages/index.astro
  - website/f3-form-marker/src/pages/contact.astro
local_plans: []
---

# dev-assemble-batch: f3-real-site-form-marker-r1-b1

## Results

1. `/`: PageHero, ContentBlock, NavMenu from `_approved/home.json`, one JSON-LD script.
2. `/contact/`: PageHero, CompSectionForm from `_approved/contact.json`, one JSON-LD script.

## Form entry for finalize

`{provider: formspark, form_id: DflCxYxDi, form_key: site/contact, name: Contact, owner: site, action: https://submit-form.com/DflCxYxDi, source: /contact/, source_ref: /.spec/shared/business/integrations/formspark.yaml, thank_you_path: /thank-you/, spam_protection: botpoison}`

The action endpoint came from general Formspark knowledge, not the rules library.

## Notes

Turns: 2. Approved blocks are `{type, text}` while helpers expect `{shape, content}`, so pages read text via `itemText`. The worker read component, layout and kit helper files beyond the allowed paths.
