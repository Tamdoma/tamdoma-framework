# Merged notes: hero-first-paint (main 042d4644d, 2026-10-21)

## Q1. Guidance and kit, check, or both

- Both (A,B,C). Guidance alone already failed: Rule 2 existed while 6 of 6 pages shipped hidden (A,B,C). Check alone fights output the framework itself teaches (A,B,C).
- Kit runtime: `initMotion()` in `kit/pattern-motion-observer.js` never arms an element already in the viewport at init; it marks it visible at once, so the fade-up offset clears too (A,B,C). Current code arms every `[data-animate]` (observer lines ~54-59) and its IO uses rootMargin -10%, so a low first-viewport element can wait for scroll (C).
- Guidance: `design-create-mockup/libraries/motion-reference.md` "Staggered reveals" becomes a JS-armed form that must not sit on first-viewport content; "Masked line reveal" gets the same note (C). The normative rule stays only in `performance-checklist.md` Rule 2 and Rule 5; other edits correct examples, no new rule copies (A,C).
- design-create-components hero categories strip `data-animate` (C) vs no component change because component construction carries code verbatim and the kit fix makes hero `data-animate` harmless (A,B).
- Rejected: first-section exemption (A,B,C): a section is not a viewport. CSS-only exemption (C): CSS cannot know the viewport.
- Evidence: intake #336 (operator); repo inspection at 042d4644d (better-than-training); the lily-oak build carried the mockup's own `.reveal` CSS and observer, not the kit, so a kit fix alone does not cover the reported site (A).

## Q2. How the check finds and judges

- Rendered page of built `dist/`, not a static scan (A,B,C). Static scan cannot resolve cascade, ancestors, keyframes or JS arming (A,B,C).
- Method, start state: JS on; a stub `IntersectionObserver` installed before page scripts so no intersection reveal can finish; then pause every animation at time 0 (`document.getAnimations()`) and read effective opacity (product over ancestors) and visibility of candidates (A,C). B instead: observe through normal initialization plus a JS-blocked baseline, with a validated observation window (B).
- Auto-reveal filter: a second untouched load; flag only elements hidden at start and visible after load settles, so closed drawers, modals and inactive slides pass (A,C). B: define active content semantically instead (B).
- Candidates: every element intersecting the first viewport with real area that carries direct text or is media (img, video incl. poster, picture), plus any `data-lcp` (A,B,C). Not only the reported LCP element: Chrome skips opacity-0 paints, so the hidden element may never be a candidate (A,B; DebugBear).
- Viewport: mobile (A,B,C); desktop too (C); desktop by explicit choice (B). A: mobile 412x823 (Lighthouse mobile) plus desktop 1440x900 (the size `verify-variant-parity.ts` already uses).
- Rejected: JS-off alone (A,B,C), passes the kit's armed path. LCP PerformanceObserver alone (A,B,C). Single early frame or screenshot (A,B,C), racy. PageSpeed score (C).
- Driver (A, new): the consumer runtime gate `script-execution` drives the browser through blepsis; blepsis has no init-script op. The gate's own local server injects the stub as the first `<head>` child of each HTML response. Proven on a local fixture with blepsis 0.1.0 (see A proof below).
- Evidence: web.dev "Optimize LCP", Walton and Pollard, updated 2025-03-31: element render delay includes "The element is being hidden by some other code" (better-than-training). DebugBear, Matt Zeunert, updated 2025-11-10: Chrome ignores opacity-0 paints since Aug 2020; fix by disabling the animation (practitioner). Shopify theme performance docs: do not hide the LCP image behind animations; exempt initial content (practitioner, B).
- A proof 2026-10-21, blepsis 0.1.0, viewport 412x823: stub pass reads h1 `.reveal` op 0, keyframe slide op 0 (by ancestor), closed drawer op 0 visibility hidden, plain lede op 1, below-fold reveal not a candidate. Untouched pass after 2.5 s: h1 and slide op 1, drawer still hidden. Filter flags exactly h1 and slide.

## Q3. Where it runs

- New blocking gate in `dev-build-astro/verification-gates.json` on routes default, build-verify, page-assembly-finalize, own script with `--dist-root`, every built content route (A,B,C). Not inside motion-coverage (static, different contract) (A,B,C). Not script-execution (can noop without analytics) (B). Not test-audit-technical-seo (after deploy, metric bands only) (A,B,C).
- Fail loud when the browser is missing, dist is wrong, or zero routes are probed (A,B,C). Findings name route, viewport, element selector, and the hiding ancestor or keyframe (A,B,C). Timeout set from a measured run, not copied (C).

## Pitfalls and removals

- Skipping arming without marking visible leaves the 30px offset forever: kit marks skipped elements visible; criterion asserts opacity 1 and transform none after init (C).
- Consent banner or other timed overlay that fades in without interaction trips the filter: criterion runs the framework's own consent banner markup through the gate (C).
- JS timer tweens (GSAP `from()`), clip-path and masked hides are not covered: the gate states its coverage (opacity and visibility, CSS and IO-driven) and claims no more (B,C).
- Element in the bottom 10% hidden in both passes (IO rootMargin) passes the filter: kit change removes it for the kit; stated limit for custom observers (A).

## Where slots differ

1. Component-stage strip of `data-animate` on heroes (C) vs none (A,B).
2. Detection method: IO stub + freeze + two-pass filter (A,C) vs normal-load observation window + JS-blocked baseline + semantic active-content rule (B).
3. Desktop viewport: yes (A,C), explicit choice (B).
4. Driver: blepsis with server-injected stub (A); Playwright `addInitScript` (C, B cites it).

## Questions raised

- Visible through initialization, not only first frame (B): covered by JS-on start pass. Anchor or find-in-page reveals after init (C): out of scope, reveal on intersection still works. Framework self-test on a built fixture site (C): the leaf's fixtures run in the repo's checks.
