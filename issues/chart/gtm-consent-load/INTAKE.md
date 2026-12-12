# Intake: gtm-consent-load

## Scope

On a site whose banner denies tracking by default, Google's tag script loads for every visitor, also before consent. The report holds no operator decision.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1016
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1016

# GTM install loads gtm.js for every visitor on deny-first simple_banner sites; Lighthouse (never consented) flags 500 ms unused JS on the homepage

Source: Tamdoma/tamdoma-framework#1016
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1016

Origin repo: Tamdoma/stopsol

Unverified intake.

## Observation

On stopsol.rs (Astro on Cloudflare Workers static assets, `analytics-config.yaml` consent `mode: simple_banner`, `default: denied`, `ad_signals: false`), on 2026-12-04:

- PageSpeed Insights mobile lab shows homepage LCP 2.9 s (needs improvement). Five samples ranged from 2431 to 3034 ms.
- The top opportunity is `unused-javascript` 500 ms on `https://www.googletagmanager.com/gtm.js?id=GTM-WQ46ZL86`, which is 115 KB brotli and 333 KB raw.
- Lighthouse always runs with no stored consent. So on a deny-first site, gtm.js always downloads and runs during the audit with all four signals denied.

Three loaders were tested locally. Each used the built site with Lighthouse 13.7.0 mobile, `--throttling.cpuSlowdownMultiplier=12`, a gzip-serving static server, and the homepage, with 5 alternating runs. Medians:

| Variant | LCP | FCP | TBT | gtm.js during audit |
|---------|-----|-----|-----|---------------------|
| A: current `gtm.md` parse-time snippet | 1950 ms | 1266 ms | 26 ms | yes |
| B: `window` load, then `requestIdleCallback` (timeout 2000) | 1876 ms | 905 ms | 19 ms | yes, after load |
| C: consent-gated | 1876 ms | 927 ms | 0 ms | never |

How C works:

- It is consent-gated in the sense of Google's "basic consent mode".
- `dataLayer`, the consent default and the listeners stay inline in head.
- A guarded `window.loadGtm()` injects gtm.js only when `localStorage.analytics_consent === 'granted'` at load, or from the banner's Accept handler.

A headless Chrome (puppeteer-core) check of C:

- First visit with no choice: 0 gtm.js requests and the banner is shown.
- Clicking Accept: 1 gtm.js request, the `gtm.js` event and the consent update land in `dataLayer`, and `google_tag_manager` exists.
- Returning visitor who consented: gtm.js loads at once.
- Returning visitor who rejected: 0 requests.

The local numbers do not reproduce PSI's absolute 2.9 s. The same Lighthouse run locally against the live site gives about 1.58 s. So the absolute PSI gain of C is unconfirmed until it is deployed.

## Location

The `dev-build-astro` analytics subroutines.

- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`:
  - the head snippet at about lines 164-170 (the "loads container asynchronously" `gtm.js` injection)
  - the Placement Notes at about line 331 ("the snippet requests `gtm.js` at parse time")
  - checklist line 364 ("no timer, input listener or DOMContentLoaded start")
  - the "Immediate start" section at lines 394-402
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: the `simple_banner` Accept path only queues `gtag('consent','update',...)`.
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`: loads `gtag/js` async in head at about lines 149-152, the same pattern. Not inspected further.

## Reproduction

1. Build a site with `analytics/gtm` and `consent-lifecycle` `simple_banner`, default denied.
2. Run PSI mobile on the homepage. `unused-javascript` lists gtm.js.
3. For the local A/B, run Lighthouse mobile against two builds, one with the stock snippet and one consent-gated, alternating 5 runs each.

## Expected behavior

Not provided as a decision.

The reporter's measured alternative applies when a site is deny-first `simple_banner` with `ad_signals: false`. On those sites the loader would be consent-gated:

- gtm.js loads only for a stored grant, or on Accept.
- Nothing pre-consent loads.
- `dataLayer`, consent defaults, `pageshow` and CTA listeners stay inline as today.

`analytics-config.yaml` already carries `load: {strategy: async, inject: head}`. A grep found no producer or consumer of `load.strategy` outside fixtures.

## Urgency

Every deny-first site built from the kit pays this on mobile lab scores:

- TBT from gtm.js parse and execution.
- The `unused-javascript` opportunity.
- An FCP cost under slow CPU.

Under the current snippet, data from visitors who never consent goes out only as cookieless pings. GA4 uses those pings only for behavioral modeling. Modeling needs at least 1,000 daily events with `analytics_storage` denied, for 7 days, and at least 1,000 daily users with it granted, for 7 of the last 28 days (https://support.google.com/analytics/answer/11161109, cited by the research agent and not re-verified here). A small local site does not reach that.

The trade-off of C: it sends no cookieless pings before consent, and no Ads modeling input. With `ad_signals: false` there is no Ads modeling input anyway.

Workaround: hand-edit `Analytics.astro` and `ConsentBanner.astro` per site. Variant C is uncommitted locally in the Stopsol repo.

## Suspected cause

Agent view: the parse-time snippet runs gtm.js for every visitor, and the consent state at load does not change that. On deny-first sites a lab audit therefore always measures a container whose tags are all denied.

This conflicts with a settled framework rule. `gtm.md` lines 394-402 say "Deferring the GTM start is not allowed: first-tap calls and fast ad bounces are lost before a deferred start fires". The rule was written after a time-based deferral, delivered for #786, was removed.

The consent-gated variant is a different mechanism from that deferral. It is not timing-based: consenting visitors load at once, and Accept loads at once. What it drops is the pre-consent denied traffic. Whether pre-consent first-tap calls (for example `phone_call` before any banner choice) produce anything reportable while denied is not verified. That is the deciding question against the rule.

Research covered 2026 sources, via the agy Gemini 4 Neon High agent and the reporter's own web search. It found:

- Partytown v1.0 is fragile with GTM and Consent Mode v2.
- Google tag gateway serves the same gtm.js bytes.
- sGTM still needs client gtm.js.
- Direct `gtag/js` is larger than this gtm.js in 2026.
- `fetchpriority` and `defer` change little.

The script-execution gate should still pass, since the gate itself is unchanged. `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (about lines 570-600) grants consent after load and then polls 10 s for the loader request. Its comment says "both first-paint and deferred loaders pass". `verify-consent-lifecycle.js` detects a dynamic loader with `?id=` in a script body, and C keeps that.

Files read:

- `gtm.md` (snippet, Placement Notes, checklist, Immediate start)
- `consent-lifecycle.md` section 5
- `verify-script-execution.js` lines 360-390 and 565-600
- `ga4-direct.md` lines 149-152
- the site's `Analytics.astro`, `ConsentBanner.astro` and `BaseLayout.astro`

Not inspected, or would disprove:

- whether GA4 surfaces any denied-ping counts without modeling
- `verify-lighthouse-floor.js` behaviour
- a deployed PSI A/B

Separately, this site's container GTM-WQ46ZL86 holds no tags today, only the `__e`, `__f` and `__u` built-ins. The hand import was never applied. That is not part of this report, and it does not change the measured loader cost.

Related reports:

- Tamdoma/tamdoma-framework#786: closed, the time-based deferral was delivered and then removed. Different mechanism.
- Tamdoma/tamdoma-framework#929: closed, an SEO audit missed head-loaded GTM. Related.

Searched Tamdoma/tamdoma-framework, all states: "gtm.js consent" (limit 10), "deferred gtm" (limit 8), and the reporter's issues since 2026-12-02.

## Source: Tamdoma/tamdoma-framework#1016 comment, ivanjuras 2026-12-04T13:09:18Z (read 2026-12-10)

https://github.com/Tamdoma/tamdoma-framework/issues/1016#issuecomment-7412451530

Live result on Stopsol (stopsol.rs), 2026-12-04. Variant C (consent-gated loader) is deployed: `Analytics.astro` defines `window.loadGtm()` and calls it only when `localStorage.analytics_consent === 'granted'`, and `ConsentBanner.astro` calls it from the Accept handler (commit `0c22f511f`).

PSI mobile, live homepage, 5 runs each:

| | Before (parse-time gtm.js) | After (consent-gated) |
|---|---|---|
| LCP | 2874–2940 ms | 2101–2286 ms |
| Performance score | 0.90–0.95 | 0.98–0.99 |
| TBT | 2–14 ms | 0 ms |
| gtm.js in unused-javascript | yes, ~500 ms | not requested |

Live data check after the GTM container was published through the API (GTM-WQ46ZL86 v2), headless Chromium on https://stopsol.rs/:
- Before Accept: 0 requests to googletagmanager.com or /g/collect.
- After Accept: gtm.js loads once, then GA4 `page_view` to G-CF3MZGCSGN with `gcs=G101`.
- Phone link click: GA4 `phone_call` sent.

`verify-consent-lifecycle.js` passed locally on the consent-gated build. So the gated loader passes the framework check, PSI no longer flags gtm.js, and consented visitors are still tracked.

## Agent findings

From the session map, not yet checked again. Merged point 8: load Google's tag only after consent, for that one configuration. Signpost 3a steers it: keep the settled rule unless its reason does not apply.

Slot A (slots/map-A.md):

- Destination: a site that starts denied, shows the simple banner and has no ad signals loads no Google tag script before Accept.
- Forks: F1 narrow the immediate-start rule. Pick: yes, since the rule's reason was losing reportable data and these sites lose none; unchecked against #786.
- Leaves: one. Proof: local build with a headless browser, no deploy.

Slot B (slots/map-B.md):

- Destination: Deny-first `simple_banner` sites with `ad_signals: false` load `gtm.js` only on stored grant or Accept, removing unconsented JS cost while passing both consent gates unchanged.
- Forks: (1) Settled rule `gtm.md` `Immediate start` (from #786 timing deferral): amend rule to allow consent-gating (`Basic Consent Mode`) ONLY when `consent.mode === 'simple_banner'`, `default === 'denied'`, and `ad_signals === false` vs keep parse-time loading everywhere. Pick: consent-gate for that exact config (under signpost 3a, #786's reason doesn't apply—GA4 behavioral modeling needs >=1,000 denied events/day + >=1,000 granted users/day, so small sites get zero reportable value from denied pings; cost: no pre-consent cookieless pings).
- Deletions: delete unused `load.strategy` key from fixture `analytics-config.yaml` files (`dev-build-emdash/test/` and `blueprint-walk/local-business-website/`; 0 consumers).
- Leaves: (L1) Update `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (snippet, Placement Notes, checklist, `Immediate start`) and `consent-lifecycle.md` (`simple_banner` Accept triggers `window.loadGtm()`), plus remove dead `load.strategy` fixture keys. No gate code changes needed (`verify-consent-lifecycle.js` `DYNAMIC_LOADER_PATTERN` and `verify-script-execution.js` `runConsentWalk` already pass dynamic consent-gated loaders).
- Proofs: run `verify-consent-lifecycle.js` and `verify-script-execution.js` on a fixture built with consent-gated `loadGtm()` (0 requests pre-consent, 1 request on Accept and returning grant); optional operator live PSI check on `stopsol.rs`.
- Pitfalls: `ga4-direct.md` has the same pattern (keep scope explicit or note parity); ensure `window.loadGtm()` is idempotent so double-click/stored-grant never injects two `gtm.js` scripts.

Slot C (slots/map-C.md):

- Destination: a deny-first `simple_banner` site with `ad_signals: false` requests gtm.js only after a grant, or the report closes with the rule kept.
- Forks: K1 Direction 3a. The rule's reason in `gtm.md` "Immediate start" is lost first-tap calls and ad bounces. With all signals denied and no ad signals, neither is reportable below GA4's modeling thresholds, so the reason may not apply to this subset. Pick: gate that subset only, derived from `analytics-config.yaml` at build. Cost: a second loader path, and it changes data collection, so the operator decides.
- Deletions: `load: {strategy, inject}` in `analytics-config.yaml`. Only fixtures carry it.
- Leaves: one, gated-loader (`gtm.md` snippet and checklist, `consent-lifecycle.md` Accept path). Waits on the operator's decision and one deployed PSI A/B.
- Proofs: `verify-script-execution.js` grants consent and then `pollLoaderRequest`, so a gated loader passes. `verify-consent-lifecycle.js` loader detection is unchecked. Whether denied `phone_call` events show anywhere in GA4 is unchecked.
- Pitfalls: a site that later turns `ad_signals` on must return to the parse-time loader, so never hand-edit the choice. GTM preview shows nothing before consent.
