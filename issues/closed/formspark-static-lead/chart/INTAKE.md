# Intake: formspark-static-lead

## Scope
Destination: framework form wiring emits one mode (static POST with thank-you and error redirects), the lead goal is a thank-you Page View, the thank-you and error pages are generated pages, and the retired AJAX surface is gone from the subroutine, schema, validator and fixtures. One issue with parallel leaves per surface.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#23

## Source: Tamdoma/tamdoma-framework#23
# Formspark forms: make static POST + thank-you redirect the only mode, retire AJAX; bind the lead goal to a thank-you Page View

Source: Tamdoma/tamdoma-framework#23
URL: https://github.com/Tamdoma/tamdoma-framework/issues/23

Unverified intake.

## Observation
The AJAX Formspark form mode shipped by `forms/formspark` v1 (JS `fetch` submit + `dataLayer.push({event: 'form_submit'})` + GTM `CE - form_submit` trigger) produced double `generate_lead` counts in GA4 on the dr-maintenance site. Static review of the site bundle, the GTM container (4 tags, 1 trigger, Once per event, no gtag.js) and the Botpoison SDK found exactly one push per submission, so the extra hit was never located. The design itself makes the lead signal depend on nothing else in the page or container also emitting a form event.

Consumer-side fix applied in the dr-maintenance repo and verified with one live submission (redirect landed on `/thank-you/`, clean URL, dataLayer seed at index 0, GTM loaded after it):
- Form is a plain HTML POST to Formspark. Botpoison static mode (`data-botpoison-public-key`) is the only submitter. No submission JavaScript.
- Hidden control fields: `_redirect` (absolute thank-you URL), `_error` (absolute error-page URL, required so rejections do not land on thank-you and count as leads), `_append="false"` (default appends every submitted field to the redirect query string, leaking PII into the URL and GA4 `page_location`).
- Two new noindex pages excluded from the sitemap: `/thank-you/` and `/form-error/`.
- The thank-you page pushes `{ form_name, form_location }` onto the dataLayer before the GTM snippet (new `BaseLayout` prop `dataLayerSeed`) so `dlv - form_name` / `dlv - form_location` resolve on the first Page View.
- `GA4 - generate_lead` fires on a Page View trigger `Page Path equals /thank-you/`. `CE - form_submit` and the `form_submit` custom event are removed.
- `forms.yaml` entry uses `mode: static`.

The consumer copy of `.claude/skills/_shared/subroutines/forms/formspark.md` was rewritten to v2.0.0 with this as the only mode (inputs `thank_you_path`, `error_path`, `analytics_form_name`, `analytics_form_location`; Step 3 emits the three control fields; Step 4 emits both landing pages; Step 5 emits `mode: static`; `INVALID_MODE` return dropped). `.claude/` is upstream-preferred so this is lost on the next framework merge unless upstreamed.

## Location
- `.claude/skills/_shared/subroutines/forms/formspark.md`
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (rules `control-fields`, `static-post`, `botpoison`)
- `.claude/skills/_shared/schemas/forms-config.md` (`mode` enum)
- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/skills/arch-create-analytics-config` (form-submission goal currently assumes a custom event; should accept `thank_you_path` and emit a Page View trigger)
- `.claude/skills/dev-build-astro` (page assembly must emit thank-you and error pages and the pre-GTM dataLayer seed)
- Consumer reference: dr-maintenance `website/src/components/form-elements/FormQuoteRequest.astro`, `website/src/pages/thank-you.astro`, `website/src/pages/form-error.astro`, `website/src/layouts/BaseLayout.astro`, deliverable `.spec/workspaces/website/deliverables/architecture/analytics-config/dr-maintenance/gtm-container-import.json`

## Reproduction
Build a site with `forms/formspark` v1 in `ajax` mode, wire `GA4 - generate_lead` to `CE - form_submit`, submit the form once with GA4 DebugView open. Observed on dr-maintenance: two or three `generate_lead` hits per submission, consistently. Not reproduced in isolation.

## Expected behavior
Framework emits only the static POST + redirect pattern above. AJAX mode and form-side custom events are removed from the subroutine, the schema enum, the validator and the analytics skill. The lead goal is a Page View trigger on the thank-you path, with `form_name` / `form_location` seeded before the container loads.

## Urgency
Medium. Every consumer built with the AJAX mode over-reports leads. Workaround: apply the consumer-side changes above by hand and edit the GTM container manually.

## Agent findings
- The framework's `form_submission` goal maps to a GTM native **Form Submission** trigger on `form[data-track-form]` (`goal-event-mapping.md:18,56-70`, `generate-desired-state.md:195-198`), not the `CE - form_submit` custom-event trigger the reporter's container used. The framework separately emits a document-level `submit` listener pushing `{event: 'form_submit'}` (`dev-build-astro/subroutines/analytics/gtm.md:225-243`, mirrored in `spa-tracking.md:125-137` and `config-schema.yaml:238-243` `tracking.custom_events`). GA4 Enhanced Measurement's automatic event is also named `form_submit`. Two framework signals plus one Google signal share one name; the reporter's double count was never located.
- `forms/formspark.md` v1.0.0 has `mode` enum `static|ajax` (:27), an INVALID_MODE return (:110), and a usage example defaulting to `mode: ajax` (:119). `forms-config.md:42` carries the same enum. `validation/form-integration.md:44-63` Step 3 inspects AJAX submission code; Step 5's direct probe uses library rules `ajax-json-headers`/`ajax-json-body` as the validator's own server-side transport, independent of the site's mode.
- Playwright fixture `_shared/subroutines/validation/fixtures/formspark/` has 5 AJAX/mixed cases and 2 static cases; static cases assert navigation to `submitted.formspark.io`, not to a `_redirect` target.
- No skill emits a thank-you page today: grep of arch-create-ia, write-content, design-create-compositions, landing wireframe/copy skills finds none. `dev-build-astro/kit/nonindexable-archetypes.json` already lists `thank-you` and `confirmation` as noindex segments and `page-assembly-finalize.md:148-179` prunes them from the sitemap, so the noindex path exists once a page exists.
- `page-assembly.md:131` is the only caller of `forms/formspark`; `advertising-landing-page.md:1293` cites it in blueprint text.
- Open leaf `astro-mpa-generation` (check.fix, worktree diff inspected) edits `gtm.md`, `apply-config.md`, `analyze-requirements.md`, `config-schema.yaml`, `quickref.md`, `ga4-direct.md`. This chart touches `gtm.md` (dataLayer seed, form_submit listener), `config-schema.yaml` (custom_events), and analytics goal mapping.
- Formspark docs (customization/redirection, read 2026-09-18): `_append` appends submitted fields to the redirect query string by default; `_error` inherits `_redirect` when omitted; `_redirect` is ignored on AJAX. Botpoison SDK source (unpkg @botpoison/browser): static mode ends in native `form.submit()`, so control fields are honoured. Undocumented: where a spam-rejected or honeypot-rejected static POST lands; honeypot hits are "silently ignored", which may follow the success path to `_redirect` with no stored submission.
