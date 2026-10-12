# Design: source-fields

## Binding decisions, verbatim

### capture (issues/chart/formspark-source-url/forks/capture.md)
Operator 2026-10-11: "1a, 2b"
- Fields `page_url` (full `location.href` of the form page) and `landing_url` (first URL opened in the tab, all parameters, stored in sessionStorage, first write wins, never overwritten by later pages).
- Fields `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, filled from `landing_url`'s query.
- No field name starts with `_`. `_append=false` stays.
- Values are filled at page load, never on submit, so Botpoison SDK submission and slow devices carry them.
- Without JavaScript, `page_url` falls back to the build-time page URL (site_url + route), never blank. Other fields stay empty without JS.
- A visit with no parameters still records `landing_url` as that first URL.
Foreclosed: 1b (loses UTMs on contact-page conversions), 1c (long-lived storage needing consent), 2a (CRM sorting needs separate fields).

### reach (issues/chart/formspark-source-url/forks/reach.md)
- Q2 2a: future builds only. Live client sites are not changed by this leaf.
- Excluded here: Q1 privacy line and Q3 field mapping belong to leaf copy-rules.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Browser behavior is the product, so criteria 1-6 are proven end to end with Playwright (headless Chromium, trace on, no video) against the existing fixtures, with the Formspark POST stubbed by `page.route` and the body read from the request. No live Formspark submission: the provider stores any named input (INDEX.md `named-inputs`), so the request body is the boundary.
- New behavior shows one deliberate break turning red: drop one hidden input or the storage write and see criterion 1 or 2 fail.
- Writer and checker share one rule: the library rule `source-fields` and its snippet file are the only definition. `forms/formspark` cites the rule ID, `validation/form-integration` checks the same seven names, and the offer-forms DOC_CONTRACTS grep ties the docs to the literal.
- No machinery is built. The mpa-navigation Playwright fixture (`dev-build-astro/test/mpa-navigation`, run by `test:mpa-navigation`) and the Formspark validation Playwright fixture (`_shared/subroutines/validation/fixtures/formspark`, run with `bunx playwright test` from that folder) already exist.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/libraries/formspark/INDEX.md`: new rule `source-fields` (category wiring, severity required) in the rules table and its own section: the seven names, the fill semantics above, the no-JS fallback value, the storage-unavailable behavior, and a pointer to the snippet file.
- `.claude/skills/_shared/libraries/formspark/source-fields.html` (new): the canonical markup, seven `<input type="hidden">` elements plus one inline script. In Astro it is emitted with `<script is:inline>` so it is neither bundled nor hoisted. `page_url`'s static `value` is `<site_url><route>`. The script runs at load, reads `location.href`, stores `landing_url` under one sessionStorage key only when absent, and fills every form on the page carrying the inputs. Storage access that throws is the storage-unavailable case of criterion 6, handled by that one branch only.
- `.claude/skills/_shared/subroutines/forms/formspark.md`: Step 3 emits rule `source-fields` on every form; version bump.
- `.claude/skills/_shared/subroutines/validation/form-integration.md`: new always-on static inspection `SOURCE_FIELDS_MISSING` beside `MIXED_SUBMISSION_OWNER`.
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`: wiring model emits the snippet; DOC_CONTRACTS gains the `source-fields` literal for the subroutine and library.
- `.claude/skills/dev-build-astro/test/mpa-navigation/` fixture (FormsparkForm.astro, pages, `e2e/form-archetype.spec.ts`): criteria 1-4 and 6.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` (static-botpoison.html, static-unprotected.html, formspark.spec.ts): criterion 5.
Interfaces: field names exactly `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`.
CSP: posture allows inline scripts (`_shared/libraries/csp/scripts/write-policy.ts:39`); the script makes no network request, so no CSP contribution changes.
Exclusions: `integrations/formspark` provisioning (no field schema); live client sites; privacy copy and field mapping (leaf copy-rules); the AJAX probe transport of form-integration Step 5.
Dependencies: none.
