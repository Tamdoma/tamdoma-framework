# Territory map, chart review-capture, slot D

Read 2026-11-12 at HEAD be597f3f52. PM = `.claude/skills/_shared/libraries/page-measure.mjs`. Probe = one local headless run on a throwaway fixture (390 px menu with `animation: panel-down 220ms`, 1024 px bar with 90 px links), deleted after.

## 1. Verified at HEAD

- V1 (#607) true. `captureMenuOpen` clicks `details.site-menu > summary`, takes the screenshot on the next line, then reads `EXPR_MENU_STATE`. Probe: 4 ms after the click the panel has `opacity: 0` and 1 running animation.
- V2 (#612) true. `EXPR_HEADER_FIT` on four nav labels that each wrap between words returns `{"form":"inline","wrapped":false,"broken_labels":0,"overflow_px":0,"links":4,"rows":1}`. `rows` groups link tops within 4 px. `broken_labels` only flags one word split over two tops or cut by the viewport edge.
- V3 new. The between-word wrap pass was a decision, not an oversight: `issues/closed/satellite-nav-contract/package-desktop-nav/brief.md:21` ("a rail label wrapping between words passes"). The rubric repeats it: `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:74` defines `broken_labels` as "clipped or ellipsized".
- V4 new. The CTA is never measured. `EXPR_HEADER_FIT` takes only `ul > li > a` or a group `summary` under the renderer nav hooks. Probe: the fixture CTA outside the list is not in `links`. `EXPR_PHONE_HEADER` (360/390) measures brand, overflow and toggle only, so the phone CTA report cannot be seen either.
- V5 new. `broken_labels` reads only direct text-node children of the link. A label inside a `<span>` is skipped. The plan promised a fallback (`package-desktop-nav/plan.md:27`) that is not in the code.
- V6 new. All 7 screenshot call sites in PM (`measureOnce`, `captureMenuOpen`, `captureNavGroupsOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`) shoot right after load or after the triggering action. `measureOnce` shoots before `EXPR_FONTS` awaits `document.fonts.ready`. The only `emulate_media reduced-motion` call is in `measureOnce`, after the screenshot, for the hidden-element diff.
- V7 new. No motion rule exists for satellite packages: no `reduced-motion`, `animation` or `nowrap` text in `design-satellite-homepage/` or `dev-render-satellite/scripts/`. `site-design.md:89` says the renderer supplies no label styling.
- V8 the gate. `measuredStateFailures` in `test-audit-satellite-network/scripts/verify-rendered-review.ts` blocks on `wrapped`, `broken_labels`, `overflow_px`, `form`. The rubric line 77 says reviewer and checker "run one rule", which steers the reviewer to trust the JSON over the PNG.

## 2. Mechanisms

- M1 capture instant. A screenshot is taken at whatever point of the animation and font timeline the tab has reached. PM has no step that brings the page to its resting state, so any package animation that starts on load, on `[open]`, or on a font swap can be judged mid-way. The menu fade is the first case to block a gate; nav-group panels and load-in animations have the same exposure.
- M2 named defects instead of facts. The header measure answers "did one of four known failures happen" (second row, split word, overflow, wrong form). It does not report what a visitor sees: how many lines each label takes. Its element list is the renderer nav hooks, so package-authored controls (CTA) are outside it.
- Shared cause: yes at one level. Both give the reviewer a proxy that can differ from the resting rendered page, and the rubric tells the reviewer the proxy is the rule. The fixes are two parts: one settle step, one fact.

## 3. Forks

Q1. How does a capture reach the resting state?
- O1a one shared step before every screenshot: await `document.fonts.ready`, then call `finish()` on every animation from `document.getAnimations()` whose end time is finite. No timer. Probe: `opacity: 1`, 0 running, in the same eval. Same rule Playwright uses for `animations: "disabled"`. Could break: an animation chained from `animationend` (one more pass needed), JS-timed motion (packages carry no scripts per `anchor-scroll-settle/forks/instant-arrival.md:20`; the renderer nav script sets `open` only).
- O1b await `Animation.finished`. Probe: settled after 235 ms. Needs a timeout for long or infinite animations, and headless tabs can starve. The same shape was rejected as 1b in anchor-scroll-settle.
- O1c emulate `prefers-reduced-motion`. Probe: no effect, `opacity: 0`, 1 running, because the package has no media rule (V7). It would also judge a page most visitors do not get.
- O1d renderer or package rule forbidding opacity-start animations. Removes a design the visitor sees correctly. Covers one animation shape.
- O1e fixed sleep. Rejected as 1c in anchor-scroll-settle.
- Pick O1a. The page was right and the observation was wrong, so the producer to fix is the capture. No timer, no threshold.

Q2. May a capture show an in-between state?
- O2a never for finite animations. Infinite ones are left running and stay reported in `motion_observed`.
- O2b cancel infinite ones to their first frame (Playwright does). Shows a state no visitor sees for long.
- Pick O2a.

Q3. Where does the settle step apply?
- O3a all 7 call sites through one `screenshot` helper in PM.
- O3b `captureMenuOpen` only.
- Pick O3a (1a, 3a). O3b leaves nav-groups and load-in animations to produce the next report. Cost: PM changes `measurementIdentity()`, so built networks recapture on rerun (6a path). Contrast and hidden-element evals in `measureOnce` then also read the resting page. Check the capture-session storefront fixture: its screenshot hashes will change on animated pages.

Q4. How is a wrapped label measured?
- O4a line boxes: `Range.selectNodeContents(label)`, count distinct tops of `getClientRects()` (4 px tolerance, as `rows`). Probe: 2 for every wrapped label and the CTA. Covers nested spans (V5). The split-word test reuses the same rect walk.
- O4b height against line-height. Wrong with padding, `line-height: normal`, icons.
- Pick O4a. Output: `label_lines` as a list of `{text, lines}` for labels over one line.

Q5. Fact or blocking finding?
- O5a fact in the JSON plus one rubric sentence: the reviewer judges each listed label against the PNG and the site's design direction. `measuredStateFailures` requires the field to be present and does not judge its value.
- O5b code blocks when one row holds two or more links and any label has more than one line. A rail is exempt.
- O5c code blocks on any label over one line. Contradicts V3.
- Pick O5a (4a). A deliberate two-line rail label was passed on purpose, and geometry cannot tell intent (`chart/satellite-nav-contract/forks/nav-contract.md:46`). Rubric line 77 must change so measured fields are no longer described as the whole rule. The new reviewer fail is a change to what blocks: N4.

Q6. Which elements and widths?
- O6a every visible link, button and summary with text inside the chrome root (`JS_CHROME_ROOT`), minus the brand and closed-menu content, at 360, 390, 1024, 1440. The open phone menu's links get the same field in `menu_open`.
- O6b nav links at 1024 and 1440 only.
- Pick O6a. O6b misses both CTA cases in #612. The brand stays out: it wraps by decision (`phone-chrome-fit/design.md:10`). Low confidence: I did not see real package CTA markup, so the selector needs a look at a package fixture.

Q7. Fix at the package producer instead?
- O7a renderer `:where()` default `white-space: nowrap` on nav labels. A label that does not fit then overflows or drops a row, which `overflow_px` and `wrapped` already block. Forbids the rail label allowed in V3, any package rule overrides it, and the CTA is package markup.
- O7b one sentence in `site-design.md` telling the design agent that bar labels and the CTA stay on one line at 1024, plus Q4's fact reaching the design repair unit.
- Pick O7b with Q4. O7a is a fixed rule over intent (4a) and does not cover the CTA.

## 4. Practitioner questions and pitfalls

- P1 infinite or looping animations: `finish()` throws on infinite end time. Skip them (Q2). Tier 1, Playwright `animations` option, https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/api/params.md, read 2026-11-12: finite ones are fast-forwarded, infinite ones cancelled.
- P2 transitions with delay: a pending transition is already in `getAnimations()`, so `finish()` covers it. Tier 1, MDN, https://developer.mozilla.org/en-US/docs/Web/API/Document/getAnimations, read 2026-11-12: includes CSS animations, CSS transitions and Web Animations. The page does not state pseudo-element or shadow-tree coverage. Verify `::before` icon animations (site-9 close icon) in the leaf proof.
- P3 JS-driven menus: not reachable by any CSS-level settle. Tier 2, Chromatic, https://www.chromatic.com/docs/animations/, read 2026-11-12: CSS animations paused at the end of their cycle, JS ones not controlled. If packages ever get scripts this fork reopens.
- P4 fonts: wrap changes when a web font swaps in. The settle step awaits `document.fonts.ready` before both the screenshot and the header eval.
- P5 hyphenation and `overflow-wrap`: a hyphenated word gives two line boxes. `label_lines` reports it, the split-word test already blocks it.
- P6 deliberate two-line label: stays a reviewer judgment (Q5).
- P7 icon-only links: no text rects. Report nothing for them, do not count as zero lines.
- P8 zoom and device scale: captures run at scale 1. Line counts are layout facts and do not depend on scale. Text zoom is out of scope.
- P9 `details` itself: Chrome can animate `::details-content` with `transition-behavior: allow-discrete`. Same `getAnimations()` path, include in the fixture.
- P10 reduced-motion emulation: Tier 1, CDP `Emulation.setEmulatedMedia`, https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Emulation.pdl, read 2026-11-12: emulates media features only, it stops nothing by itself. Probe agrees (O1c).
- P11 `Range.getClientRects()`: Tier 1, MDN, https://developer.mozilla.org/en-US/docs/Web/API/Range/getClientRects, read 2026-11-12: aggregates element client rects. The page does not state one rect per line. Group by top, never count rects.

## 5. Proposed split

- L1 settled-capture: one screenshot helper in PM that settles first (Q1 to Q3), used by all 7 call sites. Check: a fixture with a 220 ms opacity-start menu panel, an animated nav-group panel and a load-in fade gives resting-state PNGs and unchanged measured fields.
- L2 label-lines: `label_lines` in `header_fit` (both shapes) and `menu_open` (Q4, Q6), the rubric sentence and line 77 wording (Q5), the `site-design.md` sentence (Q7). Check: the #612 shape reports every wrapped label and the CTA, a one-line bar reports none, a rail label is reported and not blocked by code.
- Dependency: L2's `menu_open` part reads after L1's settle in the same function. Both edit PM. Run L1 first, or merge into one leaf if A wants one PM change and one recapture.

## 6. Outside operations and smallest proof

- None live or paid. Local headless Chromium through blepsis on framework fixtures only.
- L1 proof: the probe above, kept as a test beside `dev-render-satellite/test/package-menu.test.ts`. Pixel check: panel opacity 1 and 0 running finite animations at screenshot time.
- L2 proof: extend `dev-render-satellite/test/package-desktop-nav.test.ts` ("a wrapped bar, a broken label and an overflowing bar") with the between-word case and a CTA.
- N6: build fixtures from synthetic labels, not the client labels quoted in #612.

## 7. Redundant parts that can go

- R1 the direct-text-node filter and per-word offset loop in `broken_labels` fold into the one Range walk of Q4.
- R2 `rows` as a separate unjudged diagnostic stays only if `wrapped` still needs it. It does, so no removal.
- R3 the `scroll-behavior` override in `captureAnchor` and the instant `scrollBy` stay: scrolling is not in `getAnimations()` (`instant-arrival.md:18`).
- R4 rubric line 77 ("reviewer and checker run one rule") is the text that let a visible wrap pass. Reword, do not add a second rule beside it.
- R5 not found: any design-time run of the header measure. `_shared/libraries/homepage-design.ts` only mentions the capture in a comment. If the design step has no measure, Q7's O7b is instruction only.
