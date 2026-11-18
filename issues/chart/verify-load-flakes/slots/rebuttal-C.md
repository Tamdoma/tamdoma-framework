# Rebuttal — Slot C (`HEAD 3b790a7d9c`)

## F1 Test 1 (storefront image evidence)
- **Line 13 (`6b7beabb` nav-group citation):** Self-correction on C's citation — `6b7beabb` (`nav-group capture opens each group...`) failed with `CDP Emulation.setFocusEmulationEnabled timed out` at `.claude/skills/_shared/libraries/page-measure.mjs:1189`, not from `openPage -> setViewport` ordering (Tier 1: `issues/verify-runs.jsonl` run `6b7beabb-dffd-42dd-921c-1164cced13c0` & `.claude/skills/_shared/libraries/page-measure.mjs:1189`, `2026-11-18`).
- **Line 9 (Sub-mode 1B):** In `337cfb63` and `587b9166`, `gallery-320w.png` (`320x320`) was already loaded during `openPage` (`780x437`), placing `lazy-below.png` at `rectTop = 2319px` at `360x800`; Chromium's degraded-RTT `LazyLoadImageObserver` margin (`2500px`, threshold `3300px > 2319px`) or candidate-swap collapse still loads `lazy-below.png` unless `.below-fold` distance also increases (Tier 1: `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:17,29` & `/tmp/verify-load-flakes-c/probe-capture.mjs`, `2026-11-18`).

## F2 Test 2 (reject-branch)
none

## F3 Test 3 (verify-aliases)
none

## Systems
none

## Forks
- **K1:** Include raising `.below-fold` `margin-top` (`>= 3200px` at `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:17`) alongside `width`/`height` on `img.gallery` (`:29`), matching `P2` (`map-merged.md:56`) so `lazy-below.png` sits past `3300px` (Tier 1: `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:17,29`, `2026-11-18`).
- **K1b:** C joins D, E (`measureOnce` only at `.claude/skills/_shared/libraries/page-measure.mjs:1346-1348`). Because `6b7beabb` was a CDP timeout (`:1189`), the 5 sibling ops (`:1451,1485,1543,1566,1614,1631`) have zero proven viewport-order flakes and converting them widens `P1` capture churn without a live witness (Tier 1: `.claude/skills/_shared/libraries/page-measure.mjs:1189,1346-1348`, `2026-11-18`).
- **K1c:** C withdraws `settlePage` image waiting and joins B, D, E (`no`). `navigateTab` awaits `window.onload` at the pre-set viewport, which blocks on non-lazy `<img>` selection/decode; delayed-asset probes (`200ms`) returned `complete: true` and `naturalWidth` immediately without `settlePage` changes (Tier 1: `/tmp/verify-load-flakes-c/probe-capture.mjs` & `issues/chart/verify-load-flakes/forks/signposts.md`, `2026-11-18`).
- **K1d:** C joins B, E (`record only`, leave `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:373-382` untouched). Once `K1` prevents unloaded eager images, `toLocal('')` causes no flake and leaving it preserves unloaded lazy-image `current_src` shape (`products-drain-jetter-360.json:793`) (Tier 1: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:373-382`, `2026-11-18`).
- **K2b:** C holds stack-safe `createTempProjectRoot` (`.claude/hooks/tests/harness/temp-project-root.ts:28-48`) over B's owned-paths/child option, and joins D, E in **dropping** the prebuilt fixture template. At `HEAD 3b790a7d9c`, `fixture.ts:237` calls `publishSnapshot` (`deployed-snapshot.ts:20,111`) -> `networkControlRoot` (`network-paths.ts:4-6`) -> `rootSpecDir()` with no path parameter, so B's option either widens production signatures or spawns extra setup children under load, whereas stack-safe `cleanup()` is ~10 test-only lines protecting all 20+ suite callers; dropping the template avoids `P3` (`fixture.ts:419-422`) since unloaded runtime is `4.55s` and `K2` (`--timeout=30000`) covers load (Tier 1: `.claude/workspaces/seo/satellite-network/lib/network-paths.ts:4-10` & `.claude/hooks/tests/harness/temp-project-root.ts:28-48`, `2026-11-18`).
- **K3:** C confirms `separate` (joins A; already C's `5a` pick in `map-C.md`). `verify-aliases` was a commit bug (`e3e277f90b`), not a load flake; keep out of this leaf and track separately (Tier 1: `issues/chart/verify-load-flakes/INTAKE.md`, `2026-11-18`).

## Pitfalls
none

## Outside the intake
none
