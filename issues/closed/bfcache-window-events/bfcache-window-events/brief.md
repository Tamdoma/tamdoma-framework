# Brief: bfcache-window-events

## What

The kit layouts, typed header, emdash layout, guides, `verify-mockup-prefix.js`, `migrate-to-baseline.js` and test fixtures bind `pageshow` and `pagehide` on `window`. Check 23 drops its positive listener regexes and instead fails a `pageshow` or `pagehide` listener bound on `document`. The migration rewrites the kit's own old lines. The MPA e2e runs the kit's lifecycle code, kept equal by drift checks, and proves bfcache restore.

## Why

Seed #657. Browsers fire `pageshow` and `pagehide` at `window` only, so the kit's motion teardown and re-init never run after Back, and Check 23 rejects the correct form.

## Done-criteria

1. `kit/pattern-layout-template.astro` and `kit/emdash/pattern-emdash-layout.astro` bind `pageshow` and `pagehide` on `window`, `kit/typed-header-template.astro` binds its existing `pageshow` on `window` and gains no other listener, and `DOMContentLoaded` stays on `document` (B,E).
2. Check 23 fails a layout that binds `pageshow` or `pagehide` on `document`, with a message to bind it on `window` that names `migrate-to-baseline.js` for kit-shaped lines, and passes a `window` listener with an inline or a named handler.
3. `migrate-to-baseline.js` on a router-free MPA layout holding the kit's old `document` lines rewrites them to `window`, a second run changes nothing, and other `document` listeners are untouched.
4. The MPA navigation suite fails with a drift error when the fixture's motion observer differs from `kit/pattern-motion-observer.js`, or when the fixture layout's lifecycle script differs from the kit template's (D).
5. In Chromium with the back-forward cache on, leaving an MPA fixture page runs motion teardown and going Back to it runs motion init again on the persisted `pageshow`, both observed in the browser, and the same browser run on a fixture switched to `document` fails on those observations (B).
6. `libraries/motion-mount-guide.md`, `astro-syntax-quickref.md`, `view-transitions-guide.md`, `prohibitions.md` and `verify-mockup-prefix.js` teach and check the `window` form.
