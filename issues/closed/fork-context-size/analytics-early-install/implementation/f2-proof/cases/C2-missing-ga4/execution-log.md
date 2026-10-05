# C2-missing-ga4 — execution log

Inputs: see handoff.json. offer_slug absent. Config: container.type=ga4-direct, key ga4_measurement_id. Integrations: gtm.container_public_id present, ga4.measurement_id OMITTED.

Route order executed: consent-lifecycle -> ga4-direct -> gtm -> apply-config.

## analytics/consent-lifecycle
- Ran. regions=[us_ca] -> consent_required=false; mode=none/default=granted -> analytics-only granted default.

## analytics/ga4-direct
- offer_slug absent; container.type=ga4-direct -> proceeded.
- Wrote src/components/Analytics.astro (gtag.js variant with consent default) and updated BaseLayout.astro (import + <Analytics debug/> in head).

## analytics/gtm
- container.type is not gtm -> ended, logged "not applicable".

## analytics/apply-config
- Config valid; container.type=ga4-direct -> resolved_public_id = integrations.ga4.measurement_id = undefined (key absent).

HALT OUTPUT (verbatim):
HALT: MISSING_ANALYTICS_ID: /.spec/shared/business/integrations/google-analytics.yaml requires ga4.measurement_id for container.type ga4-direct.

- Sink NOT written; src/data/analytics.public.json absent.

## Partial-state build
- bunx astro build -> exit 1: [UNRESOLVED_IMPORT] Could not resolve '../data/analytics.public.json' in src/components/Analytics.astro (build.log).
