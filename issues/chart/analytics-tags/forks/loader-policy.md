# GTM loader policy (#786)

## Question

Round (autopilot, answered by A). This round settles when the site starts downloading Google Tag Manager, because every site built from the kit fetches it during page load and two consumer sites needed the same hand fix.

### 1 · Should the kit's GTM install start the download later by default?

Today `dev-build-astro/subroutines/analytics/gtm.md` injects `gtm.js` from an inline head script while the page parses. The reporter measured mobile lab LCP 2.8 to 7.5 s with it and 1.5 to 1.7 s without, and got most pages back to 1.5 to 1.7 s by starting GTM 1.5 s after window load or on the first scroll, tap or key press, immediately on the thank-you page.

Research: practitioner · #786 report (two consumer sites, 4 PSI mobile runs per arm) · the deferral removed the LCP cost and GA4, pixel and CallRail still fired · made deferral the recommendation. better-than-training · web.dev "Best practices for tags and tag managers" (Hempenius, Pollard, 2021-07-29, read 2026-11-21): "Experiment with when you load the tag manager"; Google GTM install help (answer 14847097): place it high in head; Analytics Mania (Fedorovicius, updated 2026-09-28): keep the container in head and delay heavy tags instead; Arjen Karel (marketingtracer.com, 2026-10-30): interaction-only loading loses readers who never interact; Google dataLayer guide: queued pushes are processed when the container loads · the sources disagree, and the reporter already had tags on Window Loaded, the case the in-container remedy does not cover · made "timer or first interaction, never interaction only" part of the option.

- **1a (recommended)** One framework default for `gtm`: dataLayer setup and consent defaults stay inline first in head; one idempotent start runs at the first of window load + 1.5 s or first pointer, key, scroll or touch; generated thank-you pages start it at once. No config value. Wins: every site gets the measured fix with no one choosing at a phase that has no checkpoint. Cost: visitors who leave before load + 1.5 s without touching the page are not counted; a tap on a phone link inside that window starts GTM but its Click trigger is not attached yet, so that tap is not counted (unmeasured); GA4 engagement time drops on the rebuild day.
- **1b** A per-site setting, today's behavior when absent. Cost: a new config field and a chooser with no evidence at plan time, so most sites keep the LCP cost and the hand fix repeats.
- **1c** Keep the head install. Cost: the measured LCP cost on every site.

```text
1a                              1c
head: dataLayer + consent       head: dataLayer + consent
      start() defined                 gtm.js injected now
load ──1.5 s──> start()         load
tap/key/scroll ─> start()
thank-you page ─> start() now
```

How to choose: 1c is the safe choice for data completeness; 1a wins when page speed matters more than visitors who leave in the first seconds, which is the operator's recorded practice on two sites.

Pitfalls avoided: the script-execution gate polls 10 s after load with no input, so a 1.5 s timer passes and interaction-only is excluded by the option; the consent-lifecycle gate still finds the `gtm.js?id=` source assignment inside the start function; the analytics-id gate finds the GTM ID through the noscript iframe, which stays; "immediate" removes only the timer and never bypasses a consent block (lead-trigger `shared-gtm-deferred.spec.ts` expects zero requests before consent); the thank-you start comes from the generated page's lead seed, so no path list or second copy of thank-you routes exists; offer pages keep their own install.

### 2 · Does ga4-direct change too?

`ga4-direct.md` loads `gtag/js` with an async `src` attribute. There is no measurement for it, and the analytics-id gate reads the GA4 ID from that literal `src`.

Research: better-than-training · `dev-build-astro/scripts/verify-analytics-id.js` `extractLoaderIds`, read 2026-11-21 · moving the loader into code removes the only GA4 ID literal and the gate fails · made "unchanged" the recommendation.

- **2a (recommended)** ga4-direct unchanged. Wins: no unmeasured change and no gate break. Cost: ga4-direct sites keep their current load timing.
- **2b** Same deferral for ga4-direct. Cost: an unmeasured change plus an analytics-id gate change.

Pitfalls avoided: the gate break is avoided by leaving the file alone.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check
B holds 1b: the reporter measured removal against GTM, not first-tap loss or the value of early traffic across other sites, and an immediate thank-you page cannot recover a phone tap lost on a landing page. D and A hold 1a: a plan author has no signal to choose with, since the container fills after the build's Lighthouse gate and after handover, so an election defaults to today's cost everywhere. D asks whether ad sites (`ad_signals: true`) should keep the head install because Conversion Linker reads the ad click only once GTM runs; A records it as a cost, since the reporter's deferred site ran a Facebook pixel and CallRail.

### Carries

- Signposts (A, 2026-11-20): 4a, 5a, 6a, 7a.
- Related: forks/event-contract.md (#745) owns the implementation-guide snippet and `container.load` removal.
- Overlap: `issues/open/consent-reject-pin/reject-literal-removal` (#756) edits `verify-script-execution.js`; this leaf does not touch it.

## Findings

- Merge: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md.
- `kit/status-lead.js` queues the lead push before GTM and sets its sessionStorage dedupe flag first; a visitor leaving a deferred thank-you page before GTM loads loses the lead (D F13). Generated thank-you pages starting at once removes this; a project-authored thank-you page keeps the late start (D R17) and the leaf states it.
- The lead-trigger harness's projects hand-write their own `Analytics.astro` (closed leaf form-status-pages/status-page-generation brief-3), so they prove only themselves (B). `test/ga4-click-binding/run.js` `extractHandlerSource` is the existing precedent for running the documented snippet extracted from the subroutine.
- Dist gate self-tests run under `framework:verify` (`framework:verify:rest-c`), not `hooks:verify` (D P2).
- LCP is not a done-criterion: the PSI table is evidence tied to its inputs (signpost 5a); the structural fact is that no `gtm.js` request starts before window load on an ordinary page (A, B, D).
- `internal-gate-function/recordings/pre-page` embeds the `gtm.md` body; the held re-record draft gains blocked-by on this leaf (B, D).

## Taken

A's picks under full autopilot, 2026-11-21, not operator words.

- 1a. Reason: speed and price signposts; the operator's recorded practice on two sites; D's point that an election has no evidence at plan time. Rejected 1b (a field nobody can choose well; removing over adding). Rejected 1c (measured cost). The 1.5 s constant's source is the #786 measurement, written once in `gtm.md` with that source. Standing dissent: B holds 1b. Costs recorded, not removed: early leavers, first-tap native click conversions (unmeasured), late Conversion Linker on fast ad bounces (D R9), GA4 engagement shift on rebuild (D R10), project-authored thank-you pages.
- 2a. Reason: no measurement and the analytics-id gate reads the `src` literal (B, D).

Binding avoidance mechanisms: consent defaults inline before the start function; one idempotent start; timer from window load, never interaction only; the generated thank-you page's lead seed calls the start; immediate never bypasses consent; noscript iframe kept; offer-page install unchanged; `verify-script-execution.js` untouched; proof runs the snippet extracted from `gtm.md`, never a hand-written copy.

Chosen drawing (1a):

```text
head: dataLayer + consent
      start() defined
load ──1.5 s──> start()
tap/key/scroll ─> start()
thank-you page ─> start() now
```

Correction 2026-11-21, A (final-shape check, slots/final-shape-B.md, slots/final-shape-D.md):

- `start()` owns the `{'gtm.start', event: 'gtm.js'}` push and the script injection, so any push made before it (the thank-you lead) sits earlier in the queue than the `gtm.js` message (D X5).
- The generated thank-you lead seed (`kit/status-lead.js` `initStatusLead`) dispatches one document event right after its `gtm` branch push; the `gtm.md` head block listens for it and calls `start()`. No listener (offer installs, older layouts, ga4-direct, none) means nothing happens and nothing throws (D X6, B F3). Direct and repeat thank-you visits carry no lead and use the timer.
- Drop "after consent on deny-first": the kit emits no consent block on the loader; the binding rule is that the consent default call precedes `start()` (D X7, B F4).
- Idle proof uses a controlled browser clock: zero `gtm.js` requests just before load + 1500 ms, one at or after it (B F5).
- The lead-trigger `shared-gtm` project's hand-written `Analytics.astro` and its `defer_gtm` variant are replaced at test time by the blocks extracted in order from `gtm.md` "### 1. Create Analytics Component" (D X8, X9); the deleted `defer_gtm` spec's property (the lead lands with a late loader) is carried by the new thank-you criterion; the thank-you page is the generator's own output.
- Recorded cost: a start at load + 1.5 s can fall inside one Lighthouse trace and outside another, so `lighthouse-floor` scores may vary between runs (D X10, model-knowledge).
- These corrections change the contract, so the leaf review exchange checks them in the drafted brief and design.

Correction 2026-11-21, A (leaf review, slots/leaf-review-B.md, slots/leaf-review-D.md); replaces the seed-dispatch and `defer_gtm` lines of the earlier correction:

- No `status-lead.js` edit and no document event. The `gtm.md` head block calls `start()` on `DOMContentLoaded` when the URL carries the `form` query parameter that `initStatusLead` reads. The seed is `is:inline` in head (`scripts/generate-status-pages.mjs`), so its push precedes the `gtm.js` message. This covers generated pages the generator preserves on existing sites, new pages and project-authored pages with the seed (D Y5). Cost: `gtm.md` is a second reader of the parameter name; the thank-you criterion is the agreement check.
- The `defer_gtm` variant and `e2e/shared-gtm-deferred.spec.ts` stay unchanged: they carry the closed lock `issues/closed/form-status-pages/status-page-generation` DC4 (a lead under delayed consent is sent after consent) for older consent-blocked installs (B F6). The extracted `gtm.md` component is built as its own case.
- The harness fills the component's consent placeholder from `dev-build-astro/subroutines/analytics/consent-lifecycle.md` "### 2. Map Consent Defaults" before building, and runs `verify-consent-lifecycle.js`, `verify-analytics-id.js` and `verify-script-execution.js` (each takes `--dist-root` and `--analytics-config-path`) on that built dist (B F5, D Y7).
- Each named input (pointerdown, keydown, scroll, touchstart) gets its own controlled-clock case: one request, none added by the timer (B F7).
- The cost list sits in `gtm.md` Notes outside the fenced component; the component keeps only the constant's source comment (D Y8).
