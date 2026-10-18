---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "contact: CompSectionForm lacks source-fields hidden inputs and data-source-fields marker (component change needed)"
    - "contact: formspark receipt not read; form_id and botpoison key taken from unit form_keys"
    - "home, contact: PageHero eyebrow and ContentBlock heading have no data source"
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

# dev-assemble-batch b1

Turns: 2. No lookup rounds.

- home: PageHero, ContentBlock, NavMenu in composition order. Data via sectionBody(). JSON-LD from schema_facts.graph.
- contact: PageHero, CompSectionForm. action https://submit-form.com/DflCxYxDi, _redirect http://localhost:8143/thank-you/?form=site%2Fcontact, _error http://localhost:8143/form-error/. JSON-LD from schema_facts.graph.

Forms entry: provider formspark, form_id DflCxYxDi, form_key site/contact, name Contact, owner site, action https://submit-form.com/DflCxYxDi, source /contact/, source_ref /.spec/shared/business/integrations/formspark.yaml, thank_you_path /thank-you/, spam_protection botpoison.

Bindings: / -> src/data/_approved/home.json + BaseLayout; /contact/ -> src/data/_approved/contact.json + BaseLayout.

## Unrendered keys

- hero eyebrow (both): needs PageHero.eyebrow.
- form source-fields (contact): needs CompSectionForm to emit the seven hidden inputs.
