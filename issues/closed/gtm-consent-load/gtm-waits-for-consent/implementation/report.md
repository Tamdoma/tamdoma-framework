# Implementation report: gtm-waits-for-consent

Inline mode, slot A implements directly. No workers, no sub-briefs.

Base: `833d2601beb00e6300dc78424845ac9603e28348` (`origin/main`, unchanged by both refreshes; no rebase move).
Head: `106bcd5c221479831e66e4f82512ec71179ec462` (`feat: gate GTM load on consent for no-ad simple_banner sites`).

## Changed files

- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — owns the start: merged dataLayer/consent/loader into one `define:vars` script with `window.gtag` and a once-only `window.loadGtm` (defined before the consent placeholder, whole `gtm.js?id=` address in `gtmSrc` from frontmatter); top value `gtmWaitsForConsent` decides immediate start and noscript frame; instructions put the start call in the single grant place after the granted update on waiting sites; both noscript frames (slot and manual) covered; placement notes, validation checklist, Consent Mode note, Debug line (GTM Preview shows nothing before Accept on a waiting site), and `### Immediate start` exception updated.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — owns the waiting rule and single grant place; names no start function (ga4-direct unchanged); rule added to `## Validation` and Provider Integration.
- `.claude/docs/analytics-tracking.md` (`## Privacy & Consent`) — cookieless-pings and delay-loading lines corrected for waiting sites.
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md` — only `simple_banner` Mode and Pattern 1 corrected; `none` immediate load and Pattern 2 unchanged.

No test file changed, so no `Test-Change:` trailer applies. No `AREA.md` exists for the touched areas.

## Proof: criteria 1–4 (one recorded run, no kept test)

Command: `akrogon run-check --name criteria-green -- node /home/ivan/Work/infra/tamdoma/framework/issues/open/gtm-consent-load/gtm-waits-for-consent/recorded-run.mjs`

On head `106bcd5c221479831e66e4f82512ec71179ec462`, exit 0, 13 s wall:

```
check criteria-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/gtm-consent-load/gtm-waits-for-consent/implementation/check-criteria-green-1796934450568-2980460.log
PASS C3 verify-consent-lifecycle.js: consent-lifecycle: ok  exit=0
PASS C3 verify-analytics-id.js: analytics-id-presence: ok  exit=0
PASS C1 waiting first visit: googletagmanager requests=0 []
PASS C2 accept loads after granted update: gtm.js requests=1 order=["consent:default:denied","consent:update:granted","event:gtm.js"]
PASS C2 second accept adds no request: gtm.js requests=1
PASS C2 returning accepted (stored JSON) loads on page load: new requests=1 ["https://www.googletagmanager.com/gtm.js?id=GTM-TEST12345"]
PASS C2 returning accepted (legacy bare granted): gtm.js requests=1 all=1
PASS C2 returning accepted, scope changed, banner back: gtm.js requests=1 bannerVisible=true
PASS C1 return after reject: new requests=0 total=0
PASS C1 javaScript off: googletagmanager requests=0 []
PASS C4 ad_signals true loads at once: gtm.js requests=1 ...
PASS C4 default granted loads at once: gtm.js requests=1 ...
recorded-run: 12/12 checks passed
```

The same green result ran once before committing on the identical working tree (`check-criteria-green-1796934400849-2970758.log`, exit 0); the run above repeats it on the committed head.

Red before (planning, on base `833d2601`): exit 1, 8/12, decisive lines in `plan.md` (gtm.js requested on first visit, order `gtm.js` before granted update, request after Reject, ns.html request with JavaScript off).

## Proof-command correction (criteria 1–4)

- Old means: runner replacement prepended `const ` to the matched `gtmWaitsForConsent = <literal>` text. Against D1's `const gtmWaitsForConsent = false;` that produced `const const gtmWaitsForConsent = true;`; Astro build failed at `Analytics.astro:34:6` before any criterion ran. Evidence: `check criteria-green: 1 .../implementation/check-criteria-green-1796934303583-2954745.log`.
- New means: same command, runner regex optionally consumes an existing `const` and re-emits one declaration. D1's declaration form and every stated result unchanged. Recorded in `plan.md` `## Implementation notes`.
- Guard evidence: same 12 checks, same names, same scratch boundary, fake container `GTM-TEST12345`, all googletagmanager.com requests intercepted. The correction is a no-op on the base component (it has no waits value, so the runner takes its NOTE path), so the planning red run stands as the deliberate-break evidence that these checks still fail when GTM loads early.

## Criterion 5 (reviewing seat reads; search evidence)

Searched `.claude/` kit and doc text for GTM loading claims (`gtm.js`, loads at once/immediately/at parse time, noscript, delay loading). Remaining hits are correct as scoped: `mode: none` loads immediately (unchanged); Pattern 2 delayed loading (unchanged); the CSP hint for the noscript frame-src (excluded by design); `contracts.md` consent-gating disjunction (defaults before load OR delay until granted), which the waiting behavior satisfies; `kit/status-lead.js` comment, which already notes the lead queues in dataLayer before a consent-deferred container loads. No other text says a waiting site loads GTM before consent.

## Checks

`akrogon verify` on head `106bcd5c221479831e66e4f82512ec71179ec462`: green, 11.6 s wall.

```
verify cheap: 0 .../implementation/check-cheap-1796934464225-2984326.log
verify leaf 106bcd5c221479831e66e4f82512ec71179ec462: green
```

No `merge_checks` run by this seat. No advisory commands configured.

## Known limitations

- Accepted in design, not observed by the run: a button click pushed to dataLayer before Accept sits ahead of the granted update, so Tag Manager may treat it as denied.
- Criterion 5 has no test by design; the reviewing seat reads the instructions.
- Scratch sites and the recorded runner are throwaway under `$TMPDIR` / the leaf folder and are not committed.
