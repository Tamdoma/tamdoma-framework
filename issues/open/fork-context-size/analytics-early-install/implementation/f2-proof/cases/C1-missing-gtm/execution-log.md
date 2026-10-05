# C1-missing-gtm — execution log

Inputs: see handoff.json. offer_slug absent. Config: container.type=gtm, public_id_sink.key=gtm_container_id. Integrations: ga4.measurement_id present, gtm.container_public_id OMITTED.

Route order executed: consent-lifecycle -> ga4-direct -> gtm -> apply-config.

## analytics/consent-lifecycle
- Ran. regions=[us_ca] -> consent_required=false; mode=none/default=granted -> analytics-only granted default. No HALT.

## analytics/ga4-direct
- offer_slug absent -> read config; container.type is not ga4-direct -> ended, logged "not applicable". (Provider entries run before apply-config in prose order, so gtm installs first — the prose's own order.)

## analytics/gtm
- offer_slug absent; container.type=gtm -> proceeded.
- Step 1: wrote src/components/Analytics.astro from the doc's GTM code block (dataLayer before gtm.js, consent block embedded, noscript slot retained).
- Step 2 (layout): used the doc's "Alternative: Explicit noscript placement" — import Analytics + analytics sink for gtmId, <Analytics debug/> in <head>, manual noscript iframe at top of <body>.
- Step 3: GTM setup instructions embedded in component header comment.

## analytics/apply-config
- Config valid; container.type=gtm -> resolved_public_id = integrations.gtm.container_public_id = undefined (key absent).

HALT OUTPUT (verbatim):
HALT: MISSING_ANALYTICS_ID: /.spec/shared/business/integrations/google-analytics.yaml requires gtm.container_public_id for container.type gtm.

- Sink NOT written; src/data/analytics.public.json absent.

## Partial-state build
- bunx astro build -> exit 1: [UNRESOLVED_IMPORT] Could not resolve '../data/analytics.public.json' in src/layouts/BaseLayout.astro (build.log). The provider-installed component/layout reference a sink apply-config never wrote — exactly why the halt exists.
