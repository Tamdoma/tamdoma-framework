# Merged: preview traffic under 29c

Sources: host-A.md, host-B.md, host-C.md. 2026-10-04, HEAD 89714d0ae.

## Agreed
- M1 (A,B,C) The URL worry is settled. GTM container creation sends no URL. GA4 `defaultUri` is an editable label, not a host allowlist (`resolve-target.md:153-157,169-173`). Putting the production URL in early is correct. (C) Today it holds the workers.dev URL, so 29c fixes it.
- M2 (A,B,C) Preview visits do count today. No host condition in the generated container (`goal-to-gtm.md:51-59`, real D&R `gtm-desired-state.json`), none in either component (`gtm.md`, `ga4-direct.md`), `debug` only logs.
- M3 (C, A verified) The exposure is not new. Today `analytics-apply-execute` (:211) already runs before `site-client-review` (:218), so the tag is live on workers.dev during review. 29c adds only the operator's own checks between deployment-bringup and execute.
- M4 (A,B,C) Build-time switch is out. One Workers build serves both hosts.
- M5 (B,C) Any site-side guard (GTM trigger condition or component host check) stops the tag on workers.dev, which breaks the landing-page live check `verify-offer-tracking.ts --base-url {live_url}` (`offer-import-verify.md:63-76`). A's H2 fails on this and on ga4-direct. A withdraws H2.
- M6 (A,B,C) A "production host only" check in site code can silently stop real tracking when the host differs (www vs apex, second domain, wrong SITE). Worst failure on the table.
- M7 (B,C) GA4 has a native hostname data filter (Google support 16608575, 10108813). It covers both providers, needs no site or container change, keeps the live check working. It is set by hand in the GA4 admin screen (no Admin API resource found), takes effect in 24-36h, hides GA4 data only (not Clarity or Ads tags).

## Split
- S1 Default: do nothing (A,C) vs GA4 filter (B).
- S2 Filter form: exclude `workers.dev` (C, A agrees: same value for every client, failure is a few extra test visits) vs include-only the production host (B: precise, but a missed host drops real data, same failure as M6).

## After rebuttals
- (A,B,C) S1 settled: do nothing by default. B moved. The filter is optional and can be added any later day without touching site or container.
- (A,B,C) S2 settled: if a filter is wanted, exclude `contains workers.dev`. (C) Google's pages show the hostname filter as exclude only, and active filters drop data permanently.
- (B) M5 qualified: a site-side guard breaks the offer check when that check's `live_url` is workers.dev, which it is in create mode (`advertising-landing-page.md:878`, C).
