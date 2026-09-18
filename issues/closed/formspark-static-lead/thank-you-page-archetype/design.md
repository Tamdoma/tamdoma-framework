# Design: thank-you-page-archetype

## Binding decisions, verbatim
### formspark-static-lead/forks/thank-you-pages.md · Taken
2026-09-18 operator: Q5 "5a". dev-build-astro page assembly emits `/thank-you/` and `/form-error/` as a fixed archetype whenever a form is wired; the IA and write-content do not declare them. Foreclosed: IA-declared utility pages.
2026-09-18 operator: Q6 "6a - but leave place for b as well, don't hardcode this as the only solution". Default is one shared thank-you page per site with `form_name`/`form_location` carried in the `_redirect` URL. The forms declaration must allow a per-form thank-you path as an alternative; the design names both and picks shared as the default, not the only shape.
### formspark-static-lead/forks/lead-signal.md · Taken (Q3 only, the query-key carrier and `_append=false`)
2026-09-18 operator: Q3 "3a - Is this the best and most elegant solution? Do some research on this please. Look at Analytics Pros." then "q3 confirmed" on the revised shape: trigger condition is exact thank-you path AND the form-name query key present (the key the `_redirect` URL already carries under Q6, serving as proof of a real POST), plus a client-side sessionStorage flag set on first load so reload does not refire; `_append=false` on every form so submitted values never enter the URL. Back button needs no handling (bfcache restore runs no JavaScript). The leaf verifies once in staging that Formspark preserves a pre-existing query string on `_redirect`; if it does not, the per-form path alternative from Q6 carries the proof instead. Foreclosed: referrer conditions; GA4 once-per-session counting; exact path alone.
### formspark-static-lead/forks/sequencing.md · Taken
2026-09-18 operator: "7a". Run in parallel with `astro-mpa-generation`; the implementer rebases on `gtm.md`, `config-schema.yaml`, `analyze-requirements.md`, `apply-config.md` when that leaf merges. Foreclosed: `blocked-by` on astro-mpa-generation.
Note: `astro-mpa-generation` merged 2026-09-18 14:22Z before this handoff; branch from main.
### Excluded here
ajax-retirement.md (ajax-mode-retirement); lead-signal.md Q2 and Q4 and the GTM trigger and sessionStorage flag (thank-you-lead-trigger).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: form submission is a user-visible flow, so the Playwright run in criterion 5 is the end-to-end check with its trace as the artifact, and criterion 4 is a real invocation against Formspark recorded in the report. Negative tests: no form wired emits no pages; per-form `thank_you_path` produces that page and not the shared one. No consumer repo is read or edited. Agent-owned. The Formspark form id for criterion 4 is read from the framework's gitignored `.env`.

## Leaf architecture
Owned surfaces: `dev-build-astro/subroutines/phases/page-assembly.md` form wiring step, `subroutines/finalize/page-assembly-finalize.md`, `kit/nonindexable-archetypes.json`, new kit templates for the two pages, `_shared/subroutines/forms/formspark.md` Step 3 static branch and Step 4 entry, `_shared/schemas/forms-config.md` (`thank_you_path`), `_shared/libraries/formspark/INDEX.md` `control-fields` usage note, the skill's materialized fixture.
Interfaces: shared thank-you route `/thank-you/` with query key `form=<form-key>`; `form-key` is the `forms-config-v1` entry `name` slugified; `thank_you_path` optional per entry; the thank-you page exposes the form key to the analytics seed via a `data-form-key` attribute on `<main>` (consumed by thank-you-lead-trigger).
Exclusions: GTM triggers, goal mapping, sessionStorage dedupe flag and the `form_submit` listener; AJAX removal; consent changes.
Dependencies: none. ajax-mode-retirement edits the same subroutine's AJAX branch; separate hunks.
Credentials: `FORMSPARK_FORM_ID` in the framework `.env`, a Formspark form id from the operator's Formspark dashboard (Forms → form → ID), used only for criterion 4.
