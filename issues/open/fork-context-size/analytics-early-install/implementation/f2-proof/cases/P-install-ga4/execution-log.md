# P-install-ga4 — execution log

Inputs: see handoff.json. offer_slug absent. Config: container.type=ga4-direct (fixture copy, unmodified). Integrations: ga4.measurement_id=G-F2PROOF123 only.

Route order executed: consent-lifecycle -> ga4-direct -> gtm -> apply-config.

## analytics/consent-lifecycle
- regions=[us_ca] -> consent_required = false (non-empty, no eu/uk/br).
- mode=none, default=granted -> emit analytics-only granted default before provider config; closure valid (granted default + consent not required). No HALT.
- Output consumed by ga4-direct step.

## analytics/ga4-direct
- offer_slug absent -> proceed. container.type=ga4-direct -> proceed.
- Step 1: wrote src/components/Analytics.astro verbatim from the doc's code block; consent-lifecycle granted-default block embedded where the doc's placeholder comment says; custom cta_click delegated handler appended (tracking.custom_events has cta_click/[data-track-cta]).
- Step 3: BaseLayout.astro gained import + <Analytics debug={import.meta.env.DEV} /> in <head> (once).

## analytics/gtm
- offer_slug absent -> read config; container.type is not gtm -> ended, logged "not applicable".

## analytics/apply-config
- Config valid ($schema analytics-config-v1, container.type ga4-direct).
- Resolved integrations.ga4.measurement_id = G-F2PROOF123 -> matches ^G-[A-Z0-9]+$, not denylisted.
- Wrote src/data/analytics.public.json {"ga4_measurement_id":"G-F2PROOF123","spa_mode":false}.
- Step 3 check: src/layouts/ exists, BaseLayout.astro present.
- Verify checklist: all items pass (component exists, imports sink, no hardcoded ID, layout mounts once, dataLayer before gtag.js, granted default analytics-only, delegation used, spa_mode=false branch emitted).

## Build + verifiers
- SITE=https://f2-proof.example bunx astro build -> success, 6 pages (build.log).
- verify-analytics-id.js -> "analytics-id-presence: ok", exit 0. dist emits gtag/js?id=G-F2PROOF123.
- verify-consent-lifecycle.js -> "consent-lifecycle: ok", exit 0.
