# Design: gtm-waits-for-consent

## Binding decisions, verbatim

From issues/chart/gtm-consent-load/forks/gated-load.md `## Taken` (A's, not operator words):

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a, by signpost 3a.
>
> - 1a: a site whose config says `simple_banner`, default `denied` and `ad_signals` not true loads Google Tag Manager only once analytics consent is granted, by Accept or by a stored accept. Every other site keeps the immediate start. Reason: the rule protects calls and ad bounces that get recorded; on these sites nothing before Accept is reportable (no ad signals, and Google uses the anonymous pings only above 1,000 denied events a day), and accepted visitors still load it at once. Rejected: 1b all banner sites (the rule's ad-bounce reason still holds on ad sites, unmeasured), 1c nobody (pays about 0.7 s for nothing), a timer (removed #786 way), a config setting (nobody has evidence to choose it).
> - 1a mechanism: one start function that runs once. Waiting sites call it where the granted consent update is sent, after that update; the other sites call it where the tag loads today. No second read of the stored choice.
> - 2a: the waiting sites carry no `<noscript>` frame, and the page script carries the whole `gtm.js?id=<ID>` address. Reason: a visitor without JavaScript can't accept. Rejected: 2b.
> - Left alone: `ga4-direct` (its config call queues before consent, so a late load would send the first page view as denied; unmeasured), `external_cmp` sites, the checks (signpost 1a, no check for early requests), the dead `load:` key in test recordings.
> - Kept cost: banner sites with ads still contact Google before consent (C).
> - Standing dissent: none. B conceded ga4-direct, C conceded ad sites and the extra check.
>
> ```
>             banner, no ads     banner + ads     no banner
> 1a          after Accept       at once          at once
> ```

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Here: the change is instruction text that an agent turns into a site, so criteria 1 to 4 are one recorded run and no kept test. Build small scratch sites outside the worktree from the component block in the edited `gtm.md`, never from a hand-written copy; the consent page has no banner code, so the run adds its own Accept and Reject buttons that follow that page's contract. (B) Use the repo's own Astro and Playwright, headless, and intercept every request to googletagmanager.com so nothing reaches Google. Never use a real client's container ID. Red before: the same run on the base pages shows a `gtm.js` request on the first visit.

## Leaf architecture

- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` owns the rule: which configs wait, and that a granted update is sent from one place (Accept and the restore on load). It says nothing that calls Tag Manager's start, because `ga4-direct.md` embeds this page too and has no such function. Its `## Validation` list gains the rule. (B,C)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` owns the start, `window.loadGtm`: one function that pushes the `gtm.js` message and injects the script once, with the whole `https://www.googletagmanager.com/gtm.js?id=<ID>` address in the page. Sites that don't wait call it where the snippet runs today; waiting sites call it from the single grant place, right after the granted update. One component block serves both, with one value at its top that the writer sets from the config; that value decides the call and the noscript frame. Both frames are covered: the one in `### 1. Create Analytics Component` and the manual one in `### 2. Update Layouts`. (B,C) The placement notes, the checklist and `### Immediate start` say which sites they cover. `### Immediate start` keeps its rule against timers and names this one exception with its reason. Add one line: GTM Preview shows nothing before Accept on a waiting site.
- `.claude/docs/analytics-tracking.md` `## Privacy & Consent` and `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md` (`### Mode: simple_banner`, `## Implementation Patterns`): correct only the sentences this makes false.
- Facts the plan needs: Astro wraps a `define:vars` script in a function, and the component has two such scripts today. So `gtag` and the start go on `window`, and the start is defined before the restore runs, most simply by merging the two scripts (the probe did). The restore runs in the head, or a returning visitor loads late. (B) `verify-analytics-id.js` `extractLoaderIds` reads the ID only from a literal `gtm.js?id=` or `ns.html?id=` address. `verify-consent-lifecycle.js` looks for `gtag('consent', ...)` calls spelled with a bare `gtag`.
- Readers of the changed output, all checked: `verify-script-execution.js` clicks Accept before it looks for the tag; `dev-build-emdash/scripts/write-profile.ts` `extractLayoutMarkup` copies the head scripts, and a missing noscript is simply not copied; `kit/status-lead.js` pushes the lead into `dataLayer`, which Tag Manager reads when it loads.
- Not observed, accepted: a button click pushed before Accept sits in `dataLayer` ahead of the granted update, so Tag Manager may treat it as denied.
- A working example is issues/chart/gtm-consent-load/slots/probe-gated-Analytics.astro with probe-gated.mjs. It is evidence, not the text to copy.
- Excluded: `ga4-direct.md`; `external_cmp` sites; every `verify-*.js`; the `load:` key in recordings; rebuilding live sites; the CSP hints.
