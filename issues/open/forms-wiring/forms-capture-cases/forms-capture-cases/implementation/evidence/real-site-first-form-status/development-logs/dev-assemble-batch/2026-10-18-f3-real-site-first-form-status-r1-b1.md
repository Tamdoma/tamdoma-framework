---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "data-shape: _approved blocks are {type, text}; section-content helpers read {content}, so sectionBody() renders empty strings on both pages until extraction emits content"
    - "forms/formspark source-fields: CompSectionForm lacks data-source-fields and the seven hidden source inputs; component-owned, not fixable from the page file"
    - "forms/formspark receipt check: batch worker may not read /.spec/shared/business; form_id and botpoison key taken from the unit form_keys entry, receipt readiness not verified"
units:
  - unit_id: home
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/index.astro
    findings:
      - "PageHero.eyebrow and ContentBlock.heading have no data source; passed empty strings"
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/contact.astro
    findings:
      - "PageHero.eyebrow has no data source; passed empty string"
      - "form wiring depends on CompSectionForm, which does not emit source-fields inputs"
inventory:
  - /website/f3-first-form-status/src/pages/index.astro
  - /website/f3-first-form-status/src/pages/contact.astro
local_plans: []
---

# dev-assemble-batch b1 (f3-real-site-first-form-status-r1-b1)

Turns: 2 (no lookup rounds)

## Page file strategy

| Route | Membership | File |
|---|---|---|
| / | HOME (custom composition) | src/pages/index.astro |
| /contact/ | CUSTOM | src/pages/contact.astro |

No fidelity_sources on either unit; resolved composition = original composition.

## Composition rendering

- home: comp-hero -> PageHero (sections.hero), comp-body -> ContentBlock (sections.body), comp-nav -> NavMenu (sections.nav), in order 1-3.
- contact: comp-hero -> PageHero (sections.hero), comp-section-form -> CompSectionForm (sections.form; heading ref form, action and submitLabel literals from the binding).
- JSON-LD: one script per page, `@graph` = schema_facts.graph verbatim, `</script` escaped. No residual tokens.
- All block access via src/utils/section-content.ts (sectionBody). That file is installed by finalize.

## Unrendered keys

- home sections.hero, sections.body, sections.nav: blocks carry `text` not `content`; sectionBody() returns "". Needs extraction to emit `{content}` blocks.
- contact sections.hero, sections.form: same shape mismatch.
- PageHero.eyebrow (home, contact): no data field.
- ContentBlock.heading (home): no data field.

## Forms (forms-config-v1, for finalize)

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

Emitted `_redirect` = `http://localhost:8143/thank-you/?form=site%2Fcontact`, `_error` = `http://localhost:8143/form-error/`, `_append` = false (via CompSectionForm).

## Page bindings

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
