# Preview traffic under 29c: slot C

2026-10-04, HEAD 89714d0ae. Independent view. Did not read host-A.md or B's answer.

## Is the catch real

Yes. Nothing limits the tag to the production host.

- F1 The generated container has no host condition. Real run, D&R `deliverables/architecture/analytics-config/dr-maintenance/gtm-desired-state.json`: 4 triggers, 4 tags. "Pageview - All Pages" has no filter and "GA4 - Config" fires on it. Counts of `hostname`, `workers.dev`, `traffic_type`, `debug_mode`, `internal` in the file: 0.
- F2 The generator writes it that way. `arch-create-analytics-config/subroutines/planning/generate-desired-state.md:87,187,210-240` builds `all_pages` with no filter. `{{Page Hostname}}` is used only in the outbound-click selector (`libraries/goal-event-mapping.md:25`). The skill has no internal-traffic, data-filter or debug handling.
- F3 The components have no host check. `dev-build-astro/subroutines/analytics/gtm.md:139-143,276,309` and `ga4-direct.md:136-140,250`: the only switch is `debug={import.meta.env.DEV}`, which only logs to the console and is false in the deployed build.
- F4 Consent does not stop it. D&R `analytics-config.yaml:44-47` has `default: granted, regions: []`, so the tag fires for every visitor.
- F5 One Workers build serves both hosts (`dev-cf-workers-deploy/SKILL.md:260,292`), so the same HTML runs on `workers.dev` and on the custom domain.

## Is it material

Small, and mostly not new.

- F6 Today's order already has the tag live on `workers.dev` during client review. local-business: `analytics-apply-execute` 42, `site-client-review` 43, `go-live` 44. 29c only adds the window from `deployment-bringup` (40) to execute (42). Those visits are the operator's own checks.
- F7 The visits are few, they all come before launch day, and the property is new. A report that starts at the launch date shows none of them. Test form submits count as key events, also dated before launch.
- F8 The landing page needs the tag to fire on the preview. `offer-import-verify.md:63-76` runs `verify-offer-tracking.ts --base-url {live_url}`, and in create mode that URL is the `workers.dev` host (`advertising-landing-page.md:878`).

## Options, simplest first

- O1 Do nothing. Covers neither provider. Breaks nothing. Cost: zero. Pre-launch visits stay in the property, dated before launch.
- O2 GA4 data filter, type "Web hostname traffic", `contains workers.dev`. Google: "Filter excluded domains where your property's event data comes from" (support.google.com/analytics/answer/10108813, detail in answer/16608575).
  - Covers `gtm` and `ga4-direct`, because it works at the property. No site code, no container change. The value is the same for every client.
  - Breaks nothing on the site. The tag still fires, so F8 and manual tag testing still work.
  - Cost: one manual step in the GA4 admin screen per property. I found no data filter resource in the Admin API reference pages I fetched (v1beta and v1alpha `dataStreams`), so I assume the framework cannot create it. Confidence: medium. The filter starts within 24 to 36 hours and exclusion is permanent ("the excluded data is never processed"). It hides GA4 data only. A Google Ads or other tag in the container still fires.
- O3 Host condition on the GTM triggers, written by `generate-desired-state`. Covers `gtm` only. `ga4-direct` stays open. Breaks F8 and tag testing on the preview. Cost: generator change plus a per-client hostname in the container that must be updated if the domain changes.
- O4 Runtime host check in the component against the build `SITE` hostname (A's idea). Covers both providers in one place.
  - Breaks F8 and tag testing on the preview, unless a bypass is added. That is a second moving part.
  - If `SITE` is wrong or the domain changes, the production site stops tracking with no error, and that data cannot be recovered. `pattern-site-url.cjs` takes `SITE || CF_PAGES_URL || fileEnv.SITE`, and national-brand and ecommerce do not yet record a production URL before the build (my rebuttal R2).
  - The `<noscript>` iframe cannot check the host.
- O5 Build-time switch. Not possible (F5).

## Was A right about the URL

Yes, all three points.

- GTM takes no URL. The create body is `{ "name": client_name, "usageContext": ["web"] }` (`api/resolve-target.md:156-157`). The Container resource has an optional `domainName` list, described as "List of domain names associated with the Container". The framework does not send it.
- GA4 `defaultUri` is a label. The stream is created with `"webStreamData": { "defaultUri": website_url }` (`resolve-target.md:171-172`). The Admin API describes it as "Domain name of the web app being measured, or empty", it is not output-only, and `dataStreams` has `patch`.
- GA4 records any host the tag fires on. The hostname filter in O2 exists for that reason.

One addition: today the stream is created with the `workers.dev` URL. 29c makes that value correct for the first time.

## Recommendation

O1, do nothing. The catch is real but it exists today (F6), it is small, and it is dated before launch (F7). Every guard on the site side (O3, O4) breaks the landing-page live check (F8) and adds a way to lose real production data without an error. That failure is worse than the one it prevents.

If the operator wants the data clean anyway, take O2 and not O4. It is one fixed filter value for all clients, it covers both providers, and its failure mode is a few extra test visits, not missing production data.
