# Design: instant-capture-scroll

## Binding decisions, verbatim

From issues/chart/anchor-scroll-settle/forks/instant-arrival.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. Before its fragment navigation, `captureAnchor` sets `scroll-behavior: auto !important` inline on the document element and body in the capture tab. The real `url#id` navigation then lands at its destination synchronously. `:target`, `scroll-margin-top`, the first-visible-h2 selection and the pinned-cover hit-test stay as they are. `captureScrolled` scrolls 1.5 viewports with one in-page `scrollBy({behavior:'instant'})`, replacing its separate size eval and `blepsis scroll` call. Both then screenshot and read state as today. Reason: signpost 1a (removes the race, no timer or timeout), 3a (the destination a visitor reaches is measured; hidden and covered targets keep failing). All three seats converged (B and C withdrew 1b). Rejected 1b (arming rule, timeout, starvation risk), 1c, 1d (does not stop an unconditional smooth scroll, D proven).
- 2a. Only page-measure.mjs changes. blepsis is unchanged (the anchor path does not use `scroll`, and a change there would sit outside the measurement hash). Focus-order walks and the finished-site-review `scrollIntoView` stay out (no report).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a with no new mechanism:
- 1a placement and form (C): the tab starts on `about:blank`, so the override is set after `captureAnchor`'s first `navigateTab(browser, target, url)` returns and before its fragment navigation. It runs as one expression through `evalVoid`, for example `(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); document.body?.style.setProperty('scroll-behavior', 'auto', 'important'); })()`. Assigning `style.scrollBehavior = 'auto !important'` would drop the importance. `captureScrolled` runs `window.scrollBy({ top: Math.round(window.innerHeight * 1.5), behavior: 'instant' })` through `evalVoid`, keeping today's rounded 1.5-viewport delta.
- Rerun (B, C): `MEASUREMENT_SOURCE_FILES` in satellite-site-capture.ts already lists page-measure.mjs, so stored captures invalidate and recapture on rerun with no change there.

Signposts carried (issues/chart/anchor-scroll-settle/forks/signposts.md, Taken): 1a remove the race; 3a the rendered page decides, never widen what passes; 4a framework code and fixtures only, no client `.spec`, frozen bundles untouched; 7a existing sites pass on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the bug is shown failing on the base first in the local browser harness (D reproduced it); proofs run the real captures in the existing local Chromium page-measure harness; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/page-measure.mjs` (`captureAnchor`, `captureScrolled`);
- the existing page-measure browser tests and fixtures where proof cases land, chosen by the plan.

Consumers of the changed state: `satellite-site-capture.ts` (`captureSitePages`, `measurementIdentity` over the source files); rendered-satellite review and network-review-verify readers of anchor and scrolled state.

Exclusions: blepsis, focus-order measurement, finished-site-review capture, packages, renderers, client networks.
