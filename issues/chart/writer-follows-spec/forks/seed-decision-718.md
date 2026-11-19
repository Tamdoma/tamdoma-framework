# Seed decision #718

## Question

Tamdoma/tamdoma-framework#718: `## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-19T00:47:22Z); permission admin; pull time 2026-11-19T01:05:22Z.

## Taken

## Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research. Every page type the framework plans must have a writer, in every scope. Status pages (form confirmation, form error, 404, unsubscribe) get minimal copy from one standard.

Implement exactly this (two edits):
1. `write-content/scripts/map-unit-types.ts:66`: the CUSTOM rule becomes `types: ['CUSTOM', 'SECONDARY']`, scope All. At `:70` drop the manual `'SECONDARY'` from `PAGE_TYPES`. URL rules (`:45-51`) still bind `/privacy`, `/terms`, `/contact` and `/about` first. Every other SECONDARY row then maps to `custom-page` in every scope with no URL list, including careers (`arch-create-ia/kit/contracts.md:32`) and returns or shipping (`contracts.md:46`), which also fail today.
2. `write-content/subroutines/units/custom-page.md` Step 4 (about `:159-181`): add one "Status pages" block, applied when the section briefs ask the page to report an outcome:
   - All status pages: 40-80 words, no hook, no sales copy. The title tag and H1 state the outcome, because a form redirect loads a new page. `noindex` stays with the SEO plan.
   - Confirmation (e.g. `/thank-you`): H1 says the request arrived. What happens next and when, with a time only from a record (Buffalo Exterminators: `goals/conversion.md` "We'll call you within 15 minutes"). Phone number for an urgent need. One link onward.
   - Error (e.g. `/form-error`): H1 says the form did not send and the request did not reach the business. No blame, no codes. A link back to the form to retry. The phone number as the sure route.
   - Other (404, unsubscribe): what happened and one way forward.

No new unit subroutine, unit type or spec field. `custom-page` already writes from section briefs, already writes this site's no-keyword hub pages, and the IA contract already sends 404 pages there (`contracts.md:248`).

Research behind the standard: GOV.UK confirmation pages and problem-with-the-service pages (design-system.service.gov.uk), Scottish Government form submission results page (designsystem.gov.scot, 2024-02), Baymard order confirmation (2023-11), NN/g error message guidelines (2023-05), WCAG 2.2 SC 3.3.1, 3.3.3 and 3.3.7, Google Search Central block-indexing (noindex works only when robots.txt does not block the page), Formspark `_error` redirect docs. No sound 2024-2026 conversion study was found.

Rejected (do not reopen): a new `units/utility-page.md` (about 8 files to register for 60-word pages), a URL whitelist or `page_function` enum (breaks on every new status route), retyping the pages to CUSTOM (asks design for a bespoke layout), mapping SECONDARY to `legal-page`.

Done test: `map-unit-types.ts <ia> LOCAL` maps `/thank-you` and `/form-error` to `custom-page`. `/privacy` and `/terms` still map to `legal-page`. A NATIONAL plan with `/careers` and an ECOMMERCE plan with `/returns` map with no `UNMAPPED_IA_PAGE`.

seed decision from Tamdoma/tamdoma-framework#718, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Correction 2026-11-19 (A's, under the operator's late message "if you find holes in my decisions, you can fight it and come up with better solutions")

The text above stays as taken. The corrections A made, with their facts and consequences, are in forks/status-page-order.md Taken point 3 (prep writes `inputs.phone` on custom-page units). Everything else in the decision binds as written.

### Correction 2026-11-19, second (A's, under the same grant)

The first correction's parenthesis names `inputs.phone`; the field is `inputs.offices[]` (each office's `name` and `phone` from `facts/gbp-profiles.yaml`), per forks/status-page-order.md's correction after the final-shape check. The first correction's text stays.
