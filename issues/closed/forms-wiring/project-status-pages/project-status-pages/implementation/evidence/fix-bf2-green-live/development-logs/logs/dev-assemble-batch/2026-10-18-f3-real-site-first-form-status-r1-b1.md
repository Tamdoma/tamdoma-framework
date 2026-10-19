---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "formspark source-fields: SectionForm.astro has no data-source-fields marker or the seven source hidden inputs; needs a component change"
    - "formspark receipt check not run: worker may not read the business folder; form_id and botpoison key taken from unit form_keys"
units:
  - unit_id: homepage
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/index.astro
  - unit_id: contact
    result: done
    outputs:
      - /website/f3-first-form-status/src/pages/contact.astro
    findings:
      - "FORMSPARK_SOURCE_FIELDS_MISSING in SectionForm"
inventory:
  - /website/f3-first-form-status/src/pages/index.astro
  - /website/f3-first-form-status/src/pages/contact.astro
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

Both units are CUSTOM dedicated files, sections in composition order, block access via `sectionBody`. No fidelity source. Each page emits one JSON-LD script with `schema_facts.graph` verbatim, `</script` escaped, `JSON.parse` checked.

## forms-config-v1 entry (for finalize)

```yaml
provider: formspark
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

## Page bindings

- `/`: data `src/data/_approved/homepage.json`, template `src/layouts/BaseLayout.astro`, route `src/pages/index.astro`
- `/contact/`: data `src/data/_approved/contact.json`, template `src/layouts/BaseLayout.astro`, route `src/pages/contact.astro`

## Unrendered keys

- `Hero.eyebrow` (both): no source, empty string. Title uses `meta.title`.
- `Body.heading` (home): no source, empty string.
- `sections.nav` (home): rendered as `Nav` `label` (aria-label).
