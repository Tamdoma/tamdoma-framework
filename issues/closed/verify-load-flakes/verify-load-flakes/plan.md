# Plan: verify-load-flakes

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-load-flakes/verify-load-flakes`
Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c` (worktree at base, clean, deps installed)

## Read-first paths

- `.claude/skills/_shared/libraries/page-measure.mjs` — the six navigate-then-resize functions at :1346, :1451, :1543, :1566, :1614, :1631; the correct order at `captureAnchor` :1593-1596; helpers `openBlankTab` :1259, `navigateTab` :1279, `openPage` :1284, `closePage` :1290, `setViewport` :1302.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — hosts the real-browser capture-op tests; new delayed-candidate test lands here. Imports `createServer` already present.
- `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` — the `capturePage(...,0)` reject test (:27).
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html` — gallery `<img>` at :29 (unsized), `.below-fold` `margin-top: 1600px` at :17.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — the unchanged assertions the fixture must keep passing.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `capturePage` caller (:742) with `afterScreenshot` hook; `EXPR_IMAGES` `toLocal` semantics.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `measurementIdentity()` hashes `page-measure.mjs`; manifest `measurement_hash` :603-630.
- `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` — 15 exit-code assertions at :25,42,54,70,86,106,136,159,177,203,218,237,254,284,308; `CliResult.stderr` in `test/fixture.ts` :56-59.
- `package.json` — `test:satellite-update-discard` :200, `test:audit-satellite-network` :34 (already lists `page-measure.test.ts`), `test:render-satellite` :214.
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix (2026-09-13); `expect(actual, message)` prints on failure only (2026-10-30); leaf artifacts go to the checkout issues/ tree, never the worktree (2026-09-13).
- Docs checked for capture-order claims: no doc describes the open-page-then-resize order; `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` is the only doc touching capture-manifest shape and is unaffected (no schema or field change).

## Decisions

- D1 — Helper shape. One private `openViewport(browser, target, width, height, url)` = `setViewport(browser, target, width, height)` then `navigateTab(browser, target, url)`, called as the first statement inside each function's existing `try` so `finally { closePage }` still covers a `set_viewport` failure. `measureOnce` passes `height` 800 (the current `setViewport` default at :1302). Applies to `measureOnce`, `captureMenuOpen` (main tab only), `captureNavGroupsOpen`, `captureScrolled`, `measureHeaderFit`, `measurePhoneHeader`. `captureMenuOpen`'s JavaScript-off tab (:1485) keeps `openPage` + resize + reload, the excluded shape. `captureAnchor` already has the order; `openPage` stays for `teardown-core.ts` (:734, no resize), `review-variants.mjs` (:46), and the lifecycle/runtime tests.
- D2 — Answers design's "Open for the plan" (test file): the delayed-candidate test lives in `page-measure.test.ts`, which already hosts the real-browser capture-op tests and is already listed in `test:audit-satellite-network` (package.json :34). No file list changes; a standalone file would add a package.json edit for zero benefit. Timeout 120000, matching the suite's browser tests.
- D3 — Test shape. `node:http` `createServer` over the committed `storefront-capture/dist` (`captureFinishedSite` uses `serveStatic`, which takes no per-route delay, so the test serves the dist itself — temporary in-test setup, not product machinery). `/product` → `product.html`; `/assets/*` → `assets/`; `gallery-640w.png` held 2000 ms; every response `Cache-Control: no-store` (design correction C). Request paths recorded in order. `pngPath` null (hook runs regardless). Assertions: gallery `current_src` ends `gallery-640w.png`, `complete` true, `naturalWidth` > 0; no `/assets/gallery-320w.png` request; lazy image `complete` false; no `/assets/lazy-below.png` request.
- D4 — Fixture. `product.html` gallery `<img>` gets `width="320" height="320"` (square PNGs, matches CSS `max-width:320px`); `.below-fold` `margin-top: 1600px` → `3300px` so the lazy image top exceeds 800 + Chrome's 2500 px lazy preload distance regardless of gallery load state (design numbers, web.dev lazy thresholds 1250/2500 px).
- D5 — Discard floor. `test:satellite-update-discard` becomes `bun test --isolate --timeout=30000 ./.claude/skills/admin-satellite-discard/test/` (design 2a, 2026-10-10 per-suite rule).
- D6 — Stderr on exit-code asserts. Every `expect(result.code)/expect(probe.code)/expect(rerun.code)` in `reject-branch.test.ts` gains `result.stderr` (resp. probe/rerun stderr) as the second argument, per the 2026-10-30 expect-message lesson. No other assertion text changes.
- D7 — Criterion-4 outcome. `git ls-files | grep -E "(capture-manifest\.json|capture/manifest\.json)$"` resolves only under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` and `.claude/hooks/tests/fixtures/finished-site-review/recordings/` — both model recordings the design bars from regeneration. `git grep -ln measurement_hash` hits only `satellite-site-capture.ts`, its test, `prepare-rendered-review.ts`, `run-fixtures.ts`, and those same fixture trees. The report states "none outside model recordings" with these commands recorded.
- D8 — Caller list confirmed at head: `capturePage` — `finished-site-review/site-capture.ts` (:742), `satellite-site-capture.ts` (:515), `review-variants.mjs` (:140); nav-chrome ops — `satellite-site-capture.ts` (:527-536), `dev-render-satellite/test/package-desktop-nav.test.ts`, `page-measure.test.ts`. `dev-build-emdash`'s `capturePage` in `lib/compare.ts` is an unrelated same-name function. `measurementIdentity()` is computed at capture time, not pinned against recorded manifests — confirmed `run-fixtures.ts` :6290 only checks a live manifest against the current identity, and `satellite-site-capture.test.ts` :89-120 computes the expected hash live.
- D9 — Evidence ordering in the leaf report: base discard quota run captured during planning (log below); the head run goes last, after the product commit, so "base and head" is literal.

No env/credential dependencies: `akrogon status` shows no `Missing:` lines, `env_names: []`, `grants: []` — no paid or live operations in this leaf.

## Waves

Three units in wave 1, disjoint owned paths, no shared resource beyond the worktree; one report unit in wave 2.

### Wave 1

- W1-U1 `page-measure.mjs` — D1 helper + six call sites. Depends on: nothing (the red-first test already committed).
- W1-U2 fixture `product.html` — D4 (`width`/`height`, `margin-top: 3300px`).
- W1-U3 `package.json` + `reject-branch.test.ts` — D5 + D6 (both edits in the discard lane; one unit keeps them together per the brief's item 3).

### Wave 2

- W2-U4 Leaf report `implementation/report.md` — D7 (criterion-4 commands and result), D9 (base+head quota logs, Bun revision, /proc/loadavg, /proc/pressure beside the merge-verify receipt), C6 stderr-break output. Depends on all of wave 1 (needs the head run).

Docs: no agent or human doc affected — checked `.claude/skills/*/SKILL.md`, `docs/`, `.claude/guides/`; no doc describes the capture open order, the fixture HTML internals, or the discard script line beyond package.json.

## Criteria → proof

### C1 — srcset candidate chosen and complete at the evidence hook

New test in `page-measure.test.ts` ("the 640w srcset candidate is fetched once and complete at the evidence hook; the lazy image is never requested"), D3.
- Proof command: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t "640w srcset candidate"`
- Boundary: blepsis `set_viewport`/`navigate` ops through `capturePage`, observed at the HTTP request log and `currentSrc`/`complete`/`naturalWidth`.
- Observed: state before = `current_src` 320w or "" (unsent 640w); after = 640w loaded. Product failure caught: the resize-driven candidate swap racing the evidence read.
- Red evidence: `check c1c2-red2: 1` — `implementation/check-c1c2-red2-1795023111051-1236499.log` (`akrogon log`); `capture-c1c2-red2-93abb213-…-out.log`: requests held `/assets/lazy-below.png`, gallery `current_src` `""`, fail 3302 ms.
- Size: seconds. Rerun trigger: any edit to `page-measure.mjs` open path, the fixture `product.html`, or the test; replay = the same `bun test` command, consumer = the leaf head and every later `test:audit-satellite-network` run.

### C2 — lazy image beyond preload distance

Same test and command, same red run (requests log showed `/assets/lazy-below.png` fetched on the current fixture). Fixture change D4 makes the green deterministic.
- Traced condition: a cached 320w hiding the red — D3 sends `no-store` on every response, and the red log confirmed `gallery-320w.png` was re-fetched after the script-off reload (no cache reuse).

### C3 — viewport-first in all six; no load-resize-read; `capturePage(...,0)` still rejects

- Diff review (locked observation): every one of the six functions calls `openViewport` inside `try`; the only remaining `set_viewport` after `navigate` in `page-measure.mjs` is the JS-off tab's resize-then-`reload` (permitted).
- `capturePage(...,0)` reject is already proven by `page-measure-lifecycle.test.ts` "isolated browser cleanup after failure" — no new test.
- Proof commands (all assertions unchanged):
  - `bun test --isolate ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` (minutes — real browser)
  - `bun run test:audit-satellite-network` (minutes — includes `page-measure.test.ts`, the new test green, and the satellite-site-capture suite)
  - `bun run test:render-satellite` (minutes — `package-desktop-nav.test.ts` exercises `measureHeaderFit`/`captureMenuOpen`/`captureNavGroupsOpen`)
  - `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts` (minutes — real captures; assertions unchanged)
- Traced condition: helper inside `try` so a `set_viewport` failure still closes the tab — the `failure` lifecycle test covers the reject; the tab close is the diff-review half, no standalone red at plan time (the violation state is a leaked tab, only separable by reading the order; criterion accepts diff review).

### C4 — byte-change inventory

D7. Report records the two commands and the "none" result. No test. Size: seconds.

### C5 — discard suite under 15% CPUQuota passes at head

- Command: `systemd-run --user --scope -p CPUQuota=15% bun run test:satellite-update-discard`
- Base (red) run during planning: `implementation/check-c5-base-discard-quota-1795023196084-1225945.log` (`akrogon log`) — 46 pass, 6 fail, 5 timed out after 5000 ms (`body-binding` 1, `intent-approve` 2, `reject-branch` 2) plus spawn `-1` cascades, 52 tests in 127.92 s under `CPUQuota=15%` at base e5f8edf389f2.
- Head run after the product commit, same command; both outputs pasted into `implementation/report.md`.
- Size: minutes (~150 s observed by slots D/E). Rerun trigger: `package.json` script change or a discard-suite timing change.

### C6 — failing exit-code assertion prints the child's stderr

- D6 messages. During implementation: temporarily change the unknown-site case (:218) to `expect(result.code, result.stderr).toBe(0)`, run `bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts -t "unknown"`, confirm the failure output prints `HALT: SATELLITE_SITE_NOT_FOUND`, paste into the report, revert.

## Condition trace (decisions vs criterion conditions)

| Condition in the criterion | Decision that can break it | Case / traced reason |
|---|---|---|
| Page must load the capture-width candidate (C1) | D1 | New test, red at base (recorded above) |
| A cached candidate must not hide the red | D3 | `no-store` on every response; red log shows 320w re-fetched post-reload — cache was live but bypassed |
| Lazy top must exceed the preload distance in every layout state | D4 | Sized gallery + 3300 px margin removes the load-order dependence; test asserts no request |
| `set_viewport` failure must still close the tab | D1 | `openViewport` is the first statement in `try`; `finally` close. Red state = leaked tab, provable by order read; criterion's proof is diff review + existing reject test |
| `--timeout` must apply to every test in the suite | D5 | Flag on the `bun test` command line in the script, ahead of the file arg — covers all files in `./.claude/skills/admin-satellite-discard/test/`. Violation state = the base run (red, recorded) |
| Exit-code assertions must carry stderr | D6 | The C6 break: asserting exit 0 without the message prints no halt code; with it, prints `HALT: SATELLITE_SITE_NOT_FOUND` |
| Byte-change inventory must be complete, not sampled | D7 | The search is `git ls-files`/`git grep` over the whole tree, not a hand-picked list |

## Landed test

`page-measure.test.ts` describe "capturePage loads the page at the capture viewport", one test, 120000 ms timeout. Committed ahead of product code on the leaf branch (Test-Change trailer: added case to an existing test file).
