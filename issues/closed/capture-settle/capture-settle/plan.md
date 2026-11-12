# Plan: capture-settle

One settle step inside `.claude/skills/_shared/libraries/page-measure.mjs`: await `document.fonts.ready`, then finish each animation `document.getAnimations()` returns whose `playState` is `running`, whose `timeline === document.timeline`, whose `effect !== null`, whose `effect.getComputedTiming().endTime` is finite and whose `playbackRate !== 0`. One pass, no timer, no second pass. It runs once per triggering action after that action and before every screenshot and every layout/visibility read in the seven capture ops, plus once after `emulate_media reduced-motion` and once after the flip back to `none` inside `measureOnce`.

## Decisions

- D1: The settle is an in-page eval expression (`EXPR_SETTLE`), shaped like `EXPR_FONTS` — an async IIFE whose promise resolves to `JSON.stringify(null)`. blepsis `eval` awaits returned promises (existing `EXPR_FONTS` behaviour). No exported API change; a non-exported `settlePage(browser, target)` wrapper calls `evalOnPage` with it. No `try/catch` around `finish()`: the five-condition filter admits only states `finish()` accepts (finite end time, non-zero rate), so a rejection names a real failure and surfaces as a loud eval error.
- D2: `measureOnce` order: `openPage` → `setViewport` → `EXPR_MOTION` (`motion_observed` records natural motion, design lock) → settle → `screenshot` → `evidence.afterScreenshot` → `EXPR_OVERFLOW` … `EXPR_DESIGN_PROFILE` → `emulate_media reduced-motion` → settle → `EXPR_HIDDEN` (`newly_hidden` is a judged visibility read) → `emulate_media none` → settle → `evidence.beforeScriptOff` → `set_script_enabled false` + `reload` → `EXPR_TEXT_CHARS` (no settle: the design correction names the script-off text count as needing none).
- D3: `captureMenuOpen`: settle once after the `click` (whether or not it ran — a no-menu page has only load-in animations, still settled before the state read), before `screenshot` and `EXPR_MENU_STATE`. The Tab walk, tap close and the whole JavaScript-off tab get no settle (interactive proofs of live behaviour).
- D4: `captureNavGroupsOpen`: no page-load settle. `EXPR_NAV_GROUP_STATE(i)` becomes an async IIFE: close other groups, open group i, inline the settle pass, then measure the panel — settle between each open and each measure per design. `screenshot` after the loop unchanged.
- D5: `captureScrolled`: settle after the instant `scrollBy` eval, before `screenshot` and `EXPR_SCROLLED_STATE`. `captureAnchor`: settle after the fragment `navigateTab`, before `screenshot` and `EXPR_ANCHOR_STATE`. `measureHeaderFit`/`measurePhoneHeader`: settle after `setViewport` (the page-load trigger), before `screenshot`/`EXPR_HEADER_FIT`/`EXPR_PHONE_HEADER`. Instant-scroll overrides stay.
- D6 (open for the plan, settle after flip-back): yes — `evidence.beforeScriptOff` consumers (`finished-site-review/site-capture.ts routeCardEvidence`, `scrollIntoView` + `elementFromPoint` reads) read layout, so the flip back to `none`, which can restart a swapped animation, gets one settle before that hook.
- D7 (open for the plan, stored baselines): none found. `satellite-site-capture.ts` recaptures whenever `measurement_hash` changes (`measurementIdentity()` hashes page-measure.mjs); `dev-build-emdash` `capturePage` is its own HTTP fetch, unaffected; `review-variants.mjs` captures live; committed rendered-review fixtures are not rebuilt here (label-lines owns that). No baseline re-recording in this leaf.
- D8 (open for the plan, criterion 5 feasibility): provable in-test. An inline `node:http` server holds `/font.woff2` unreleased; the fixture page runs `new FontFace('SettleFont', 'url(/font.woff2)').load()` then `document.fonts.add()` on `window.load`. The test measures text width via the `afterScreenshot` evidence hook and releases the font when the hook has run or a 15 s deadline passes. Without the `fonts.ready` wait the hold server deadlocks `EXPR_FONTS` past the op timeout — so the criterion needs `fonts.ready` before any screenshot, exactly the settle's first clause. Reference widths come from an instant server and a page that never loads the font (fallback width), resolved from `@fontsource/inter` woff2.

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — the only product file.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — fixture patterns (`FIXTURE_HTML`, `serveStatic`, shared launch), the only test file.
- `.claude/skills/_shared/libraries/static-http.mjs` — served-page helper; criterion 5 needs a hold server, done inline with `node:http`.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`measurementIdentity`, line ~101) and `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (`routeScrollEvidence`, `routeCardEvidence`) — consumers whose evidence hooks bound the settle order.
- `learnings/LESSONS.md` — read; no lesson matches this mechanism (no capture-timing lesson on file).

## Needed interfaces

- `EXPR_SETTLE` (new const), `settlePage` (new non-exported wrapper), `EXPR_NAV_GROUP_STATE(i)` rewritten promise-returning with the inline settle.
- `document.getAnimations()` / `document.fonts.ready` / `effect.getComputedTiming().endTime` — verified at charting (readiness.yaml probe: finished 3 running finite animations; paused, infinite, scroll-driven untouched).
- `sharp` (dep, present) for PNG pixel reads in tests.
- `node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2` via `createRequire(import.meta.url).resolve('@fontsource/inter/files/inter-latin-400-normal.woff2')` for criterion 5.

## Waves

Serial-solo: one unit, every wave holds one unit, so A implements it alone.

- U1 (wave 1): `page-measure.mjs` — `EXPR_SETTLE` + `settlePage`, call sites per D2–D5, `EXPR_NAV_GROUP_STATE` rewrite. Tests were written and committed in this pass before product code. Depends on: none. Shared resources: none.

## File/criterion checklist

- `page-measure.mjs`: `EXPR_SETTLE`, `settlePage`; settle in `measureOnce` ×3 placements (post-load pre-shot, post-reduced-motion pre-HIDDEN, post-flip-back pre-beforeScriptOff), `captureMenuOpen`, `EXPR_NAV_GROUP_STATE`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`; `EXPR_MOTION` moved ahead of the screenshot.
- `page-measure.test.ts`: five new criterion tests (committed this pass).
- Docs: no agent or human doc is affected — the change is internal to the library; SKILL.md surfaces of consuming skills describe outcomes, not capture internals.

## Criterion → observation

1. `captureMenuOpen` PNG pixel inside the fading `details.site-menu` panel is the settled colour; `menu_open` fields equal a no-animation control page; a static `opacity: 0.5` panel keeps its blend. Proof: new test `capture-settle criterion 1` — `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion 1'`. Boundary: `captureMenuOpen` on a served fixture in managed Chromium. Failure caught: the #607 mid-fade PNG. Size: minutes. Rerun: any edit to settle or `captureMenuOpen`. Red at plan: `check c1-red: 1 .../check-c1-red-1794507953631-2160078.log` — fade.png pixel mid-fade, settled-colour assertion false.
2. One `capturePage` PNG: delayed transition + `::before` animation at end colour; paused animation at paused colour; scroll-driven at scroll-0 colour; infinite at start colour; `playbackRate: 0` at held colour, capture completes. Proof: `capture-settle criterion 2` — same command with `-t 'criterion 2'`; pixels via `sharp`. Failure caught: finishing animations the filter excludes (loop/paused/scroll-driven/zero-rate frames). Rerun: any change to the settle filter. Red at plan: `check c2-red: 1 .../check-c2-red-1794508225288-2248881.log` — delayed transition still red; live debug confirmed the leave-alone four already hold (paused 50%-keyframe, scroll-driven, infinite, rate-0) and that `playbackRate` must be set on the returned animation (the `animate()` options bag ignores it).
3. Load fade-in at end state in `capturePage`, `measureHeaderFit`, `measurePhoneHeader`, `captureScrolled`, `captureAnchor`; `captureNavGroupsOpen` measures the animating panel at end geometry. Proof: `capture-settle criterion 3` — `-t 'criterion 3'`; PNG pixels plus measured fields (`overflow_px`, `brand_clipped`, `target_visible`). Failure caught: any op that shoots before settle. Rerun: settle call-site changes. Red at plan: `check c3-red: 1 .../check-c3-red-1794508426621-2269929.log` — capturePage PNG mid-fade; live debug showed header `overflow_px: 396` mid-slide and the panel/anchor transforms mid-flight.
4. `measureOnce` lists animations in `motion_observed` and `reduced_motion_visibility.newly_hidden` names an element hidden only by a reduced-motion animation. Proof: `capture-settle criterion 4` — `-t 'criterion 4'`; measured JSON. Failure caught: settle before `EXPR_MOTION` would still list animations (finished effects remain listed), so this criterion's discriminating half is `newly_hidden`, recorded below as a limitation. Rerun: `measureOnce` order changes. Red at plan: `check c4-red: 1 .../check-c4-red-1794508430385-2270361.log` — `motion_observed` already green; `newly_hidden: []` vs `["div#rm"]`.
5. A page whose script adds a `FontFace` after load, served by a hold server that releases the font response only after the capture started, is captured and measured after the font is in use: the PNG text strip's right edge equals the same strip on an instant server (both rasterize the loaded font). Proof: `capture-settle criterion 5` — `-t 'criterion 5'`; in-test `node:http` hold server; the test watches the request log, waits 1500 ms for the capture to block on the held font (or pass it), then releases. Failure caught: settle omitting `fonts.ready` (the PNG keeps the fallback strip while `EXPR_FONTS` later deadlocks into the release). Rerun: `EXPR_SETTLE` or `EXPR_FONTS` changes. Red at plan: `check c5-red: 1 .../check-c5-red-1794508456652-2274387.log` — strip edge delta 23 px (fallback monospace vs Inter), bound is 4 px.

Full-file state at plan: `check full-red: 1 .../check-full-red-1794508644239-2300049.log` — 45 pass, 5 fail (exactly the five criterion tests) across `page-measure.test.ts` + `satellite-site-capture.test.ts`.

## Condition checks (each decision vs its criterion's stated conditions)

- C1 "captured fully opaque; panel fields equal the static page": D3 places the settle between click and shot. Case: fade-panel PNG pixel equals settled colour (not a mid-fade blend) — shown red at plan: the test fails at base (screenshot precedes any finish). Static `opacity: 0.5` case: settle cannot break it — `getAnimations()` returns nothing for a static style, so the helper is a no-op; the case still runs to prove it.
- C2 "paused, looping, scroll-driven and zero-rate are left as they are": D1's filter admits only running+document-timeline+finite+non-zero. Cases: five elements in one PNG — the two that must finish (300 ms-delayed transition, `::before` 2 s spin) prove the finishing half (red at base: PNG shows their start colours); the paused (50 %-keyframe colour), scroll-driven (non-document timeline), infinite (non-finite endTime) and rate-0 cases prove the leave-alone half (green at base; the criterion's deliberate break — dropping playState/timeline/rate — turns them red).
- C3 "every capture op after each finite running document-timeline animation has finished": D2–D5. Cases per op named in the criterion. Traced: `measurePhoneHeader`'s `overflow_x_px` reads `scrollWidth`, which ignores transforms, so an animated link is proven through `brand_clipped` instead; `captureScrolled`/`captureAnchor`/`capturePage` prove through PNG pixels and `target_visible` (translateY pushes the target out of the viewport mid-flight).
- C4 "`motion_observed` read before the first settle": D2. Case: `newly_hidden` names the element a reduced-motion keyframe hides — red at base because `EXPR_HIDDEN` runs mid-animation. The ordering half (natural motion still listed) is green at base by construction: finished effects stay in `getAnimations()`, so no test can discriminate the read order through this output; recorded as an open limitation.
- C5 "captured after the font is in use": D8's hold server makes the font provably pending while the capture runs. Case: `afterScreenshot` width equals instant-width and differs from no-font width — red at base because `fonts.ready` is awaited only at `EXPR_FONTS`, past the screenshot; the release deadline keeps the base run finite (a settle-less capture would otherwise hang on the 30 s op timeout).

## Grant and env check

`readiness.yaml` carries no grants and `env_names` is empty; `akrogon status capture-settle` shows no `Missing:` lines. No credential or operator action blocks planning. The criterion tests need Playwright-managed Chromium (installed dependency) and a loopback HTTP server — offline.

## Implementation notes

- 2026-11-12 (check.fix, review-B F1): criterion 2's deliberate break was planned but never executed. Executable check A runs: temporarily drop the `playState`, `timeline` and `playbackRate` conditions from `JS_SETTLE_BODY` (finite-endTime retained), run `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion 2'` through `akrogon run-check`, record the red output, restore the implementation, record the green output. The break edit is never committed.

## Known limitations (preserved, not reopened)

- `motion_observed` cannot discriminate being read before vs after settle through its output; the read order is locked by design review, not by a test (C4).
- Script-chained motion stays out of reach (design exclusion) — reopen only if packages get scripts.
- Criterion 1's mid-fade red depends on click→screenshot latency staying under 220 ms on this host (~50–150 ms observed for session ops); the settled-pixel assertion itself is deterministic either way.
