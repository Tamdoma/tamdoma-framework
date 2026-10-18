---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "formspark source-fields: seven hidden inputs (page_url, landing_url, utm_*) and data-source-fields marker not emitted on /contact/ form; CompSectionForm exposes no slot or props for them"
    - "formspark receipt readiness: /.spec/shared/business/integrations/formspark.yaml not read (business folder is off-limits to batch workers); form_id and botpoison_public_key taken from unit form_keys"
units:
  - unit_id: home
    result: done
    outputs:
      - /website/f3-form-marker/src/pages/index.astro
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-form-marker/src/pages/contact.astro
    findings:
      - "source-fields hidden inputs missing from CompSectionForm"
      - "receipt readiness not verified by worker"
inventory:
  - /website/f3-form-marker/src/pages/index.astro
  - /website/f3-form-marker/src/pages/contact.astro
local_plans: []
---

# dev-assemble-batch f3-real-site-form-marker-r1-b1

Turns: 2 (no lookup rounds)

## Membership

- `/` (home): root page, CUSTOM composition -> `src/pages/index.astro`
- `/contact/` (contact): CUSTOM composition -> `src/pages/contact.astro`

No fidelity_source on either unit. Mockup fidelity gate skipped.

## Section rendering

- home: hero -> PageHero (comp-hero), body -> ContentBlock (comp-body), nav -> NavMenu (comp-nav), in composition order.
- contact: hero -> PageHero (comp-hero), form -> CompSectionForm (comp-section-form).
- Block access goes through `sectionBody` from `src/utils/section-content.ts` (installed by finalize). The worker assumes `sectionBody(entry)` returns the section's markdown string.

## JSON-LD

Each page emits one `application/ld+json` script with `@context: https://schema.org` and `@graph` = `schema_facts.graph` verbatim. `</script` escaped, output passed through `JSON.parse()`. No residual tokens.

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

Hidden inputs on the contact form: `_redirect` = `http://localhost:8143/thank-you/?form=site%2Fcontact`, `_error` = `http://localhost:8143/form-error/`, `_append` = `false`, `data-botpoison-public-key` set on the form.

## Page bindings (for finalize)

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

## Unrendered keys

- home.hero, contact.hero: PageHero `eyebrow` has no data source (passed empty). `title` uses `meta.title`.
- home.body: ContentBlock `heading` has no data source (passed empty).

## Notes

- ContentBlock renders `body` as `{body}` inside `<p>` (plain text). Markdown in body would not render. Component-level issue, outside this batch.
- CompSectionForm loads Botpoison from unpkg.com (external origin). Component-level, outside this batch.
