# Design: thank-you-lead-trigger

## Binding decisions, verbatim
### formspark-static-lead/forks/lead-signal.md · Taken
2026-09-18 operator: Q2 "2a". `generate_lead` binds to a Page View trigger on the thank-you path; the native Form Submission trigger leaves `goal-event-mapping` for `form_submission`. Foreclosed: keeping the submit trigger.
2026-09-18 operator: Q3 "3a - Is this the best and most elegant solution? Do some research on this please. Look at Analytics Pros." then "q3 confirmed" on the revised shape: trigger condition is exact thank-you path AND the form-name query key present (the key the `_redirect` URL already carries under Q6, serving as proof of a real POST), plus a client-side sessionStorage flag set on first load so reload does not refire; `_append=false` on every form so submitted values never enter the URL. Back button needs no handling (bfcache restore runs no JavaScript). The leaf verifies once in staging that Formspark preserves a pre-existing query string on `_redirect`; if it does not, the per-form path alternative from Q6 carries the proof instead. Foreclosed: referrer conditions; GA4 once-per-session counting; exact path alone.
2026-09-18 operator: Q4 "4a". Delete the document `submit` listener in `gtm.md:225-243` and the `tracking.custom_events` `form_submit` entry in `config-schema.yaml:238-243`. Foreclosed: renaming it.
### formspark-static-lead/forks/thank-you-pages.md · Taken (route and carrier only)
2026-09-18 operator: Q5 "5a". dev-build-astro page assembly emits `/thank-you/` and `/form-error/` as a fixed archetype whenever a form is wired; the IA and write-content do not declare them. Foreclosed: IA-declared utility pages.
2026-09-18 operator: Q6 "6a - but leave place for b as well, don't hardcode this as the only solution". Default is one shared thank-you page per site with `form_name`/`form_location` carried in the `_redirect` URL. The forms declaration must allow a per-form thank-you path as an alternative; the design names both and picks shared as the default, not the only shape.
### formspark-static-lead/forks/sequencing.md · Taken
2026-09-18 operator: "7a". Run in parallel with `astro-mpa-generation`; the implementer rebases on `gtm.md`, `config-schema.yaml`, `analyze-requirements.md`, `apply-config.md` when that leaf merges. Foreclosed: `blocked-by` on astro-mpa-generation.
Note: `astro-mpa-generation` merged 2026-09-18 14:22Z before this handoff; branch from main.
### Excluded here
ajax-retirement.md (ajax-mode-retirement); page emission, control fields and the Formspark staging measurement (thank-you-page-archetype).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: lead measurement is a user-visible flow, so the Playwright run in criterion 4 is the end-to-end check with its trace as the artifact. Negative tests: reload, direct hit without the key. No consumer repo is read or edited. Agent-owned. No secrets: the fixture uses the local Formspark stub and a dataLayer observer.

## Leaf architecture
Owned surfaces: `arch-create-analytics-config/libraries/goal-event-mapping.md`, `subroutines/prep/analyze-requirements.md` goal mapping lines, `subroutines/planning/generate-desired-state.md` examples, `kit/config-schema.yaml` custom events, `kit/quickref.md`, `libraries/spa-tracking.md` form lines, `dev-build-astro/subroutines/analytics/gtm.md` listener block, the thank-you page analytics seed script in the kit template, the skill's materialized fixture.
Interfaces: consumes the thank-you route, `form` query key and `data-form-key` attribute defined by thank-you-page-archetype; for the fixture, this leaf materializes a minimal thank-you page with that attribute itself so the check runs without the other leaf merged. Trigger filter: Page Path equals route AND Page URL contains `form=`. sessionStorage key `lead:<form-key>`.
Exclusions: page emission, `_redirect`/`_error`/`_append`, `thank_you_path` schema; AJAX removal; consent.
Dependencies: none. Shares the route and key contract with thank-you-page-archetype by literal value above.
Credentials: none.
