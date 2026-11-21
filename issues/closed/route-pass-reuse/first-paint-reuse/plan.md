# Plan: first-paint-reuse

Serial-solo run: the leaf owns one cohesive change — a helper port plus its
only consumer — so A implements it directly, no workers.

## Read-first paths

- `.claude/skills/_shared/libraries/route-verdicts/` (new; source: Buffalo Exterminators `f772a0b07`, `git show f772a0b07 -- .claude/skills/_shared/libraries/route-verdicts/`)
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` (gate script)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (`projectPath`, `assertDistRoot`)
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` (fixture suite, dist-per-case, no-playwright mirror)
- `.claude/skills/dev-build-astro/test/hero-first-paint/site/build-origin.cjs` (writes `dist/.build-origin.json` and `<root>/.build-published.json`)
- `.claude/skills/_shared/libraries/static-http.mjs` (imports `integrations/lens/mockup-types.ts` line 21)
- `.claude/skills/dev-build-astro/verification-gates.json` (first-paint entry)
- `package.json` (`test:sb-hero-first-paint` line 174, `framework:verify:cheap` line 183)

## Decisions

- **D1** Port `route-verdicts/` verbatim from Buffalo `f772a0b07` (`index.cjs`, `index.d.cts`, `route-verdicts.test.ts`), plus the typed key accessor: `index.cjs` returns `key(htmlRel)` = `keyFor(htmlRel)` — the same memoized read `reused()` and `pass()` use (C2 correction needs it; brief addition 1, criterion 5). `index.d.cts` gains `key(htmlRel: string): string`.
- **D2** Port the reuse hunk into `verify-first-paint.js`, adapted to main's sequential loop: `openRouteVerdicts` import; `htmlFiles`/`relFor` map; `playwrightVersion` resolved via `require('@playwright/test/package.json').version` inside the existing `FIRST_PAINT_PLAYWRIGHT_MISSING` try/catch (verified: `@playwright/test@1.63.0` exports `./package.json`); `verdicts` opened with `dependsOn: [__filename, require.resolve('./lib/dist-dir.js'), fileURLToPath(BROWSER_OWNER), fileURLToPath(STATIC_HTTP), <repo>/integrations/lens/mockup-types.ts]` (C4) and `settings: { viewports: VIEWPORTS, playwright: playwrightVersion }`; `toRun` filter; `summary()` prints `ran <n>, reused <n>` in the ok line; early `save()` + `ok` + `return 0` when `toRun` is empty; `failedRoutes` set added at both findings emitters (`reportMissing`, the `FIRST_PAINT_HIDDEN` loop); loop iterates `toRun`; after the sentinel check, `pass()` each non-failed `toRun` route then `save()` before the findings return. Font-holding hunks in Buffalo's diff are `motion-arms-after-fonts` scope — not ported.
- **D3** `test/hero-first-paint/run.js`: one-line Buffalo mirror hunk adds `route-verdicts/index.cjs` to the no-playwright mirror pairs; `runGate` gains an optional `projectPath` arg; the `browser` (chromium-missing) case gets a fresh project dir so a stored pass cannot suppress its launch (see below); a reuse block adds cases R1–R5 (per-criterion table); a static case asserts the gate source lists `mockup-types.ts` in `dependsOn`.
- **D4** `verification-gates.json`: append the Buffalo reuse-rule sentence verbatim to the first-paint entry's `description` only; no other Buffalo entries ported.
- **D5** `package.json`: add `test:route-verdicts` = `bun test --isolate ./.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts`, wired into `framework:verify:cheap`.
- **D6** Store isolation in run.js: Buffalo save semantics truncate the store to routes reused-or-passed in the current run, so across `makeDist` cases only immediately-preceding same-assets entries can bind. Traced suite: every failing case saves `{}`, so only `browser` (needs a launch after `pass` stored `/`) is affected — it gets a fresh `projectPath` with copied `.build-published.json`. Reuse cases R1–R5 run against a dedicated `reuse` project dir (copied `.build-published.json`), hermetic from existing cases.
- **D7** Save ordering: `pass()`/`save()` sit after the sentinel check and before the findings return, exactly as Buffalo — so sentinel and launch failures leave the store untouched while a findings-failure run still records the routes that passed.

## Interfaces

- `openRouteVerdicts({ checker, projectPath, distRoot, dependsOn, settings })` → `{ reused, pass, save, counts, key }`; `reused(rel)` returns stored `data` or `undefined`; routes addressed as dist-relative `.html` paths. Consumed here by `verify-first-paint.js`; later by `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse` (which consumes `key()` for `capture_id`).
- Store: `<project>/node_modules/.cache/route-verdicts/v1/first-paint.json`, shape `{ version, checker, routes: { <rel>: { key, data } } }`; read only by the helper. Gate input hashing skips `node_modules` (lock item 1).

## Checklist (waves)

### Wave 1 — test commit (before product code)

- `package.json` — `test:route-verdicts` script + `framework:verify:cheap` membership (D5)
- `.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts` — Buffalo tests verbatim + added `key()` case + added store-absence assertion (D1)
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — mirror pair line, `projectPath` arg, `browser` isolation, reuse block R1–R5, `dependsOn` static case (D3)

### Wave 2 — product code

- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` — port + `key()` (D1)
- `.claude/skills/_shared/libraries/route-verdicts/index.d.cts` — port + `key` type (D1)
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — reuse hunk (D2, D7)
- `.claude/skills/dev-build-astro/verification-gates.json` — description sentence (D4)

## Criterion proofs

1. **Rebuild, no change → `ran 0, reused <n>`** — run.js R1: on fresh project `reuse`, dist of `{/, /pass}` runs (`ran 2, reused 0`), `dist/.build-origin.json` `built_at` bumped with same `build_id`, second run exits 0 with `ran 0, reused 2` parsed from the ok line. Command: `bun run test:sb-hero-first-paint`. Size: minutes. Rerun trigger: helper, gate script or run.js changes.
2. **One page's HTML → only that page** — run.js R2: edit `/pass` bytes in the same dist, run → `ran 1, reused 1`. Same command.
3. **Non-HTML dist/checker/helper/mockup-types/settings change → every route** — run.js R3: append bytes to a shared CSS file → `ran 2, reused 0` (boundary); static case: gate source contains `mockup-types.ts` inside `dependsOn` (C4 wiring); helper tests prove the mechanism per input kind: `a shared asset, checker file or setting change reruns every route` (settings = viewports, proven by helper tests per brief note D) and `a file change inside a dependsOn directory … reruns every route`. Command: `bun run test:sb-hero-first-paint` + `bun run test:route-verdicts`.
4. **Failed/unmeasured/deleted route leaves the store and is measured** — run.js R4: dist `{/, /hidden-reveal}` exits nonzero, saved store JSON `routes` lacks `hidden-reveal/index.html`; overwrite with `/pass` bytes → `ran 1, reused 1` (R4b). R5: `{/, /pass}` run; delete `pass/index.html`, run → `reused 1`; restore bytes, run → `ran 1, reused 1`. Helper side: `a failing route is never stored and reruns until it passes`, `a deleted route leaves the store`, plus added case asserting the saved `routes` object's keys exclude the failed route after save. Same commands.
5. **`key()` returns the key the store records** — added helper test: `v.key('index.html') === routes['index.html'].key` after `pass` + `save` + reopen. Command: `bun run test:route-verdicts`.
6. **Exit codes, failure codes, finding lines unchanged** — existing `test:sb-hero-first-paint` unchanged assertions green, `browser` case behavior preserved via D6. Command: `bun run test:sb-hero-first-paint`. Baseline: exit 0, 74 s (readiness proof).

## Condition checks (decisions vs done-criteria)

- **D7 save only after sentinel check** — condition: a sentinel/launch failure must not record passes. Enforced by ordering; covered by R4b (post-fail run re-measures) and existing sentinel cases staying green. A violation (save before sentinel check) leaves stale passes that R4's rerun-1 case would still catch via the store-absence assertion.
- **D2 `failedRoutes` covers both emitters** — condition: a route with any finding is never stored. R4 failing route is absent from saved `routes`; a hidden-finding-only route behaves identically (same `failedRoutes.add` site). Buffalo's `CANDIDATE_MISSING` site adds the same mark.
- **D1 memoized `keyFor` read at first access** — condition (lock): pre-measurement key binds the measured bytes. Helper test `a page rebuilt after it was looked at is stored under the bytes that were measured`; `key()` case proves accessor shares the memoized map.
- **D6 per-case isolation** — condition: `browser` case must still observe `FIRST_PAINT_CHROMIUM_MISSING`. Fresh `projectPath` guarantees cold store; the case is run green at verification.
- **R1's `built_at` bump** — condition: a "rebuild with no change" keeps `.build-origin.json` churn invisible to the key. R1b asserts `ran 0` after rewriting only `built_at`; helper test `.build-origin.json changes alone reuse every route` proves the exclusion.
- **Early-exit `toRun.length===0` saves before returning** — condition: `save()` at the end keeps stored entries for routes whose only evidence is a reused key. R5 delete→restore proves a route absent from a run is dropped only via `save()`'s `next`, not via early exit: with `toRun` empty the store still updates (verified implicitly by R5's restore being measured — the post-delete save recorded it absent).

## Red-at-planning evidence

- `check route-verdicts-red: 1` — `bun run test:route-verdicts` with helper absent: `Cannot find module './index.cjs'`, 0 pass / 1 fail (log `implementation/check-route-verdicts-red-1795210326706-2100811.log`).
- `check hero-first-paint-red: 1` — `bun run test:sb-hero-first-paint` with helper absent: all pre-reuse cases pass, suite aborts ENOENT at the new mirror copy line (log `implementation/check-hero-first-paint-red-1795210409411-2106150.log`).
- `check hero-first-paint-red2: 1` — same suite with the ported helper present but no gate reuse: all 23 existing cases pass; all 9 new cases fail for the intended reason — the ok line lacks `ran/reused` (cold, rebuild, one-page, shared-asset, returned-failed, deleted, returned cases), the store file is absent for the failed-route case, and `dependsOn`/`mockup-types.ts` is absent from the gate source (log `implementation/check-hero-first-paint-red2-1795210566488-2122845.log`).
- `check route-verdicts-red2: 0` — helper tests pass against the ported `index.cjs` with `key()`; kept as the criterion 5 proof run (log `implementation/check-route-verdicts-red2-1795210428049-2122527.log`).

## Open questions

Design names no `Open for the plan:` items. Brief/design conflict: none found; D2's `mockup-types.ts` in `dependsOn` follows the C4 correction (design) over Buffalo's verbatim hunk.

## Affected docs

- No agent or human doc is affected. `post-build-gate.md`'s first-paint summary describes check semantics (sentinels, finding lines), which are unchanged (criterion 6); the reuse rule ships only in `verification-gates.json` per lock item 6/D4.

## Grants / blockers

No paid or live operations. `grants: []` in readiness; `env_names: []`; no credentials named by the design. Buffalo repo is read-only evidence (signpost 6a).

## Implementation notes

- 2026-11-20 · Hash the browser-owner `reaper.mjs` executable in first-paint's `dependsOn` and reproduce invalidation in the existing browser suite. Brief criterion 3 and design #793 item 1 require the cache key to cover checker dependencies. Slot A traced the executable to `launchTestBrowser`.
