# Plan: thank-you-lead-trigger

Debate off (`debate: "no"`); synthesized directly from brief/design. Slot B.

## Decisions

- **D1 — Trigger shape.** `form_submission` maps to a GTM `pageview` trigger named `Pageview - Thank You - {goal_name}` with two `filter` conditions: `equals` on `{{Page Path}}` = `goal.thank_you_path` or `/thank-you/`, and `contains` on `{{Page URL}}` = `form=`. The `formSubmission` trigger JSON block leaves `goal-event-mapping.md` and `goal-to-gtm.md`; the `formSubmission` enum stays in `goals-schema.yaml`/`gtm-import-rules.js` for `custom` goals. `signup` keeps `form[data-track-form]` — out of scope.
- **D2 — GA4 tag.** `GA4 - generate_lead` gains `eventParameters` `form_name: {{dlv - form_name}}`, `form_location: {{dlv - form_location}}`, `tagFiringOption: oncePerEvent`. Mapping emits `dlv - form_name` and `dlv - form_location` variables for `form_submission` goals.
- **D3 — Seed script.** New kit asset `dev-build-astro/kit/thank-you-lead-seed.js`, inlined `is:inline` in the thank-you page `<head>` before the GTM snippet (sibling leaf owns the page; this leaf owns the script). Logic: read `data-form-key` from `<main>` (fallback `form` query param); if `sessionStorage["lead:<form-key>"]` set → `history.replaceState` strips `form`/`form_name`/`form_location` params so the Page View trigger cannot refire, no push; else set the key and push `{form_name, form_location}` to `dataLayer` (GTM) or `gtag('event','generate_lead',…)` (ga4-direct). Head placement is required: a body script races a cached `gtm.js` and loses the strip.
- **D4 — Deletions.** `submit` listener in `gtm.md` and `ga4-direct.md`; `form_submit` entry in `config-schema.yaml` `tracking.custom_events`, `quickref.md`, `apply-config.md`; `CE - form_submit`/`dlv` lines in `gtm.md` setup doc; Form Submission Tracking section in `spa-tracking.md`.
- **D5 — Fixture.** New `dev-build-astro/test/lead-trigger/` static fixture (no Astro build): `site/contact.html` POSTs to a local stub redirecting to `/thank-you/?form=contact`; `site/thank-you/index.html` carries `data-form-key` on `<main>` + inlined seed + `gtm-stub.js` (emulates Page View trigger + GA4 tag, records `generate_lead` to `window.__leads`); `run.js` mirrors `mpa-navigation/run.js` (node http server + playwright); `e2e/lead.spec.ts`; `package.json` with `@playwright/test` only; root `package.json` gains `test:lead-trigger`. Trace on, video off, chromium.
- **D6 — gtm-import fixtures.** Rename `form_submit`→`newsletter_signup` in `literal-filter-arg-fail`, `missing-container-fail`, `noncanonical-type-fail` (both files each; failure modes untouched). `structural-pass` + `clarity-disabled-pass` desired-states switch `goal_0` to the D1 Page View trigger; regenerate `gtm-container-import.json` via `serialize-gtm-import.js` (determinism check requires byte-identical output).
- **D7 — `__form_submits` rename.** `mpa.spec.ts` + `ContactForm.astro` counter renamed `__submit_count` — criterion 5 greps the literal substring.
- **D8 — `form_location` source.** Optional `form_location` query param on `_redirect` (sibling interface names `form` only; seed reads it when present, omits the param otherwise). Note for review: design says the URL carries `form_name`/`form_location` but the sibling contract fixes only `form=<form-key>`.

## Read-first

- `issues/open/formspark-static-lead/thank-you-lead-trigger/{brief,design}.md`
- `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md` (table :18, trigger spec :56-70)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (2a/2b, usage example)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (listener :225-243, setup doc :370-380)
- `.claude/skills/dev-build-astro/subroutines/analytics/{ga4-direct,apply-config}.md`
- `.claude/skills/arch-create-analytics-config/kit/{config-schema,goals-schema}.yaml`, `kit/quickref.md`, `libraries/spa-tracking.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (:98-111), `subroutines/planning/generate-desired-state.md` (:205)
- `.claude/skills/arch-create-analytics-config/scripts/{serialize-gtm-import,verify-gtm-import,gtm-import-rules}.js` + `fixtures/gtm-import/`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (fixture pattern)
- `learnings/LESSONS.md` (leaf-artifacts path, playwright shim, stale-kit-docs lessons)

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `libraries/goal-event-mapping.md` — row :18 → Page View/`form=` filter; replace Form Submission spec with Page View spec; note `{{Form Element}}` now custom-only | 1 |
| 2 | `_shared/subroutines/mapping/goal-to-gtm.md` — 2b Page View payload + `thank_you_path` resolution, tag eventParameters, dlv variables, usage example | 1 |
| 3 | `subroutines/prep/analyze-requirements.md` :98-111 — form_submission row → thank-you path | 1 |
| 4 | `subroutines/planning/generate-desired-state.md` — example trigger → Page View shape | 1 |
| 5 | `kit/goals-schema.yaml` — optional `thank_you_path` on goals; example uses it | 1 |
| 6 | `kit/config-schema.yaml` — delete `form_submit` custom_events entry | 2 |
| 7 | `kit/quickref.md`, `libraries/spa-tracking.md`, `kit/contracts.md` (if stale refs) — remove `form_submit` | 2 |
| 8 | `dev-build-astro/subroutines/analytics/gtm.md` — delete listener, fix setup doc | 2 |
| 9 | `dev-build-astro/subroutines/analytics/{ga4-direct,apply-config}.md` — delete listener/entry | 2 |
| 10 | `dev-build-astro/kit/thank-you-lead-seed.js` — new (D3) | 3 |
| 11 | `dev-build-astro/test/lead-trigger/` fixture + root `test:lead-trigger` script | 4 |
| 12 | gtm-import fixtures per D6; regenerate pass imports | 5 |
| 13 | `mpa.spec.ts` + `ContactForm.astro` rename (D7) | 5 |

## Acceptance criteria

1. `goal-event-mapping.md` maps `form_submission` → `generate_lead` via Page View trigger (Page Path = thank-you path AND Page URL contains `form=`); no `formSubmission` JSON for the goal type; `analyze-requirements.md`/`generate-desired-state.md`/`goal-to-gtm.md` agree.
2. No `submit` listener or `form_submit` custom event remains in `gtm.md`, `ga4-direct.md`, `config-schema.yaml`, `quickref.md`, `apply-config.md`, `spa-tracking.md`.
3. Seed script: head-inline, `sessionStorage["lead:<form-key>"]` dedupe via URL strip on repeat load, `dataLayer`/`gtag` push on first load.
4. `bun run test:lead-trigger`: one stub submission → exactly one `generate_lead` with `form_name`; reload → none; direct `/thank-you/` without `form=` → none; second form key same session → one. Trace artifact produced.
5. `bun run hooks:parity && bun run contracts:verify && bun run test:gtm-import-gate` pass; `grep -rn "form_submit" .claude/skills/` empty.

## Verification

- `bun run test:lead-trigger` (Playwright, trace on)
- `bun run test:gtm-import-gate` (serializer determinism + fixtures)
- `bun run hooks:parity && bun run contracts:verify`
- `grep -rn "form_submit" .claude/skills/` → empty; `grep -rn "data-track-form" .claude/skills/` → only `signup` rows

## Open limitation

Reload dedupe depends on the seed executing before `gtm.js` evaluates `{{Page URL}}`; head placement makes this deterministic for the inline seed but a user-delayed GTM (e.g., consent-gated loader) still evaluates the stripped URL correctly. Cross-session re-submission of the same form refires by design (once-per-session flag).

## Dependencies

None. Shares `/thank-you/` + `form=<form-key>` + `data-form-key` contract with `thank-you-page-archetype` by literal value; fixture materializes its own page so the check runs unmerged.

## Implementation notes

2026-09-18:

- N1 (refines D3): the seed runs synchronously in `<head>` immediately AFTER the GTM snippet, not before it. The snippet only injects async `gtm.js`; a synchronous inline script in the same parser task always executes before the fetched script evaluates `{{Page URL}}`, so the strip is still deterministic, and the injected `gtm.js` script tag is then DOM-visible for mode detection: `script[src*="googletagmanager.com/gtm.js"]` present → GTM mode (object push `{form_name, form_location}`, no `event` key); absent → ga4-direct mode (`gtag('event','generate_lead',params)` via a local gtag shim). The form-key comes from the `form` query param: `data-form-key` on `<main>` is not readable from head position (body not yet parsed); the URL param carries the same slug per the sibling contract, and the fixture asserts the attribute exists. Recorded for review.
- N2 (refines D5): the fixture page uses the real GTM snippet with a fake container id and Playwright `page.route` fulfills `**/googletagmanager.com/gtm.js**` with a local stub that emulates the Page View trigger + GA4 tag (records to `window.__leads`). This exercises production wiring — seed, snippet, container URL evaluation — with no external network.
- N3 (refines D6): pass fixtures (`structural-pass`, `clarity-disabled-pass`) model the new mapping faithfully — `Pageview - Thank You - Contact Form` replaces the formSubmission trigger, `CE - form_submit` is removed, `dlv - form_location` added, the generate_lead tag gains eventParameters + `oncePerEvent`; imports regenerated with `serialize-gtm-import.js`. Fail fixtures get a minimal `form_submit`→`newsletter_signup` rename preserving each named failure mode.
- N4 (repair, refines D3/D5): review-B F1 found the seed unreferenced — the sibling shipped `kit/thank-you.astro` after this leaf's base without it. Repair: the seed moves INTO `kit/thank-you.astro` as `<script is:inline slot="head">` (the layout's head slot renders last in `<head>`, after the Analytics/GTM snippet); `kit/thank-you-lead-seed.js` is deleted and the template is the single source — byte-identical finalize copies carry it with no extra step. The fixture extracts the seed from the template by regex on that exact tag and fails loudly when absent; the fixture page now mirrors production (`<main id="main-content">` + `BAKED_FORM_KEY` body script, no static `data-form-key`). Also repaired: `form_location` is omitted from the push when the param is absent (was `''`); the `generate_lead` Page View note in `gtm.md` becomes numbered item 5 `Goal Trigger` (Naming Convention renumbered to 6); spec asserts `data-form-key` equals the submitted key and `form_location` presence/absence.
