# Issue: formspark-static-lead

- [ajax-mode-retirement](ajax-mode-retirement/brief.md): remove the `ajax` Formspark mode from subroutine, schema, validator, library and fixtures.
- [thank-you-page-archetype](thank-you-page-archetype/brief.md): page assembly emits noindex thank-you and form-error pages; every form carries `_redirect`, `_error`, `_append=false`; shared page default with an optional per-form path.
- [thank-you-lead-trigger](thank-you-lead-trigger/brief.md): `generate_lead` on a guarded thank-you Page View with a once-per-session flag; the `form_submit` listener and custom event are deleted.
