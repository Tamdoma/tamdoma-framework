# Slot A: preview traffic under 29c

2026-10-04, HEAD 89714d0ae.

## Evidence
- E1 The URL in settings: GTM container creation takes no URL. The framework sends one URL, GA4 stream `defaultUri` (`arch-create-analytics-config/subroutines/api/resolve-target.md:172`). GA4 collects from any host the tag fires on. (Google docs not re-fetched this round: peers please confirm.)
- E2 No host handling exists. `generate-desired-state.md` triggers: "Pageview - All Pages" with no condition, goal triggers on Page Path/URL. No hostname, internal-traffic or debug rule anywhere in the skill. D&R's `src/utils/analytics.ts` gates only on a valid ID.
- E3 Precedent for trigger conditions: offer triggers already carry a `{{Page Path}}` regex condition (`generate-desired-state.md:41`).
- E4 Who visits before go-live: the operator, the client at `site-client-review`, and automated checks (render-verify, browser runs). Test form submissions fire goal events.

## Options
- H1 Do nothing. Reports start at the go-live date. Zero parts. Cost: test form submissions count as conversions before launch, which matters if conversions feed Google Ads.
- H2 Exclude preview hosts in the GTM triggers: condition `{{Page Hostname}}` does not match `workers\.dev$|^localhost$`. Same pattern as E3, in the generated desired state, no site code, no production host needed, so www vs apex cannot switch tracking off. Covers `gtm` only. `ga4-direct` stays as H1.
- H3 Runtime host check in the component. Covers both providers. "Only on the production host" fails silently when the live host differs (www vs apex, a second domain), so tracking stops with no error. An exclusion check (not workers.dev, not localhost) avoids that but is site code in every project.
- H4 Build-time switch. Does not work: one Workers build serves both `workers.dev` and the custom domain.

## Recommendation
H1 unless conversions feed Ads before launch, then H2. Both avoid a "production host must match" rule, which is the one option that can break tracking silently.
