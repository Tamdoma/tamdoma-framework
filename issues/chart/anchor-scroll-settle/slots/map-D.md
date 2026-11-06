# Territory Map: anchor-scroll-settle (Seat D)

## Systems Lens (1a)
- **Stock:** Viewport scroll offset (`window.scrollY`) and the derived post-arrival state (`EXPR_ANCHOR_STATE`: `target_visible`, `covered_by_pinned`; `EXPR_SCROLLED_STATE`: `scroll_y`, `pinned_visible`) + captured PNG bytes.
- **Flows:** Same-document `#fragment` navigation in `captureAnchor` and 1.5-viewport delta scroll in `captureScrolled` drive `window.scrollY`; `screenshot` and `evalOnPage` sample it immediately after the command returns.
- **Broken loop:** `blepsis navigate` on a same-document `#fragment` has no `loaderId` (`cdp-core.mjs` `navStr` cancels `loadEvent`, checks `readyState === 'complete'`, and returns at `scrollY = 0`), and `blepsis scroll` runs `window.scrollBy({ behavior: 'auto' })` which defers to CSS `scroll-behavior: smooth`. Sampling before the ~50-frame compositor animation finishes fails valid smooth-scroll packages, pushing designers to strip `scroll-behavior: smooth` to pass the gate.

## 1. Material Forks

### Fork 1: How `captureAnchor` and `captureScrolled` reach settled scroll state before `screenshot` and state read
- **Option 1a (Pick): Force instant scroll on the page before the scroll/fragment action.** In `captureAnchor`, set `document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important')` before `navigateTab(browser, target, url + '#' + (visibleId ?? anchorId))`; in `captureScrolled`, scroll with instant behavior (or the same CSS override) before `screenshot` and `EXPR_SCROLLED_STATE`.
  - *Reason:* Preserves real `#fragment` navigation (`:target`, `location.hash`, `scroll-margin-top`, sticky-header hit-test) while making the browser land at final layout in 0 ms without timers or polling (lock 1a, 3a).
  - *Cost:* Mutates inline `style.scrollBehavior` on `documentElement` in the throwaway capture tab (closed in `finally`).
- **Option 1b: Let smooth scroll animate and await scroll-position stability before `screenshot` and state eval.**
  - *Reason:* Leaves DOM inline styles untouched and exercises the animation curve.
  - *Cost:* Adds ~750–960 ms per capture and requires a polling/timer loop with fragile edge cases when a target is hidden or near `scrollY = 0`.
- **Option 1c: Enable `emulate_media` `reduced-motion` before fragment navigation / scroll.**
  - *Reason:* Uses an existing `blepsis` command.
  - *Cost:* **Does not work** when `html { scroll-behavior: smooth }` is declared outside `@media (prefers-reduced-motion: no-preference)` (proven live: `window.scrollY` stays `0`).

### Fork 2: How `captureScrolled` dispatches its 1.5-viewport scroll
- **Option 2a (Pick): Single in-page `evalVoid` calling `window.scrollBy({ left: 0, top: Math.round(window.innerHeight * 1.5), behavior: 'instant' })`.**
  - *Reason:* Deletes one redundant round-trip (`evalOnPage` to compute `px` + `blepsis scroll` which itself runs an eval calling `window.scrollBy`) and uses standard JS `behavior: 'instant'` (matching `motion-probe.mjs` #272).
  - *Cost:* Stops calling `blepsis scroll` from `captureScrolled` (`SERVE_OPS` still keeps `'scroll'`).
- **Option 2b: Keep `bcOk(browser.runtimeDir, ['scroll', target, '0', String(px)])` and set `scroll-behavior: auto !important` in the `px` eval.**
  - *Reason:* Preserves the exact `blepsis scroll` op sequence.
  - *Cost:* Retains the extra round-trip to compute `px` in page, return to Node, and send back into page.
- **Option 2c: Change `blepsis` (`cdp-core.mjs` `scrollStr`) from `behavior: 'auto'` to `behavior: 'instant'`.**
  - *Reason:* Fixes delta scrolling for all `blepsis scroll` callers.
  - *Cost:* Crosses repo boundary (`/home/ivan/Work/infra/blepsis`), requires binary reinstall, and still leaves `captureAnchor` (`navigate`) broken.

### Fork 3: Where in `captureAnchor` the `scroll-behavior: auto !important` override runs
- **Option 3a (Pick): Fold `document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important')` into the pre-fragment step (inside `EXPR_FIRST_VISIBLE_H2_ID` or an `evalVoid` right before fragment `navigateTab`).**
  - *Reason:* The first `navigateTab(browser, target, url)` has already committed the document; the second `navigateTab(browser, target, url + '#' + ...)` is same-document so the root inline style persists and lands the fragment jump synchronously in 0 extra round-trips (if in `EXPR_FIRST_VISIBLE_H2_ID`) or 1 `evalVoid`.
  - *Cost:* Couples root scroll-behavior reset to `captureAnchor`'s pre-fragment step.
- **Option 3b: Navigate directly from `about:blank` to `url#id` without overriding `scroll-behavior`.**
  - *Reason:* Hopes cross-document load with hash skips smooth scroll.
  - *Cost:* **Fails live in Chromium 1243** (`yCrossDoc: 0` on `html { scroll-behavior: smooth }`) and breaks `anchor-visible-target` (#463), which must inspect `h2[id]` visibility at final viewport before picking the fragment.

## 2. What Each Option Could Break or Invite Later
- **Option 1a / 2a / 3a:** If a future page scrolls a non-root container (`body` or a wrapper with `overflow: auto; scroll-behavior: smooth`) on fragment arrival, overriding only `document.documentElement` would leave that container smooth-scrolling; setting `scroll-behavior: auto !important` on both `documentElement` and `body` (or via a `<style>*,*::before,*::after{scroll-behavior:auto!important}</style>`) closes that gap.
- **Option 1b (polling stability):** Invites false passes/hangs: (1) on frames 0 and 1 after `navigateTab(url + '#id')`, Chromium reports `window.scrollY === 0` on *both* frames before moving to `2` on frame 2, so a 2-frame rAF equality check exits at `scrollY = 0`; (2) requiring `scrollY > 0` or `scrollend` hangs until timeout when all `h2[id]` are hidden (`all-hidden.html`, lock 3a) or when the target sits near `scrollY = 0`.
- **Option 1c (`reduced-motion`):** Breaks any package with bare `html { scroll-behavior: smooth; }` (including `pattern-mockup-template.html` and issue #553's repro).
- **Option 2c (editing `blepsis`):** Invites version skew between checkouts and hides the fix outside `measurementIdentity()`'s hashed source set (`MEASUREMENT_SOURCE_FILES` in `satellite-site-capture.ts`), breaking lock 7a (automatic recapture on rerun).

## 3. Practitioner Questions, Pitfalls & External Operation Proof
- **Pitfall 1 — CSS `auto` vs JS `'instant'`:** In CSS, `scroll-behavior` only accepts `auto | smooth`; `CSS.supports('scroll-behavior', 'instant')` is **`false`** in Chromium 1243 (setting `'instant'` via CSS is silently ignored!). Conversely, in JS `window.scrollBy({ behavior })`, `'auto'` defers to CSS `scroll-behavior` (animating when smooth), while `'instant'` forces an immediate jump.
- **Pitfall 2 — Screenshot precedes state eval:** Both `captureAnchor` and `captureScrolled` run `bcOk(..., ['screenshot', ...])` *before* `evalOnPage(..., EXPR_ANCHOR_STATE / EXPR_SCROLLED_STATE)`. Settling inside the state eval would leave the PNG captured at `scrollY = 0`.
- **Pitfall 3 — `document.getAnimations()` is blind to smooth scroll:** Compositor smooth scrolling reports `document.getAnimations().length === 0` on every frame.
- **Pitfall 4 — Recapture hash (lock 7a):** Editing `page-measure.mjs` automatically changes `measurementIdentity()` (`satellite-site-capture.ts`), invalidating stored `manifest.json` `measurement_hash` so existing networks recapture on rerun.
- **External operation proof (live local Chromium 1243 via `page-measure.mjs` + `blepsis serve`, 2026-11-05):**
  - Unmodified `captureAnchor` / `captureScrolled` on `html { scroll-behavior: smooth }` (`#sec-2` at `y = 2404`, sticky header `64px`, `scroll-margin-top: 80px`): returned `anchor: { target_visible: false, covered_by_pinned: false }` and `scrolled: { scroll_y: 0, pinned_visible: true }`.
  - rAF trace after `navigateTab(url + '#sec-2')`: `frame 0: y=0`, `frame 1: y=0`, `frame 2: y=2`, ..., `frame 51: y=2404` (`anims: 0` throughout; ~957 ms to settle).
  - With `documentElement.style.setProperty('scroll-behavior', 'auto', 'important')` before fragment `navigateTab` and `window.scrollBy({ left: 0, top: Math.round(window.innerHeight * 1.5), behavior: 'instant' })`: returned `scrollY: 2404`, `top: 79.90625` (`target_visible: true, covered_by_pinned: false`) and `scrolledY: 1200` immediately.

## 4. Evidence
- `[operator]` `issues/chart/anchor-scroll-settle/INTAKE.md` (#553) & `issues/chart/anchor-scroll-settle/forks/signposts.md` (`Taken`), read 2026-11-05.
- `[better-than-training]` `.claude/skills/_shared/libraries/page-measure.mjs`: `EXPR_SCROLLED_STATE`, `EXPR_ANCHOR_STATE`, `EXPR_FIRST_VISIBLE_H2_ID`, `navigateTab`, `captureScrolled`, `captureAnchor`, read 2026-11-05.
- `[better-than-training]` `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`: `navStr` (skips `loadEvent` when `!result.loaderId` on same-document hash nav), `scrollStr` (`window.scrollBy({ ..., behavior: 'auto' })`), read 2026-11-05.
- `[better-than-training]` `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`MEASUREMENT_SOURCE_FILES`, `measurementIdentity`, `captureSitePages`), `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (`Step 2: Judge P1`), `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (`measuredStateFailures`), `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` (`reachSnapExpr` `behavior: "instant"`), `.claude/skills/_shared/libraries/page-measure.test.ts`, read 2026-11-05.
- `[practitioner]` Live local Playwright Chromium (`/home/ivan/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`) + `blepsis` proof calls, 2026-11-05.

## 5. Fog
- None material to this chart; one adjacent observation outside satellite-review: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (`EXPR_CARDS`) calls `card.scrollIntoView({ block: 'center' })` without `behavior: 'instant'` before reading `card.getBoundingClientRect()`.
