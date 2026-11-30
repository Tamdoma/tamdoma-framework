# Signposts & Operator Needs — Slot C (`google-ads-tags`)

Lock respected (`issues/chart/google-ads-tags/forks/seed-decision-948.md`): `ga4_import` stays canonical; native tags wait for a client-supplied AW ID + labels; done requires configure, publish, and readback via `arch-create-analytics-config`.

## Signpost Questions

1. **Chart handoff timing & dirty `ga4_import` baseline** (`issues/chart/google-ads-tags/INTAKE.md`; `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`):
   - A) Chart against the uncommitted `google_ads` contract and hold implementation until `ga4_import` lands on `main` and a client supplies AW ID/labels.
   - B) Split into two leaves once `ga4_import` lands: fixture-verified code first, live GTM publish/readback leaf gated on a client AW ID.
   - C) Defer/drop charting until a client AW ID arrives and `main` carries `ga4_import`.
   - **Rec:** A (honors lock without merging unproven live GTM tag shapes). **Steers:** chart disposition/hold, leaf split, Akrogon handoff order, and base branch contract.

2. **Method coexistence & blueprint scope** (`.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`):
   - A) Exclusive `method: native_tags` (skips `googleAdsLinks` check; GTM-only; halts on `ga4-direct`), scoped to `advertising-landing-page` first.
   - B) Exclusive `native_tags` accepted on any GTM blueprint whenever `google_ads` is present in `google-analytics.yaml`.
   - C) Dual `both` mode running `awct` alongside `ga4_import` and `googleAdsLinks` verification.
   - **Rec:** A (prevents double-counted conversions and matches current blueprint gate). **Steers:** `googleAdsSchema` in `apply-gtm-api.ts`, `ADS_LINK_MISSING`, `ensureKeyEvents`, `subroutines/apply/declined-import.md`, and `ga4-direct` rejection.

3. **Consent posture for native Ads tags** (`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`; `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`):
   - A) Strict fail-closed: native tags require `advertising: on` (`consent.ad_signals: true`), forcing deny-first `simple_banner`/`external_cmp` in every region including `[us]`.
   - B) Allow `mode: none` with ad signals granted on record-confirmed `[us]`-only sites; keep deny-first for `[eu, uk, br, us_ca]` or `[]`.
   - C) Keep A plus emit `url_passthrough`/`ads_data_redaction` in `consent-lifecycle.md` for denied sessions.
   - **Rec:** A (matches shipped `ga4_import` and `dev-build-astro/scripts/verify-script-execution.js` consent matrix). **Steers:** `ad_tag_risk`/`ADS_CONSENT_MISSING`, `consent-lifecycle.md`, Astro consent gates, and GTM `consentSettings` on `awct`/`gclidw`.

4. **Label-to-goal mapping & `awct` payload depth** (`.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`; `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`; `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js`):
   - A) Fixed landing-page pair (`generate_lead`, `phone_call`) keyed by event name; basic `awct` (`conversionId` + `conversionLabel` only).
   - B) Arbitrary event-to-label map (`labels: { <ga4_event>: "<label>" }`) against derived `conversion.md` goals; basic `awct`.
   - C) Arbitrary map + conversion value/currency + Enhanced Conversions user-data wiring.
   - **Rec:** B (handles `generate_lead`/`phone_call` without hardcoding two events, while deferring PII/EC). **Steers:** `google-analytics.yaml` schema, `goal-to-gtm.md` tag synthesis, `serialize-gtm-import.js`/`verify-gtm-import.js` checks, and `dev-build-astro` dataLayer scope.

5. **`gclid` / click-ID handling boundary** (`.claude/skills/_shared/libraries/formspark/source-fields.html`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`):
   - A) GTM Conversion Linker (`gclidw`) on All Pages only — no Astro or Formspark edits (first-party `_gcl_aw` cookie covers web `awct`).
   - B) `gclidw` + capture `gclid`/`gbraid`/`wbraid` in `formspark/source-fields.html` hidden inputs for CRM/offline import.
   - C) `gclidw` with cross-domain linking + client-side `url_passthrough`.
   - **Rec:** A (delivers native web conversion attribution inside `arch-create-analytics-config` without form-layer churn). **Steers:** whether `dev-build-astro` and Formspark enter scope, `gclidw` parameters, and form-delivery tests.

6. **Readback & verification boundary** (`.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`):
   - A) GTM `versions:live` readback (`contentDiff` proves `awct` ID/labels + `gclidw` live) + static CSP contribution check (`googleadservices.com`, `googleads.g.doubleclick.net`).
   - B) A + headless browser proof in `dev-build-astro` that `awct` beacons clear compiled CSP after consent grant.
   - C) A + Google Ads API readback verifying conversion actions exist/enabled in the Ads account.
   - **Rec:** B if `dev-build-astro` is in scope, else A (reuses existing GTM/GA4 OAuth scopes; avoids Ads API developer token). **Steers:** OAuth scope expansion, `apply-gtm-api.ts` output/readback schema, `security-hints.md` CSP origins, and Astro runtime gates.

## Operator-Only Needs

- **Client AW ID & conversion labels** (`AW-<digits>`, per-event labels, `source` line): trigger build under lock and parameterize `awct`; goes in `/.spec/shared/business/integrations/google-analytics.yaml` under `google_ads` (non-secret public IDs).
- **Privacy-context amendment** (`advertising: on`, `consent_scope.regions`): authorize ad consent and clear `ADS_CONSENT_MISSING`; goes in `/.spec/shared/business/privacy-context.yaml` via `admin-amend-business-records`.
- **Live GTM publish approval & OAuth creds** (existing GTM/GA4 scopes, Publish permission on a client or sandbox container): prove live `apply-gtm-api.ts` publish + readback; secrets stay in gitignored `.env`, container ID in `google-analytics.yaml` (`gtm.workspace_containers.<ws>`).
- **Land uncommitted `ga4_import` tree** (410 dirty paths per `INTAKE.md`): commit/merge to framework `main` so leaves branch from the real `google_ads` baseline.
- **Google Ads API developer token, `adwords` OAuth scope & MCC access** *(only if Q6 = C)*: Ads-side conversion action readback; goes in `.env` and Google Cloud OAuth consent screen (`google-oauth.md`).
- **Sandbox/container hygiene & retention**: remove or isolate test `AW-` tags after live proof; keep `outputs.json`/`api-log.md` free of secrets (`kit/contracts.md`).
