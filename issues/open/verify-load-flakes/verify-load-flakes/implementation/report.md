# Implementation report: verify-load-flakes

Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c` (unchanged; rebase of `a1413273c` onto `origin/main` was already current).
Head: `07aeba3b7c` (trailer-only Test-Change citation commit for `product.html`, required by the move guard), branch `verify-load-flakes`.
Verify: `verify leaf f4c604e551984ff77e77456919d6a6036dbd1671: green` — pass `a4b89406-70b8-47ee-bee2-d495a14a84b0`.
Design 5a record beside the verify receipt: Bun `1.4.4+38afee6c8`; `/proc/loadavg` `4.90 12.09 15.19`; `/proc/pressure` cpu some avg10=0.81, io some avg10=1.20, memory some avg10=0.00 (post-verify read).

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `a1413273c2` (plan) | `.claude/skills/_shared/libraries/page-measure.test.ts` | Red-first delayed-candidate test for criteria 1–2. |
| `ed5bdf1328` (W1-U1, worker commit `7867d741…` cherry-picked) | `.claude/skills/_shared/libraries/page-measure.mjs` | Private `openViewport` (setViewport then navigateTab); the six navigate-then-resize functions open through `openBlankTab` + `openViewport` as the first `try` statement. `captureMenuOpen`'s JS-off tab, `captureAnchor`, `openPage` untouched (D1). |
| `a481d81ee1` (W1-U2, `67cdde3e…`) | `…/storefront-capture/dist/product.html` | Gallery `width="320" height="320"`; `.below-fold` margin 1600→3300px. |
| `807a359aef` (W1-U3, `caaa9113…`) | `package.json`, `reject-branch.test.ts` | `--timeout=30000` on `test:satellite-update-discard` (D5); all 16 exit-code asserts carry the child's stderr (D6 — U3 found a 16th assert at :341 and covered it). |
| `f4c604e551` (A repair) | `page-measure.test.ts`, `product.html` | Test-boundary repair below; margin 3300→3800px so the lazy top clears 800+2500 even with the ~500px of content above the margin. |

## Worker dispatch

Three workers on detached worktrees `verify-load-flakes-u1..u3` at `a1413273c2`, one wave (disjoint paths, no shared resource, no prerequisite). All returned clean single commits, green targeted tests, no mismatches. Cherry-picked serially onto the lane; worktrees removed.

## Criteria → evidence

1. **Srcset candidate at capture viewport.** `check c1c2-green4: 0` (`check-c1c2-green4-1795023603277-1447284.log`): gallery `current_src` `/assets/gallery-640w.png`, `complete` true, `naturalWidth` 360, no `gallery-320w.png` request during capture. Red-first: `check c1c2-red2: 1` on the old order (`current_src` `""`/`gallery-320w.png`, `lazy-below.png` requested). Green also inside `test:audit-satellite-network` (`check c3-audit-network: 0`, test pass at 5159 ms). Command: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t "640w srcset candidate"`. Seconds.
2. **Lazy image beyond preload distance.** Same test/run. `duringCapture` requests hold no `lazy-below.png`, lazy `complete:false`. Red on the old fixture (uncommitted revert to base `product.html`): `check c2-red-oldfixture: 1` (`check-c2-red-oldfixture-1795023614564-1457292.log`) — `lazy-below.png` requested and `complete:true`. Storefront suite green unchanged: `check c2-storefront: 0`, 9/9, 38.5 s.
3. **Viewport-first in all six, no load-resize-read.** Diff review: `ed5bdf1328` shows every one of the six through `openViewport` inside `try`; the only `set_viewport` after a navigation is `captureMenuOpen`'s JS-off tab followed by `reload` (permitted). `capturePage(...,0)` still rejects `set_viewport failed`: `check c3-lifecycle: 0` (4/4, 7.4 s). Suites: `check c3-render-satellite: 0` (333 pass, 58.5 s), `check c3-audit-network: 0` (305 pass incl. the new test, 5 m 0 s), `check c2-storefront: 0` (assertions unchanged).
4. **Byte-change inventory: none outside model recordings.** `git ls-files | grep -E "(capture-manifest\.json|capture/manifest\.json)$"` resolves only under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` and `.claude/hooks/tests/fixtures/finished-site-review/recordings/` (grep of the remainder: zero hits). `git grep -ln measurement_hash` outside those trees hits only source files (`satellite-site-capture.ts`, its test, `prepare-rendered-review.ts`, `run-fixtures.ts`) where the hash is computed live, never pinned. No tracked capture output regenerates; no paid re-record.
5. **Discard suite under CPUQuota=15%.** `systemd-run --user --scope -p CPUQuota=15% bun run test:satellite-update-discard`. Base `e5f8edf389f2`: `check-c5-base-discard-quota-1795023196084-1225945.log` — 46 pass / 6 fail, 5 timeouts at 5000 ms plus spawn -1 cascades, 127.92 s. Head `f4c604e551`: `check c5-head-discard-quota: 0` — 52/52 pass in 131.12 s, worst single test 5999 ms (well under the 30 s floor).
6. **Stderr in failing exit-code asserts.** Temporary uncommitted break (`expect(result.code, result.stderr).toBe(0)` at reject-branch.test.ts:218), `check c6-stderr-break: 1`: failure output printed the child's stderr — `error: HALT: SATELLITE_SITE_NOT_FOUND: network_id=discard-fixture-2026-q4 path=… site_id=site-9 siteIds=site-9`. Break reverted immediately; clean tree.

## Wrong-expectation correction (test boundary, recorded for review)

The criterion-2 proof as planned asserted "no `lazy-below.png` request" over the whole server log. That reading can never hold: `capturePage`'s own deliberate script-off reload (`measureOnce`) re-navigates after the evidence hook, and Chrome drops lazy loading when scripting is disabled — the JS-off reload fetches lazy images regardless of fixture or order. The observation the criterion locks is the delayed capture's JS-on navigation plus `afterScreenshot` read, so the test now fetches `/_capture-hook-mark` inside the hook and asserts on `duringCapture` (requests up to the mark). Function check kept: the JS-off reload is still exercised end-to-end by `measureOnce`; the red on the old fixture (`lazy-below` requested *during* capture) is still deterministic. This is a correction of the planned assertion's observation window, not a weakened criterion; the same fail-first chain is recorded above.

## Limitations

- The discard head quota run and the base run differ by machine state; the 30 s floor is the mechanism, the quota run is evidence not guarantee.
- `openViewport` covers the six functions; `teardown-core.ts` and `review-variants.mjs` keep `openPage` per design exclusions.

## Commands kept

- `check page-measure-lifecycle: 0` (worker u1), `check page-measure-nav-chrome: 0` (u1), `check storefront-image-evidence: 0` (u2), `check satellite-update-discard: 0` (u3).
- `check c1c2-red2: 1`, `check c1c2-green4: 0`, `check c2-red-oldfixture: 1`, `check c6-stderr-break: 1`, `check c3-lifecycle: 0`, `check c3-render-satellite: 0` (58.5 s), `check c2-storefront: 0` (38.5 s), `check c3-audit-network: 0` (5 m 0 s), `check c5-base-discard-quota: 1` (127.92 s), `check c5-head-discard-quota: 0` (2 m 11 s).
- `akrogon verify` on `f4c604e551`: green, pass `a4b89406-70b8-47ee-bee2-d495a14a84b0`, 24 s.
