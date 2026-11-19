# Brief: status-pages-get-a-writer

## What

Every page type the IA plans gets a writer in every scope. `write-content/scripts/map-unit-types.ts` maps every SECONDARY row that no URL rule binds to `custom-page`, with no URL list. `write-content/subroutines/units/custom-page.md` gains one "Status pages" constraint block for pages whose section briefs ask them to report an outcome (form confirmation, form error, 404, unsubscribe), with the hero written around the spec's H1. The SEO plan's meta-tag guidance says such a page's title tag and H1 state the outcome. Prep copies each office's display label and phone into `inputs.offices[]` on custom-page units, and custom-page treats `seo.keywords` as used-when-present.

## Why

Today a LOCAL plan with `/thank-you` and `/form-error` stops prep at Step 4 with `UNMAPPED_IA_PAGE` (charting probe 2026-11-19), and NATIONAL `/careers` and ECOMMERCE `/returns` fail the same way. Those pages have no writer, so a consumer hand-writes them (Tamdoma/tamdoma-framework#718).

## Done-criteria

1. Locked done test: `map-unit-types.ts <ia> LOCAL` maps `/thank-you` and `/form-error` to `custom-page`; `/privacy` and `/terms` still map to `legal-page`; a NATIONAL plan with `/careers` and an ECOMMERCE plan with `/returns` map with no `UNMAPPED_IA_PAGE`. Proven by the mapper's own CLI test on hand IA files, with one deliberate break turning it red.
2. The exported `PAGE_TYPES` set is unchanged, read from the script itself, so the business-facts trust-file check (`admin-add-business-records/scripts/business-facts.ts`) accepts the same page types as before.
3. A rendered write-batch worker for a custom-page unit holds the Status pages block as a page-type constraint: 40-80 words, no hook, no sales copy, a hero of the spec's H1 and the outcome lines only, the confirmation, error and other cases as the decision words them, office phone numbers from `inputs.offices` when present, and a time only from a record. Read by the reviewing seat on the render (`_shared/scripts/inject-context.ts write-batch <handoff>`).
4. `test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` says a page that reports an outcome gets a title tag and H1 stating the outcome. Read by the reviewing seat.
5. Prep's instructions in `extract-unit-specs.md` read `facts/gbp-profiles.yaml` and write `inputs.offices: [{label, phone}]` on custom-page units, `label` being the office's display name from its locations record and never a slug, the field absent when the record is absent; Step 2.6b's allowed list, the custom-page spec fields and `kit/contracts.md` list it; custom-page's Step 1 validation text accepts a spec with `seo.keywords: []` or no keywords. Read by the reviewing seat on the prep and unit text.
6. The leaf's report states that a SECONDARY route with no wireframe stem or meta-mapping H1 now stops at prep Step 5c with `ROUTE_STEM_MISSING` or `H1_MISSING`, naming its own missing input, and that NATIONAL and ECOMMERCE status pages carry no phone.
