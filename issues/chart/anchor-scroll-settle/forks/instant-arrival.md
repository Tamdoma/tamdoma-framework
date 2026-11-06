# Instant arrival

## Question

1. How do anchor and scrolled captures read the destination state? 1a (rec) force instant scrolling in the capture tab before the scroll, keeping the real fragment navigation; 1b wait for scroll stability; 1c a fixed sleep; 1d reduced-motion emulation.
2. Where? 2a (rec) page-measure.mjs only, both captures.

### Carries

- Signposts (forks/signposts.md, Taken): 1a, 3a, 4a, 7a; finding: `captureScrolled` shares the shape (C).
- Intake #553 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A proof, Playwright Chromium, 2026-11-05) A `location.hash` jump on `html{scroll-behavior:smooth}` reads scrollY 0 immediately, and settles at 2828 after 1038 ms.
- (D proof, through page-measure.mjs and blepsis serve, Chromium 1243, 2026-11-05) Unmodified captures on a smooth page return `target_visible:false` and `scroll_y:0`. The rAF trace shows frames 0 and 1 at y=0, settling at frame 51 (~957 ms), with `document.getAnimations()` empty. With `scroll-behavior: auto !important` on the root before the fragment navigation, and `scrollBy({behavior:'instant'})`, the target is visible at top 79.9 and not covered, and the scrolled y is 1200, immediately.
- (B,C,D) The screenshot precedes the state eval in both captures. blepsis returns at once for a same-document hash, and `scrollBy({behavior:'auto'})` follows CSS.
- (D) Satellite packages forbid scripts, and the renderer emits no scroll listeners, so no scroll-triggered effect exists to lose. (C) Each capture uses a fresh tab. (D) Editing page-measure.mjs changes `measurementIdentity()`, so networks recapture on rerun.
- (D, C, B) A stability wait needs an arming rule and a timeout. Headless tabs can starve in-page loops, and reading on timeout keeps the false failure.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. Before its fragment navigation, `captureAnchor` sets `scroll-behavior: auto !important` inline on the document element and body in the capture tab. The real `url#id` navigation then lands at its destination synchronously. `:target`, `scroll-margin-top`, the first-visible-h2 selection and the pinned-cover hit-test stay as they are. `captureScrolled` scrolls 1.5 viewports with one in-page `scrollBy({behavior:'instant'})`, replacing its separate size eval and `blepsis scroll` call. Both then screenshot and read state as today. Reason: signpost 1a (removes the race, no timer or timeout), 3a (the destination a visitor reaches is measured; hidden and covered targets keep failing). All three seats converged (B and C withdrew 1b). Rejected 1b (arming rule, timeout, starvation risk), 1c, 1d (does not stop an unconditional smooth scroll, D proven).
- 2a. Only page-measure.mjs changes. blepsis is unchanged (the anchor path does not use `scroll`, and a change there would sit outside the measurement hash). Focus-order walks and the finished-site-review `scrollIntoView` stay out (no report).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a with no new mechanism:
- 1a placement and form (C): the tab starts on `about:blank`, so the override is set after `captureAnchor`'s first `navigateTab(browser, target, url)` returns and before its fragment navigation. It runs as one expression through `evalVoid`, for example `(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); document.body?.style.setProperty('scroll-behavior', 'auto', 'important'); })()`. Assigning `style.scrollBehavior = 'auto !important'` would drop the importance. `captureScrolled` runs `window.scrollBy({ top: Math.round(window.innerHeight * 1.5), behavior: 'instant' })` through `evalVoid`, keeping today's rounded 1.5-viewport delta.
- Rerun (B, C): `MEASUREMENT_SOURCE_FILES` in satellite-site-capture.ts already lists page-measure.mjs, so stored captures invalidate and recapture on rerun with no change there.
