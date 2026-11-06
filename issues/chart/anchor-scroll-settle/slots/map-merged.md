# Merged map: anchor-scroll-settle (#553)

Sources: A's reading and proof, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stock: window scroll position, the anchor and scrolled state readings, and the PNG. Flows: same-document fragment navigation in `captureAnchor` and a 1.5-viewport `blepsis scroll` in `captureScrolled`, then `screenshot`, then the state eval. Loop: the read happens mid-animation, a correct page fails, and designers delete smooth scroll to suit the check.
- (B,C,D) `blepsis` `navStr` returns at once for a same-document hash (no `loaderId`); `scrollStr` uses `scrollBy({behavior:'auto'})`, which follows CSS `scroll-behavior`. So both captures read mid-flight on smooth pages. (C,D) The screenshot precedes the state eval, so a fix must act before the screenshot.
- (A proof, Playwright Chromium, 2026-11-05) `location.hash` jump on `html{scroll-behavior:smooth}`: immediate scrollY 0; frame-stable wait settled at 2828 after 1038 ms.
- (D proof, through page-measure.mjs and blepsis, Chromium 1243) unmodified captures on a smooth page: `target_visible:false`, `scroll_y:0`. rAF trace: frames 0 and 1 at y=0, then moving, settled at frame 51 (~957 ms). `document.getAnimations()` is empty throughout. With `scroll-behavior: auto !important` on the root before the fragment navigation, and `scrollBy({behavior:'instant'})`: target at top 79.9 (visible, not covered), scrolled y 1200, immediately.
- (D) editing page-measure.mjs changes `measurementIdentity()` (`MEASUREMENT_SOURCE_FILES`), so existing networks recapture on rerun (7a).

## Q1 settle versus instant (differ)

- O1 (B,C pick) wait for scroll stability in the page before the screenshot and the state read, for both captures, through one helper; on timeout report the state as read (C). Cost: about 1 s per capture on smooth pages; a frame-stability rule must not exit on the first idle frames (D trace), and an event-only wait hangs when nothing scrolls (B,C).
- O2 (D pick) force instant scrolling in the capture tab: set `scroll-behavior: auto !important` on the root (and body, D) before the fragment navigation; `captureScrolled` scrolls with `behavior:'instant'` in one eval. Real fragment navigation, `:target`, scroll margin and cover hit-test stay. No timer or timeout. (C) rejects it as mutating the page under test and skipping scroll-triggered effects of a real arrival.
- Rejected by all: fixed sleep; reduced-motion emulation (does not stop an unconditional `scroll-behavior: smooth`, D proven live); waiting until visible (widens what passes).

## Q2 where (agree)

- (B,C,D) in page-measure.mjs only; not in blepsis (C: the anchor path does not use `scroll`; D: cross-repo skew and outside the measurement hash).

## Q3 scope (agree)

- (B,C,D) both `captureAnchor` and `captureScrolled`. Not focus-order walks or other scrolls without a report (C). (D fog) `finished-site-review/site-capture.ts` `scrollIntoView` without instant behavior: adjacent, not charted.

## Where slots differ

- Q1: O1 (B,C) versus O2 (D).
