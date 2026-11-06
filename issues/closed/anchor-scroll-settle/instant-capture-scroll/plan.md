# Plan: instant-capture-scroll

Slot A, phase plan.synthesis, 2026-11-05. Sources: `brief.md`, `design.md` (binding: forks/instant-arrival.md Taken 1a/2a plus corrections), live `page-measure.mjs`.

The bug, concretely: `captureAnchor` navigates to `url#id`, and `captureScrolled` runs `blepsis scroll`; both then screenshot and read state at once. On `html{scroll-behavior:smooth}` pages the scroll is still animating (fork D proof: scrollY 0, settles at ~957 ms), so `target_visible:false` and `scroll_y:0` get recorded. Removing the race, not waiting out the animation, is the locked fix.

## Decisions

- D1: In `captureAnchor`, after the first `navigateTab(browser, target, url)` returns and before `EXPR_FIRST_VISIBLE_H2_ID` and the fragment navigation, run one `evalVoid` setting `scroll-behavior: auto !important` on `document.documentElement` and `document.body`:
  `(() => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); document.body?.style.setProperty('scroll-behavior', 'auto', 'important'); })()`.
  Placement is after the first navigation because the tab opens on `about:blank` (design correction); `setProperty` with the priority argument keeps `!important` where `style.scrollBehavior = 'auto !important'` drops it. The fragment navigation is unchanged, so `:target`, `scroll-margin-top`, the first-visible-h2 pick and the pinned-cover hit-test are untouched.
- D2: In `captureScrolled`, replace the `innerHeight`-probe plus `blepsis scroll` pair with one `evalVoid`: `window.scrollBy({ top: Math.round(window.innerHeight * 1.5), behavior: 'instant' })`. `behavior:'instant'` bypasses CSS `scroll-behavior` in-page; the rounded 1.5-viewport delta and the unchanged `EXPR_SCROLLED_STATE` keep today's contract, including browser-clamped destinations on short pages.
- D3: No other file changes. `satellite-site-capture.ts` `MEASUREMENT_SOURCE_FILES` already lists `page-measure.mjs`, so `measurementIdentity()` changes and stored captures recapture on rerun (`peerCaptureCurrent` compares `manifest.measurement_hash === await measurementIdentity()` at prepare-rendered-review.ts:283). No package, renderer bundle or blepsis change: `scroll` stays available for other callers, the anchor path never used it, and a blepsis change would sit outside the measurement hash.
- D4: New proof cases land in `.claude/skills/_shared/libraries/page-measure.test.ts`, extending the existing FIXTURE_HTML/serveStatic/browser-launch pattern; no new fixture machinery.

No `Open for the plan:` questions exist in the design. No credentials are named anywhere; `akrogon status` shows no `Missing:` lines. No model or outside stage: proofs are local Chromium through the existing page-measure harness, so no grant count lines apply.

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `captureAnchor` (~L1470), `captureScrolled` (~L1453), `evalVoid` (~L1330), `EXPR_ANCHOR_STATE`/`EXPR_SCROLLED_STATE`/`EXPR_FIRST_VISIBLE_H2_ID` (~L380-412), `navigateTab` (~L1187).
- `.claude/skills/_shared/libraries/page-measure.test.ts` — `FIXTURE_HTML`, `serveStatic`, the nav-chrome and anchor/covered/all-hidden tests the new cases sit beside.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `MEASUREMENT_SOURCE_FILES` and `measurementIdentity` (~L94-115), the `captureScrolled`/`captureAnchor` call sites (~L524-527).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `peerCaptureCurrent` measurement-hash leg (~L283).
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — the manifest `measurement_hash` test (criterion 4's proof).
- `issues/chart/anchor-scroll-settle/forks/instant-arrival.md` — the D proofs (smooth settle ~957 ms, `scrollY 0` reading; `auto !important` + `scrollBy` instant reads destination immediately).

## Needed interfaces

- Existing exports only: `evalVoid` (module-private), `evalOnPage`, `navigateTab`, `bcOk`. `page-measure.d.mts` types (`ScrolledMeasure`, `AnchorMeasure`) are unchanged.

## Waves

Serial-solo: the only product unit is one file, so every wave holds one unit and A implements the plan itself with no workers.

- Wave 1, unit U1 — `page-measure.mjs`: D1 + D2 (two edits inside `captureAnchor`/`captureScrolled`).
  - Owns: `.claude/skills/_shared/libraries/page-measure.mjs`.
  - Shared test resource: none (tests are already committed; the implementation run uses the same local browser harness every existing capture test uses).
  - Lands first: nothing.

## File/criterion checklist

- `.claude/skills/_shared/libraries/page-measure.mjs` — D1 override in `captureAnchor`; D2 `scrollBy` in `captureScrolled` → criteria 1, 2, 3.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — new smooth-scroll cases (committed ahead of product code, `Test-Change:` trailer) → criteria 1, 3.
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — unchanged; existing manifest-hash test proves criterion 4.
- No doc affected: grep finds no document describing the scroll op call; `page-measure.d.mts` and satellite-capture comments stay accurate.

## Done-criteria proofs

### Criterion 1 — smooth pages land at the destination

New test "smooth scroll pages land at the destination in anchor and scrolled captures" in `page-measure.test.ts`: FIXTURE_HTML with `html { scroll-behavior: smooth }` added.
- `captureAnchor` on it must return `{ target_visible: true, covered_by_pinned: false }` with the PNG written — the state read and screenshot happen after the instant fragment landing.
- `captureScrolled` on it must return `scroll_y: 1200` exactly (`Math.round(800 * 1.5)`; the fixture's ~4200 px page admits it unclamped) and `pinned_visible: true`.
- `captureScrolled` on a short smooth page (one `.tall` div, height 1400) must return `scroll_y: 600`, the browser clamp `1400 − 800` — the "clamped destination" clause.

Proof command: `akrogon run-check --name c1-smooth-landing -- bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'smooth scroll pages land at the destination'`.
Observation: real boundary = `captureAnchor`/`captureScrolled` through the managed headless Chromium (the same calls `captureSitePages` makes). State before: `scroll-behavior: smooth` page, scroll in flight or at 0 at read time; after: reads at the destination. Product failure it catches: `target_visible:false`/`scroll_y:0` on smooth pages — the exact site-2 halt. Size: minutes (one browser launch plus four captures). Rerun trigger: any edit to the two captures, `evalVoid`/`navigateTab`, or the fixture.

Red at planning: both cases fail on current code — `target_visible` false (smooth anchor still near 0 or mid-animation; `covered_by_pinned` may also mis-fire since the target is not yet under the header) and `scroll_y` short of 1200/600.

### Criterion 2 — hidden and covered targets still fail truthfully

Existing tests, unchanged, in `page-measure.test.ts`:
- "anchor capture reports the truth when every h2 id is hidden" → `target_visible:false` (with the `:target` beacon proving the real fragment navigation still happened — D1 must not suppress `:target`).
- "a fragment arrival under the pinned header still reports covered" → `covered_by_pinned:true` for the no-`scroll-margin` target.

Proof command: `akrogon run-check --name c2-hidden-covered -- bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'every h2 id is hidden|still reports covered'`.
Observation: same boundary; the failure modes the signpost requires to keep failing. Size: minutes. Rerun trigger: edits to `captureAnchor`, `EXPR_ANCHOR_STATE`, or the pinned-cover probe.

Condition trace for D1 (which conditions it can reachably break): D1 mutates only `scroll-behavior`, so it cannot reach `checkVisibility` (hidden case — CSS `visibility:hidden` is unrelated) or the rect hit-test (covered case — geometry unchanged). It *can* break the covered case's arrival position, and the covered-rect check depends on landing at the same spot the smooth scroll would have reached: `scroll-margin-top: 0` keeps the target at the header regardless of scroll behavior, and the smooth variant inside the new criterion-1 test carries a third case — the covered fixture (`#sec-1 { scroll-margin-top: 0 }` under `scroll-behavior: smooth`) must still report `covered_by_pinned:true`. That case is the trace-level counterexample: without the override the anchor never arrives, so its red and green are both meaningful.

### Criterion 3 — non-smooth pages unchanged

Existing tests, unchanged, in `page-measure.test.ts`:
- "nav-chrome ops measure a synthetic fixture page" — non-smooth `captureScrolled` `scroll_y > 800`, `pinned_visible`, PNG, no `anchor_covered` key; non-smooth `captureAnchor` `target_visible:true`, `covered_by_pinned:false`, PNG.
- "anchor capture targets the first rendered-visible h2, not the first in source" and "anchor capture keeps the first visible h2 when it is the covered target" — the selection order D1 must not disturb.

Proof command: `akrogon run-check --name c3-non-smooth -- bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'synthetic fixture page|first rendered-visible h2|first visible h2 when it is the covered target'`.
Observation: same boundary; identical readings on pages without `scroll-behavior` — the override sets `auto`, the default. Size: minutes. Rerun trigger: any page-measure.mjs edit.

### Criterion 4 — measurement identity covers the change, no outside files

- `MEASUREMENT_SOURCE_FILES` already lists `page-measure.mjs` (satellite-site-capture.ts:95): `measurementIdentity()` hashes its bytes, and `peerCaptureCurrent` rejects a manifest whose `measurement_hash` differs (prepare-rendered-review.ts:283), so stored captures recapture on rerun with no satellite-site-capture.ts edit.
- Existing proof: test "manifest records the measurement_hash over the three measurement sources" in `satellite-site-capture.test.ts` recomputes the hash over `page-measure.mjs` bytes and asserts the manifest field equals it.
- Proof command: `akrogon run-check --name c4-measurement-id -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts -t 'measurement_hash over the three measurement sources'`. Green now; stays green since no file in the trio changes outside page-measure.mjs (the hash value drifts — that is the invalidation — while the test recomputes expectations live, so it stays green by construction).
- The "no package, renderer bundle or blepsis file changes" leg is proven by the leaf diff: `git diff AKROGON_BASE --stat` shows only `page-measure.mjs` plus the test file. Observation boundary: the committed diff itself. Size: seconds. Rerun trigger: every commit of this leaf.

## Red-at-planning record

Criterion tests written and run before product code through `akrogon run-check`.

- c1-smooth-landing: red as planned (`check c1-smooth-landing: 1`). On the unmodified code the smooth-page anchor read the mid-animation page: `target_visible: false` against expected `true`. The scrolled, clamped and covered cases follow in the same test.
- c2-hidden-covered: green (`check c2-hidden-covered: 0`) — unchanged behavior the leaf must keep.
- c3-non-smooth: green (`check c3-non-smooth: 0`) — unchanged behavior the leaf must keep.
- c4-measurement-id: green (`check c4-measurement-id: 0`) — hash already covers `page-measure.mjs`.

Red output (anchor case):

```
expect(anchor).toEqual({ target_visible: true, covered_by_pinned: false })
  { "covered_by_pinned": false, -"target_visible": true, +"target_visible": false }
```

## Notes for review

- Brief vs design: none conflicting; the design is the binding restatement of the brief.
- `ScrolledMeasure` in `page-measure.d.mts` still declares `anchor_covered` though the producer dropped it in live-replay #19; pre-existing drift outside this leaf's scope.
