---
skill: dev-assemble-batch
result: PARTIAL
coverage:
  residue:
    - "data-shape: approved blocks are {type,text}; sectionBody reads {content}, so hero lead, home body, form heading render empty"
    - "unrendered-key: home sections.nav, NavMenu has no content prop"
    - "no-source: PageHero eyebrow and ContentBlock heading"
    - "form-wiring: CompSectionForm lacks source-fields inputs and loads Botpoison SDK from unpkg"
    - "form-receipt: formspark.yaml not verified, values from unit form_keys"
units:
  - unit_id: home
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/index.astro
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/contact.astro
inventory:
  - /website/f3-first-form-status/src/pages/index.astro
  - /website/f3-first-form-status/src/pages/contact.astro
---

# b1 f3-first-form-status

Turns: 2. No lookups.

Pages: `/` (PageHero, ContentBlock, NavMenu) and `/contact/` (PageHero, CompSectionForm), both CUSTOM dedicated files, one JSON-LD `@graph` each from `schema_facts.graph`. Both import `src/utils/section-content.ts` (finalize installs it).

Bindings: template `src/layouts/BaseLayout.astro`; data `src/data/_approved/home.json` and `src/data/_approved/contact.json`.

Form entry for finalize: `{provider: formspark, form_id: DflCxYxDi, form_key: site/contact, name: Contact, owner: site, action: https://submit-form.com/DflCxYxDi, source: /contact/, source_ref: /.spec/shared/business/integrations/formspark.yaml, thank_you_path: /thank-you/, spam_protection: botpoison}`.

Unrendered keys: home `sections.nav` needs a NavMenu content prop.

Fix for data-shape: extraction must emit block `content`. Pages need no change after that.
