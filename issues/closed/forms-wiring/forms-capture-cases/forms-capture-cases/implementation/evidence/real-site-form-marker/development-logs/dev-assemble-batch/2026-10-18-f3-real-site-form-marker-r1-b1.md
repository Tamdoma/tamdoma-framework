---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "contact: source-fields rule not applied; CompSectionForm lacks data-source-fields and page_url/landing_url/utm_* inputs"
    - "contact: formspark receipt check deferred; worker may not read the business folder, form_id and botpoison key taken from form_keys"
units:
  - unit_id: home
    result: done
    outputs:
      - /website/f3-form-marker/src/pages/index.astro
    findings:
      - "Approved blocks are {type, text}, not {content}; sectionBody returns empty, so text uses itemText over blocks"
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-form-marker/src/pages/contact.astro
    findings:
      - "action https://submit-form.com/DflCxYxDi from form_keys, not the ready receipt"
      - "CompSectionForm loads Botpoison SDK from unpkg.com"
inventory:
  - /website/f3-form-marker/src/pages/index.astro
  - /website/f3-form-marker/src/pages/contact.astro
---

Turns: 2 (no lookups). Both pages are CUSTOM dedicated files in composition order, each with one JSON-LD script from `schema_facts.graph`. Imports expect finalize to install `src/utils/section-content.ts`. Extra reads: component and BaseLayout prop contracts, kit section-content signatures.

Form entry for finalize: provider formspark, form_id DflCxYxDi, form_key site/contact, name Contact, owner site, action https://submit-form.com/DflCxYxDi, source /contact/, source_ref /.spec/shared/business/integrations/formspark.yaml, thank_you_path /thank-you/, spam_protection botpoison.

Bindings: `/` -> src/data/_approved/home.json + src/layouts/BaseLayout.astro + src/pages/index.astro. `/contact/` -> src/data/_approved/contact.json + src/layouts/BaseLayout.astro + src/pages/contact.astro.

Unrendered keys: PageHero `eyebrow` (home, contact) and ContentBlock `heading` (home) have no data source and get empty strings.
