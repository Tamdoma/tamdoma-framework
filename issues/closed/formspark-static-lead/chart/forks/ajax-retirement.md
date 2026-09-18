# Retire the AJAX mode

## Question
Q1. Remove `ajax` from the subroutine, `forms-config` enum, validator Step 3, the AJAX fixture cases and the library's wiring rules, keeping only `ajax-json-headers`/`ajax-json-body` as the validator's probe transport, or keep `ajax` as a schema value that the subroutine refuses?

### Carries
- `validation/form-integration.md:100-103` Step 5 probe uses the AJAX JSON transport server-side regardless of site mode.
- `formspark/INDEX.md` rule `no-raw-formdata` is hard-fail for AJAX bodies only.

## Findings
- better-than-training: `forms/formspark.md:27,57-71,99,110,119`; `forms-config.md:42,58`; `form-integration.md:44-63`; fixture `formspark.spec.ts` cases at :56-134 and :175-193 (ajax, mixed). Full removal touches five files plus the fixture HTML pages `ajax-*.html`.
- better-than-training: Formspark docs, `_redirect` is ignored on AJAX, so the thank-you Page View lead signal cannot coexist with an AJAX form. Any surviving AJAX path would need its own lead signal, which is the class being retired. Changed the recommendation to full removal.
- better-than-training: a schema enum with one member is not an enum. Keeping `mode` at all becomes a question of validator backwards compatibility with existing `forms.yaml` files carrying `mode: ajax`.

## Taken
2026-09-18 operator: "1a delete ajax". Full removal of `ajax` from the subroutine, `forms-config` enum, validator Step 3, fixture cases and pages, and the library wiring rules; the validator keeps `ajax-json-headers`/`ajax-json-body` only as its probe transport. Foreclosed: a refused-but-declared `ajax` schema value.
