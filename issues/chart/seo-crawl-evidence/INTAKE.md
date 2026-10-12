# Intake: seo-crawl-evidence

## Scope
Technical SEO audits report schema findings only from demonstrably captured structured data, and carry per-URL lab performance and a truthful field-data status for every eligible crawled page.

#219 is a feature request; charting it is the operator's choice (A).

Grouping approved by operator 2026-10-12 ("1a"): seven charts from the 17 reports pulled 2026-10-12.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#218
- GitHub: Tamdoma/tamdoma-framework#219
- Operator: 2026-10-12 chart-issues door

## Source: Tamdoma/tamdoma-framework#218
# seo-spider pull always marks structured data as not_captured, so technical SEO audits never see a site's schema

Source: Tamdoma/tamdoma-framework#218
URL: https://github.com/Tamdoma/tamdoma-framework/issues/218

Unverified intake.

## Observation
The `technical-seo-audit` blueprint cannot audit structured data (schema / JSON-LD). `integrations/seo-spider/shared.ts:690` hardcodes `structured_data_extraction: 'not_captured'` in every crawl manifest, and the analysis phase then gates the `structured-data` handler to `data_not_available`.

On a crawl of `https://callbullseye.com` (`seo/callbullseye-com/crawls/2026.10.10.02.19.03/`), `structured_data_all.csv` had 156 rows but 0 schema types on every page. The only Screaming Frog profile on the VPS is `js-rendered.seospiderconfig`, and new profiles can only be made in the Screaming Frog GUI over RDP.

A manual check of the same 156 live pages found JSON-LD on all of them, including issues a client audit must report: self-assigned `aggregateRating` on `Product` schema across 22 service pages, conflicting opening hours, and an incomplete main `LocalBusiness` entity. None of this reached `findings.json` or `remediation-plan.md`.

## Location
`integrations/seo-spider/shared.ts:690` (pull), `test-audit-technical-seo` analysis (`validation/spider-findings-ingest`), VPS crawl profiles.

## Reproduction
1. Run `bun run integration seo-spider pull --url <any site with JSON-LD>`.
2. Read the crawl `manifest.json`: `structured_data_extraction` is `not_captured`.
3. Run the analysis phase: structured data is reported only as a Data Gap.

Frequency: every crawl.

## Expected behavior
The crawl captures structured data (a profile with JSON-LD/Microdata/RDFa extraction and validation enabled, plus the structured-data exports), the manifest reports the real extraction state, and the analysis produces schema findings in the remediation plan.

## Urgency
High for client audits. Schema problems that can trigger a Google manual action are silently missing from the deliverable. Workaround: fetch and parse JSON-LD from live pages by hand, outside the skill, which leaves the remediation plan without a schema section.

## Source: Tamdoma/tamdoma-framework#219
# Technical SEO audits have no page speed data: add PageSpeed Insights (with an API key) for every crawled page

Source: Tamdoma/tamdoma-framework#219
URL: https://github.com/Tamdoma/tamdoma-framework/issues/219

Unverified intake.

## Observation
The `technical-seo-audit` blueprint produces no page speed or Core Web Vitals findings. The analysis registers a `pagespeed` handler, but the crawl never produces a PageSpeed:All export, so the remediation plan only lists page speed under Data Gaps. On the callbullseye.com audit (crawl `seo/callbullseye-com/crawls/2026.10.10.02.19.03/`), `data_not_available` was emitted for `pagespeed` and the plan says "Connect the PageSpeed Insights API and export PageSpeed:All".

A manual follow-up hit two blockers:
- Calling the PageSpeed Insights v5 API without a key returned `429 RESOURCE_EXHAUSTED` ("Quota exceeded for quota metric 'Queries' and limit 'Queries per day'", `quota_limit_value: "0"`) on every request. Keyless use is not viable.
- Real-user Core Web Vitals (CrUX field data) also need a key.

A local Lighthouse 12.8.2 run on 4 page types showed mobile performance 38–50 and mobile LCP 4.5–18.8 s on that site. That is a material client finding the audit would otherwise miss.

## Location
`test-audit-technical-seo` (crawl phase and `validation/spider-findings-ingest` `pagespeed` handler), `integrations/seo-spider` crawl config/export tier, environment config for a Google API key.

## Reproduction
1. Run the technical-seo-audit blueprint on any site.
2. Read `remediation-plan.md` Data Gaps: `pagespeed` is `absent`.
3. Call `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<url>&strategy=mobile` without a key: HTTP 429.

Frequency: every audit.

## Expected behavior
Page speed is part of every technical SEO audit. A PageSpeed Insights API key is configured (env var), the crawl's Screaming Frog PageSpeed Insights integration (or a direct PSI step) runs on all crawled HTML pages for mobile and desktop, and the analysis turns lab metrics, CrUX field Core Web Vitals and the main opportunities into ranked findings in `findings.json` and the remediation plan.

## Urgency
Medium to high for client audits. Speed and Core Web Vitals are standard expectations in a technical SEO audit, and their absence leaves a visible gap. Workaround: run Lighthouse locally on a few sample pages by hand, which gives lab data only, no field data, and no full-site coverage.

## Source: operator 2026-10-12
46 new issues pulled. We need to consolidate and chart them out. Are they all new? When were they submitted? Use slot b consultant (active in this herdr tab already)

Slot b  wrote it now, so get it and consolidate

1a | 2a |

## Agent findings
Opening map by A and B at 23cd3d8c9, 2026-10-12: [map-merged](../audit-dispatch-contracts/slots/map-merged.md), [map-A](../audit-dispatch-contracts/slots/map-A.md), [map-B](../audit-dispatch-contracts/slots/map-B.md).


