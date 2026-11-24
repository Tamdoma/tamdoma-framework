# header-fit-at-save: A's blind notes (2026-11-23, HEAD cd021adb3d)

## Loop

Producer: the designer writes chrome.html + site.css; the renderer adds the labeled toggle (`menu_label`) and the logo `<img class="site-logo">`. First sensor today: rendered review after a full network build (`measurePhoneHeader` in `stateCaptureJobs`, judged in `verify-rendered-review.ts` header_fit branch). Each late catch costs a build, a capture, a model review and one of the site's single design-repair allowance (`DESIGN_REPAIR_ALLOWANCE`), and a second defect turns into `design-blocked` and an operator redesign (#863: sites 7, 10). The fix moves the same sensor to the producer's own gate.

## Q1. Pick (a)

Reason: the save check already renders the site with its pinned frozen renderer in prepare mode (`pinnedRendererViolations` -> `runFrozenPrepare` -> `renderSitePackage` prepare branch), producing `06-images/preview/<slug>.html` with `preview.css` = `tokensToStylesheet(tokens, faces, packageStylesheet)`, package fonts and the logo with the same `logoHtml` shape, `menuHtml` from `packageMenuHtml(nav, menu_label)` and the same chrome. The header bytes equal the built page's header bytes except asset hrefs; photos never enter the header. Measuring that preview's home page before the scratch is deleted gives the review's exact definition of fit at save. Cost: one browser launch per save check (headless, a few seconds), and the measure must run inside the scratch lifetime.

Rejected (b): CSS rules are a second definition of "fits" (3a) and cannot see the rendered label width, font metrics or a mid-word break (site 4); every new layout trick needs a new rule. Rejected (c): the package owns header CSS by contract; a renderer rule that wins over the package removes design freedom and still cannot stop a package rule on a descendant from breaking fit (phone-chrome-fit U1 already shipped a renderer wrapping brand, renderer 1.9.3, and #863 still happened under 1.18.1).

Evidence: better-than-training, the functions named above, read 2026-11-23. #863 report (agent view, seen once on one network).

Pitfalls: (1) save and review judging differently: move the header_fit judgment out of `verify-rendered-review.ts` into one shared function both import (removal of the private copy), done-criterion: the same measured JSON gives the same failures at save and review. (2) A failed browser launch silently passing: the save check refuses loudly with the launch error (no skip), done-criterion. (3) Preview differs from build in the future: the measure runs on the renderer's own prepared output, so a renderer change moves both.

## Q2. Pick: every header width the review measures (360, 390, 1024, 1440), one shared width list

Reason: the desktop header rule (labels on one line at 1024+, `site-design.md`) sits in the same late-sensor loop with the same judgment function; covering it costs two more page loads in the same browser and removes the whole header class from review repairs. Cost: wider than #863's text; the review keeps its own captures (they are model evidence). Rejected: phone only, because the review would still spend repair allowance on desktop wrap that the same call could catch.

## Q3. Pick: the judgment is a pure function proven on recorded measured JSON; the CLI's browser step uses the existing capture stub seam in the suite

The existing CLI tests (about ten files) must not each launch a browser (6a: merge reds track host load). The capture library already has a no-browser seam (`SATELLITE_REVIEW_CAPTURE_STUB`, null browser, pass-shaped `PHONE_HEADER_STUB`). Open for the plan: reuse that seam for the save measure rather than adding a new env name, and how existing CLI tests get it (each sets it in its spawn env; no global preload change). Proof of the real path: one focused test with a real browser on a planted overflowing package (fixed-width `.site-logo` + `flex-shrink: 0`) refused and a known-good package passing; that is one launch in the suite, the same cost the existing `package-desktop-nav.test.ts` and `satellite-site-capture.test.ts` already pay. The judgment function's own tests replace the duplicate cases in `verify-rendered-review.test.ts` that test the same branch (delete only after naming the test that still catches each bug).

Stale fixtures: committed homepage-chain recordings (`record-homepage-chain.ts`) and the rendered-review cases are not changed by the save check unless a fixture package overflows; the plan must run them. No paid re-record expected.

## Leaves

One leaf `header-fit-at-save` holds Q1-Q3. No dependency on the photo fork.

## Question the fork does not ask

What does the designer read: the save check's refusal line must name width, the measured field and the clipping ancestors, so the designer can fix without guessing (the measure already returns `clip_ancestors`).
