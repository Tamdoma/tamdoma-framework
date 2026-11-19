# Design: verify-load-flakes

## Binding decisions, verbatim

From issues/chart/verify-load-flakes/forks/repair-shape.md, `## Taken`, 2026-11-18, operator: "1a | 2a"

- 1a: every capture function that navigates then resizes (`page-measure.mjs:1346,1451,1543,1566,1614,1631`) opens through one helper that sets the viewport on the blank tab before navigating, as `captureAnchor` does (`:1593-1596`). `:1485` (resize then reload) is unchanged. `capturePage(...,0)` still rejects with `set_viewport failed` and closes its tab (`page-measure-lifecycle.test.ts:27`). Blepsis op counts pinned by `storefront-evidence.test.ts:344-365` stay equal. The leaf lists every recorded capture output whose bytes change.
- Fixture: the storefront gallery `<img>` gets `width` and `height`, and the lazy image sits beyond Chrome's largest lazy preload distance at 360x800 (`product.html:17,29`). The lazy-state assertion stays.
- No image wait in `settlePage`. No change to `toLocal`.
- 2a: `test:satellite-update-discard` gets `--timeout=30000` (Taken 2a of merge-gate load-flakes). `reject-branch.test.ts` exit-code asserts carry the child's stderr as the message. `temp-project-root.ts` unchanged; the out-of-order cleanup cascade is filed as a seed.
- Proof (Taken 5a): the storefront red reproduced first on the old order by a delayed srcset image, then passing on the new order; the reject timeout reproduced under a cgroup CPU quota on the probe alone, then passing with the floor; one full parallel `framework:verify` recording Bun revision, /proc/loadavg and /proc/pressure. No synthetic load on the shared host outside a cgroup quota.

Reason: viewport first removes the second image fetch instead of waiting for it, in every capture function that has the order. The 30 s floor follows the 2026-10-10 per-suite rule. Foreclosed: 1b (`measureOnce` only, leaves five copies of the order), 2b (out-of-order-safe `createTempProjectRoot`, a 120-file helper change for a failure that only follows a timeout), an image wait in settle, a prebuilt discard fixture template, loosening any assertion, retries, capacity limits and a global timeout raise (`issues/chart/merge-gate/forks/load-flakes.md`, Foreclosed). Standing dissent: 1 B, C; 2 C, E, and B for owned roots.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: these are bug fixes, so each shows red first. The storefront red is reproduced deterministically by a delayed srcset candidate at the browser boundary (the charting probe drove `page-measure.mjs` against `Bun.serve` over the fixture dist), not by CPU load, which reproduced it 0 of 12 times. The timeout red is reproduced with a cgroup CPU quota on the test alone. The test's own small `Bun.serve` with one delayed route is temporary setup inside a test, not machinery. No new assertion replaces or relaxes an existing one. The full parallel `framework:verify` in 5a is the merge verify the leaf gets anyway; the leaf report records Bun revision, /proc/loadavg and /proc/pressure beside its receipt. It is not a done-criterion.

Leaf-review corrections (A, 2026-11-18, slots B, C, D, E):
- Red-first proof sits at the `page-measure.mjs` boundary: `capturePage` with an `afterScreenshot` hook over the test's own server. `captureFinishedSite` serves its dist itself (`site-capture.ts`, `serveStatic` in `captureFinishedSite`), so the default/no-card storefront captures cannot take a delayed route; their byte-equality and image records stay proven by the unchanged storefront suite. No product seam is added for the test. (B,C,D,E)
- Responses in the delayed test are `no-store`, or each case uses a fresh browser, so a cached candidate cannot hide the red. (C)
- Helper shape: each function keeps `const target = await openBlankTab(browser); try { ... } finally { closePage }`; the helper only calls `setViewport` then `navigateTab` on that target, so a `set_viewport` failure still closes the tab. (D,E)
- Byte counts are not asserted by the new test; `site-capture.ts` records transfer size, not file size. (B,D)
- Fixture numbers: gallery `width="320" height="320"` (candidates are square PNGs); lazy image top beyond 3300 px at 360x800 per Chrome's 1250 px (4G) and 2500 px (slower) lazy thresholds (https://web.dev/articles/browser-level-image-lazy-loading, read 2026-11-18). `.build-origin.json` holds no content hash. (C,D,E)
- Committed capture trees sit inside model recordings; no test compares a fresh capture to them. They are never re-recorded by this leaf; no grant exists. (B,C,D,E)
- Stderr break: the existing unknown-site case expecting exit 0, uncommitted. A wrong spec root yields `ENOENT`, not a halt code. (B,E)
- Whole discard suite under the 15% quota with the floor: 52 pass in 148 s (D) and 140.6 s, worst case 10.9 s (E), 2026-11-18, flag on the command line.

## Leaf architecture

Owned:
- `.claude/skills/_shared/libraries/page-measure.mjs`: the viewport-first open helper and its use in `measureOnce`, `captureMenuOpen`, `captureNavGroupsOpen`, `captureScrolled`, `measureHeaderFit`, `measurePhoneHeader`. `openBlankTab`, `setViewport` and `navigateTab` exist and are reused; `captureAnchor` is the existing example of the order.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html`: gallery `width`/`height`, lazy image distance.
- The delayed-candidate browser test, with a per-test timeout like its neighbours (`page-measure-lifecycle.test.ts` uses 120000 ms). Open for the plan: whether it lives in `page-measure-lifecycle.test.ts` (already listed in `test:audit-satellite-network`, `package.json`) or its own file, which is then added to that script's file list once.
- `package.json`: `--timeout=30000` on `test:satellite-update-discard`; the new test file in `test:audit-satellite-network` if it is its own file.
- `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`: exit-code assertion messages only.

Consumers of the changed order:
- Every caller of the six functions gets a page loaded at its capture width instead of the window width. Known callers: `finished-site-review/site-capture.ts` (through `capturePage`, reached by `.claude/skills/test-verify/scripts/run-site-capture.ts`), `satellite-site-capture.ts`, `review-variants.mjs` (`capturePage` per viewport), and the render-satellite package tests (`package-desktop-nav.test.ts`). Open for the plan: confirm the full caller list at head. `measurementIdentity()` in `satellite-site-capture.ts` hashes `page-measure.mjs` source, so it changes; it is computed, not pinned in tests, and old recordings keep their recorded hash.
- `capturePage` with width 0 must still reject `set_viewport failed` and close its tab: the helper sets the viewport inside the try that closes the tab.

Exclusions:
- `openPage` stays for `teardown-core.ts` (live client-link check, no resize) and for `captureMenuOpen`'s JavaScript-off tab, which resizes then reloads before reading. `review-variants.mjs`'s landing first-screen loop resizes one loaded tab across widths on purpose and is not one of the six.
- `temp-project-root.ts` unchanged (seed). `toLocal` unchanged. No image wait in `settlePage`. No other suite's `--timeout`. `verify-aliases` placement in cheap is a separate seed.
- blepsis is not changed.
