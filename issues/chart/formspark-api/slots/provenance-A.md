# Provenance notes, Slot A

Date: 2026-10-08. Written before reading provenance-B.md conclusions in detail; evidence re-checked after.

## Q1 token and agency record
- Token: FORMSPARK_TOKEN as ambient env for every build process, read through an integrations profile with `credentials.api_key_env` and no env_file, like `integrations/lens/config.yaml`. Evidence `integrations/_internal/profiles.ts` (ambient overrides file). Precedent for env-name-only provisioning: `arch-create-analytics-config/subroutines/api/check-credentials.md` (GOOGLE_OAUTH_* stay env-only, missing names reported, never values).
- Agency record: one file in the framework repo `.spec/shared/business/integrations/formspark-agency.yaml`, path given to consumers as a non-secret setting env. Consumer copies would break the one-record rule taken in account-binding.
- Rollover is rare (every 100 forms). A file lock on the record path around select/create/read-back is enough. No service.

## Q2 per-form record
- One receipt per client repo: `/.spec/shared/business/integrations/formspark.yaml`, following the `google-analytics.yaml` precedent in the same folder. Entries keyed by logical form key: form_id, workspace_id, protection (pending | ready), botpoison_public_key.
- It replaces both `form-access-key.txt` paths (shared and per-offer). Six caller files reference that name (forms-config schema, forms/formspark, validation/form-integration, page-assembly, offer-reservation, advertising blueprint). They change anyway because the content changes from operator-typed text to a parsed record.
- Provisioning runs once in build prep before page batches. Page workers only read ready entries. forms/formspark stays the wiring step. finalize stays the only forms.yaml writer.
