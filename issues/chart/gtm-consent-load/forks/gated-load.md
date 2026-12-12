# When Google's tag loads on banner sites

## Question

This round settles when a site with a cookie banner starts loading Google's tag. A settled rule says "never delay it", and #1016 shows that rule costs load time on some sites.

### 1 · On which sites should Google's tag wait until the visitor accepts cookies?

Some sites start with tracking off and show a simple Accept/Reject banner. Today they still download Google's script (115 KB) for everyone. Stopsol is one of them.

Research: operator · your #1016 comment, 2026-12-04 · waiting cut mobile load from about 2.9 s to 2.2 s, and tracking still worked after Accept · made waiting the pick

- **1a (recommended)** Banner sites without ads wait. Visitors who accepted before still load it at once. Wins because nothing reportable is lost. Costs the anonymous signals Google gets before Accept.
- **1b** All banner sites wait, ads included. Simpler, but Google Ads may estimate fewer sales.
- **1c** Nobody waits. The slow load stays.

```
            banner, no ads     banner + ads     no banner
1a          after Accept       at once          at once
1b          after Accept       after Accept     at once
1c          at once            at once          at once
```

How to choose: 1a is safe. Pick 1b only if you want nothing sent before consent on ad sites too.

Pitfalls avoided: the tag can't load twice, because one start function runs once. A returning visitor isn't missed, because the saved choice uses that same start.

### 2 · What happens to the tag's fallback for visitors without JavaScript?

It is a hidden frame that contacts Google. The banner needs JavaScript, so these visitors can never accept.

Research: better-than-training · test build, 2026-12-10 · without the frame, both checks still pass unedited · made dropping it the pick

- **2a (recommended)** Drop it on the waiting sites. Costs the rare tags that work without JavaScript.
- **2b** Keep it. Google is contacted with no consent.

Pitfalls avoided: a check reads the tag's ID from that frame today, so the script will carry the full address instead.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: no disagreement is left. C notes ad sites still contact Google before consent, and one German court ruled that needs consent.

### Carries

- Signpost 1a: the step that makes the thing makes it right, and code that only guards it goes.
- Signpost 2a: a report that no longer holds is closed with its evidence.
- Signpost 3a: keep a settled rule unless evidence shows its reason does not apply here.
- The rule at stake: `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` `### Immediate start`.
- Earlier decision: issues/chart/analytics-tags/forks/loader-policy.md (timer deferral, 1a, 2a), since removed.
- Operator switch-on words: INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`.

## Findings

Blind notes slots/gated-load-A.md, -B.md, -C.md, merged in slots/gated-load-merged.md, rebuttals slots/gated-load-rebuttal-B.md and -C.md.

- operator · #1016 comment by ivanjuras, 2026-12-04, copied in INTAKE.md · live on stopsol.rs, PSI mobile 5 runs each: LCP 2874-2940 ms to 2101-2286 ms, score 0.90-0.95 to 0.98-0.99; before Accept 0 Google requests; after Accept page_view and phone_call arrive · made 1a the pick.
- better-than-training · https://developers.google.com/tag-platform/security/concepts/consent-mode (A by search summary, C read, 2026-12-10) · Google's basic consent mode keeps tags from loading until the visitor interacts with the banner and sends nothing before.
- better-than-training · https://support.google.com/analytics/answer/11161109 (B, C, 2026-12-10) · denied pings feed modelling only above 1,000 denied events a day and 1,000 granted users a day.
- practitioner · Simo Ahava gates; Cookiebot, iubenda and Advance Metrics do not (C) · the split is why ad sites stay.
- secondary · VG Hannover 10 A 5385/22, 2025-03-19 (tcilaw.de, ppc.land) · Tag Manager itself needs consent in Germany; first instance, judgment text unread.
- code · `verify-analytics-id.js` `extractLoaderIds` finds the ID only in the noscript address today; `verify-script-execution.js` clicks Accept before it looks for the tag.
- history · the rule's text came back on 2026-11-30 in commit 32ad6d738d, which removed the #786 timer. No recorded operator words for it were found in issues/chart.

## Charting proofs

Free, local, no budget. Nothing was sent to Google.

- P1 2026-12-10T20:08Z, scratch Astro 7.3.3 build, node v26.13.1, repo Playwright headless, requests to googletagmanager.com intercepted. Component slots/probe-gated-Analytics.astro, script slots/probe-gated.mjs. `node probe-gated.mjs`: first visit 0 requests; after Accept 1, dataLayer order default denied, update granted, gtm.js; a second grant adds none; return after Accept loads again in the same order; return after Reject 0; JavaScript off 0. Limits: a hand-written component, not the instructions' own text; no real container; the bare `granted` stored value not tried; no ad-site case.
- P2 same build, no noscript: `verify-consent-lifecycle.js` exit 0, `verify-analytics-id.js` exit 0, both unedited, with a fixture build record copied in. Limits: one page.
- P3 `bun run test:script-execution-gate` exit 0, including its existing late-loader case `banner-deferred-pass`. Limits: stubbed browser.
- Cleanup: the scratch build stays in the session scratchpad.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a, by signpost 3a.

- 1a: a site whose config says `simple_banner`, default `denied` and `ad_signals` not true loads Google Tag Manager only once analytics consent is granted, by Accept or by a stored accept. Every other site keeps the immediate start. Reason: the rule protects calls and ad bounces that get recorded; on these sites nothing before Accept is reportable (no ad signals, and Google uses the anonymous pings only above 1,000 denied events a day), and accepted visitors still load it at once. Rejected: 1b all banner sites (the rule's ad-bounce reason still holds on ad sites, unmeasured), 1c nobody (pays about 0.7 s for nothing), a timer (removed #786 way), a config setting (nobody has evidence to choose it).
- 1a mechanism: one start function that runs once. Waiting sites call it where the granted consent update is sent, after that update; the other sites call it where the tag loads today. No second read of the stored choice.
- 2a: the waiting sites carry no `<noscript>` frame, and the page script carries the whole `gtm.js?id=<ID>` address. Reason: a visitor without JavaScript can't accept. Rejected: 2b.
- Left alone: `ga4-direct` (its config call queues before consent, so a late load would send the first page view as denied; unmeasured), `external_cmp` sites, the checks (signpost 1a, no check for early requests), the dead `load:` key in test recordings.
- Kept cost: banner sites with ads still contact Google before consent (C).
- Standing dissent: none. B conceded ga4-direct, C conceded ad sites and the extra check.

```
            banner, no ads     banner + ads     no banner
1a          after Accept       at once          at once
```
