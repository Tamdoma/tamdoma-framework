# Design: ajax-mode-retirement

## Binding decisions, verbatim
### formspark-static-lead/forks/ajax-retirement.md · Taken
2026-09-18 operator: "1a delete ajax". Full removal of `ajax` from the subroutine, `forms-config` enum, validator Step 3, fixture cases and pages, and the library wiring rules; the validator keeps `ajax-json-headers`/`ajax-json-body` only as its probe transport. Foreclosed: a refused-but-declared `ajax` schema value.
### formspark-static-lead/forks/sequencing.md · Taken
2026-09-18 operator: "7a". Run in parallel with `astro-mpa-generation`; the implementer rebases on `gtm.md`, `config-schema.yaml`, `analyze-requirements.md`, `apply-config.md` when that leaf merges. Foreclosed: `blocked-by` on astro-mpa-generation.
Note: `astro-mpa-generation` merged 2026-09-18 14:22Z before this handoff; branch from main, no rebase pending.
### Excluded here
lead-signal.md and thank-you-pages.md decisions belong to thank-you-page-archetype and thank-you-lead-trigger.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: the existing formspark fixture suite is the end-to-end check; its Playwright trace is the artifact. Negative test: a `forms.yaml` with `mode: ajax` fails schema validation. No consumer repo is read or edited. Agent-owned. No secrets: the fixture serves local stubs.

## Leaf architecture
Owned surfaces: `_shared/subroutines/forms/formspark.md`, `_shared/schemas/forms-config.md`, `_shared/subroutines/validation/form-integration.md`, `_shared/libraries/formspark/INDEX.md`, `_shared/subroutines/validation/fixtures/formspark/`.
Interfaces: `forms-config-v1` entry without `mode`; subroutine input table without `mode`.
Exclusions: `_redirect`/`_error`/`_append` emission and thank-you page generation (thank-you-page-archetype); GTM triggers and the `form_submit` listener (thank-you-lead-trigger); consent changes (us-jurisdiction-default).
Dependencies: none. thank-you-page-archetype edits the same subroutine's Step 3 static branch; hunks are separate, no ordering.
Credentials: none.
