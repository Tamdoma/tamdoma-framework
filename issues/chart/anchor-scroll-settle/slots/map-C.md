# Map C: anchor-scroll-settle (#553)

## System (lock 1a)
- Stock: page scroll position, and the anchor-state reading taken from it (`EXPR_ANCHOR_STATE` in page-measure.mjs).
- Flows: fragment navigation (`navigateTab` to `url#id`) -> browser scroll (animated when the site sets `scroll-behavior: smooth`) -> screenshot + state read.
- Broken loop: the read happens before the scroll settles, a correct page fails `target_visible`, the gate halts, and designers delete smooth scroll to suit the check. The check shapes the design instead of measuring it.
- Fix direction per locks: make the measurement read settled state with existing navigation/eval helpers. No new check, no pass widening (3a), no client `.spec`, renderer bundles frozen (4a).

## Forks

### F1. How does the capture get settled state?
- O1 Wait for settle in page-measure after the scroll-triggering op, before screenshot and state read. Pick. Reason: measures the real arrival the user gets, page unmutated (3a), covers both captures (F3). Cost: one shared wait helper plus its timeout rule (F2).
- O2 Force instant scroll (inject `scroll-behavior: auto !important`, or `scrollIntoView({behavior:'instant'})`). Rejected. It mutates the page under test or replaces a real anchor arrival (the `captureAnchor` comment requires a real arrival, not scrollIntoView), and skips scroll-triggered effects a real arrival produces. Cheaper and deterministic, but the screenshot then shows a state no visitor reaches by that path.
- O3 Emulate `prefers-reduced-motion` for the capture. Rejected. It only stops smooth scroll when the site gates it behind that media query. The reported site set it unconditionally, so this fixes nothing there.
- O4 Fixed sleep. Rejected per lock. Smooth duration grows with distance, so any fixed delay is both too short for far targets and wasted time on instant pages.
- Break/invite: O1 adds capture latency only while a scroll is moving. O2 invites future captures to keep mutating pages until the evidence no longer matches the shipped site.

### F2. What counts as settled, and what happens on timeout?
- O1 In-page wait: one eval whose promise resolves when `window.scrollY` is unchanged across consecutive animation frames (blepsis eval uses `awaitPromise: true`, cdp-core.mjs evalStr). Pick. Reason: one round trip, no polling subprocess loop, ends immediately when no scroll occurs.
- O2 `scrollend` event only. Rejected as sole signal. It never fires when nothing scrolls (hidden target, target already in view, short page), so every such capture would burn the full timeout.
- O3 Wait until `target_visible` is true. Rejected. It widens what passes (3a): a target crossing the viewport in transit, or one that becomes visible for unrelated reasons, could pass, and a truly hidden target waits out the timeout instead of failing fast.
- Timeout pick: on timeout, read and report the state as-is (today's truth, possibly a fail), never hang or throw a new error class. Reason: a page that scrolls forever should fail on its rendered state, not crash the gate. Cost: a genuinely slow settle past the cap still false-fails, so the cap must exceed real smooth durations (proof call, below).
- Break/invite: stable-`scrollY` cannot see a nested scroller animating (see Fog). Waiting for stability also waits out unrelated auto-scroll scripts, which is correct for the screenshot but adds their duration to the capture.

### F3. Scope: captureAnchor only, or also captureScrolled?
- Pick: both, through the one F2 helper (lock carries this finding). Evidence: `captureScrolled` in page-measure.mjs calls blepsis `scroll`, whose delta path runs `window.scrollBy({behavior: 'auto'})` (cdp-core.mjs `scrollStr`), and `behavior: 'auto'` defers to the CSS `scroll-behavior` value, so a smooth page animates that scroll too. It then screenshots and reads `EXPR_SCROLLED_STATE` (`scroll_y`, `pinned_visible`) immediately.
- Why #553 only surfaced on the anchor: a sticky header reads visible early in the animation, so `pinned_visible` usually still passes, but `scroll_y` and the PNG are mid-flight and wrong.
- Cost: the scrolled capture on smooth pages gets slower by the animation time. Break risk: existing tests assert `scroll_y > 800` after a 1.5-viewport scroll; settled reads make that assertion more, not less, true.
- Out of scope unless proof says otherwise: other implicit scrolls (`measureFocusOrder` Tab-walk, menu clicks). No failure reported there; widening now adds waits everywhere with no evidence (see Fog).

### F4. Where does the wait live: page-measure or blepsis navigate/scroll?
- Pick: page-measure.mjs only. Reason: the anchor path uses blepsis `navigate`, not `scroll`, so a blepsis-scroll fix cannot fix #553; and making generic `navigate` wait for scroll settle changes semantics and cost for every blepsis caller. `navStr` already returns at once for same-document navigations (no `loaderId`, `waitForDocumentReady` sees `readyState: complete`), which is correct for a navigation op. Settling is a measurement concern, so it belongs with the captures.
- Cost: any future capture that scrolls must remember the helper. Mitigated by both current scroll captures sharing it in one file.

## Practitioner questions and pitfalls
- Q1. Does smooth scroll actually animate in the managed headless Chromium (active tab, focus emulation on), or does it complete instantly there? If instant, a test cannot reproduce #553 and proves nothing. Must be answered by the proof call before handoff.
- Q2. How long does Chromium take to smooth-scroll the fixture distance (~2800px to `#sec-2` in page-measure.test.ts `FIXTURE_HTML`)? Sets the F2 timeout floor.
- P1. The wait must sit before the screenshot in both captures, not only before the state eval, or the PNG evidence stays mid-scroll while the verdict reads settled.
- P2. `covered_by_pinned` (`JS_PINNED_COVER`) hit-tests the target centre; read mid-scroll it can report cover from transit under the sticky header. Settling fixes this too, but a regression test should keep the existing covered case (`covered_by_pinned: true` without scroll-margin) passing.
- P3. Each blepsis op is bounded by `OP_TIMEOUT_MS` (30s) in page-measure.mjs; an in-page settle promise must resolve or time out well inside that, or the op dies as an ambiguous timeout instead of a reading.

## External operation and proof call
- No external API or service. The only outside operation is the local browser.
- Required local proof before handoff: in page-measure.test.ts harness (`launchIsolatedBrowser` + local static server), add `html { scroll-behavior: smooth; }` to the fixture and show (a) current `captureAnchor` reports `target_visible: false` or the settled state differs, (b) after the fix it reports true with the settled screenshot, (c) `captureScrolled` reads full `scroll_y`, (d) all-hidden still reports `target_visible: false` and the no-scroll-margin case still reports `covered_by_pinned: true`.
- Local availability confirmed 2026-11-05: Playwright-managed Chromium under `~/.cache/ms-playwright` (chromium-1248), system Chromium 156, `blepsis` on PATH.

## Evidence
- Operator: INTAKE.md (#553 report, apollo-house site-2 halt, removing smooth scroll made it pass), read 2026-11-05.
- Better-than-training (inspected code, 2026-11-05): `.claude/skills/_shared/libraries/page-measure.mjs` (`captureAnchor`, `captureScrolled`, `EXPR_ANCHOR_STATE`, `EXPR_SCROLLED_STATE`, `JS_PINNED_COVER`, `navigateTab`, `evalOnPage`); `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` (`navStr`, `waitForDocumentReady`, `scrollStr`, eval `awaitPromise`); callers in `.claude/skills/_shared/libraries/satellite-site-capture.ts` (scrolled/anchor jobs); existing tests and `FIXTURE_HTML` in `.claude/skills/_shared/libraries/page-measure.test.ts`. No smooth-scroll stance found in the review contract text searched.
- Model-knowledge: `behavior: 'auto'` in `scrollBy` follows the CSS `scroll-behavior` property; `scrollend` does not fire when no scroll occurs. Both need the local proof, not trust.

## Fog
- Nested scroll containers: if a design scrolls an inner element instead of the window, `scrollY` stability is blind to it. No current site evidence; cannot yet say if this needs handling.
- Layout shift after settle (late fonts/images moving the target after the scroll stops) can still stale the reading. Pre-existing, separate mechanism, not #553.
- Whether `measureFocusOrder`'s Tab-walk reads mid-smooth-scroll on smooth pages. Unreported; would need its own reproduction before touching it.
