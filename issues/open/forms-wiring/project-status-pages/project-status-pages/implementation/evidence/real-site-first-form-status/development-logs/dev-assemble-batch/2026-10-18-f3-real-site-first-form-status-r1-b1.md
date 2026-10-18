---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "forms/formspark Step 1 receipt readiness check for site/contact: receipt lives in the business folder, which the worker may not read; form_id and botpoison_public_key taken from the unit form_keys entry unverified"
    - "forms/formspark source-fields rule for site/contact: CompSectionForm.astro has no data-source-fields attribute and no page_url/landing_url/utm_* hidden inputs, and exposes no slot; fix belongs to the component build"
units:
  - unit_id: home
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/index.astro
    findings:
      - "comp-hero eyebrow has no data source (rendered empty)"
      - "comp-body heading has no data source (rendered empty)"
      - "sections.nav paragraph unrendered: NavMenu exposes no content prop"
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/contact.astro
    findings:
      - "comp-hero eyebrow has no data source (rendered empty)"
      - "CompSectionForm lacks source-fields hidden inputs and data-source-fields marker"
      - "CompSectionForm loads Botpoison SDK from unpkg.com (external origin)"
inventory:
  - /website/f3-first-form-status/src/pages/index.astro
  - /website/f3-first-form-status/src/pages/contact.astro
local_plans: []
---

# dev-assemble-batch f3-real-site-first-form-status-r1-b1

Batch b1 assembled two CUSTOM pages from `composition-maps/custom/{home,contact}.json` and `src/data/_approved/{home,contact}.json`. Components follow `_component-map.json`. JSON-LD renders from each unit's `schema_facts.graph` verbatim in one `@graph` script via the layout `head` slot.

Section text is read through `sectionBody` from `src/utils/section-content.ts` (installed by finalize). Its signature was not visible to the worker; the pages assume `sectionBody(entry): string`.

## Bindings

```yaml
- route: /
  data_file: src/data/_approved/home.json
  template: src/layouts/BaseLayout.astro
  sources: [src/data/_approved/home.json, src/layouts/BaseLayout.astro, src/pages/index.astro]
- route: /contact/
  data_file: src/data/_approved/contact.json
  template: src/layouts/BaseLayout.astro
  sources: [src/data/_approved/contact.json, src/layouts/BaseLayout.astro, src/pages/contact.astro]
```

## Forms (forms-config-v1 entries for finalize)

```yaml
- provider: formspark
  form_id: "DflCxYxDi"
  form_key: "site/contact"
  name: "Contact"
  owner: "site"
  action: "https://submit-form.com/DflCxYxDi"
  source: "/contact/"
  source_ref: "/.spec/shared/business/integrations/formspark.yaml"
  thank_you_path: "/thank-you/"
  spam_protection: botpoison
```

`_redirect` = `http://localhost:8143/thank-you/?form=site%2Fcontact`, `_error` = `http://localhost:8143/form-error/`, `_append` = `false` (component-emitted).

## Unrendered keys

- `/` `sections.nav.blocks[0]` ("Fixture home nav content.") needs a content prop on `NavMenu`.
- `/` and `/contact/` hero eyebrow needs a data field for `PageHero.eyebrow`.
- `/` body heading needs a data field for `ContentBlock.heading`.

## Turns

2 (no lookup rounds).
