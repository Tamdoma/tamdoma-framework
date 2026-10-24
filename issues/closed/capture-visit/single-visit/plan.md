# Plan: single-visit

Debate off (`debate: "no"`): direct synthesis from brief and design. No positions exist.

## Decisions

- D1: `EXPR_ACTION_INVENTORY` and `EXPR_SECTION_SURFACES` run inside `routeScrollEvidence` (the scroll-0 `afterScreenshot` hook), as its first two operations, before `EXPR_FIRST_SCREEN`, `EXPR_CONSENT_STATE` and the consent click. Both run through `evalOnPage` directly, never `tryEval`, so a throwing eval propagates and halts the capture exactly as `measureRouteExtras` does today (locked failure behavior). Returned fields land under the same keys `action_inventory` / `section_surfaces` in the evidence object `capturePage` merges into `measured`.
- D2: `measureRouteExtras` is deleted and the per route/width `extras` call plus its merge fields are removed from the route loop; `action_inventory`/`section_surfaces` reach `merged` through `measured` (spread of `evidenceFields`). JSON keys and values stay identical; only key order changes, which field-by-field equality ignores.
- D3: Evals move to first load unchanged. No waits, settle logic, or measurement changes; nothing in the evals depends on second-load state (document-coordinate bounds, resolved `el.href`, computed styles). `EXPR_SECTION_SURFACES` `top` is document-coordinate (`r.top + window.scrollY`), so it is scroll-position invariant even if a later op scrolled.
- D4: Criterion 1 counts the capture's own blepsis op stream (the proven surface of the chart 1a measurement): a PATH shim logs every `blepsis` argv during one real fixture capture, and the test asserts `open_tab` count equals routes x widths (7 x 2 = 14) and `navigate` visits each route URL exactly once.
- D5: Criterion 2 is proven at implement time by base-vs-head capture pairs on the committed storefront fixture (`kit/fixtures/storefront-capture`), default mode and `--no-card-measure`, with a byte PNG diff and a normalized JSON diff (drop `timings`, replace every `http://127.0.0.1:<port>` occurrence with `ORIGIN`). Same normalization for criterion 3 on a scratch copy of the Stopsol dist, replicating the chart's rewrite of build records inside the copy only.
- D6: The base capture runs the code at base SHA `7aeed8d54` in a detached worktree with `bun install --frozen-lockfile --backend=copyfile`; head captures run in this worktree. One shared scratch dist copy serves both base and head runs (design interpretation).
- D7: Stub path untouched: `stubMeasuredJson` already emits `action_inventory`/`section_surfaces`; stub capture has no tabs. Satellite capture (`satellite-site-capture.ts`) and `page-measure.mjs` stay untouched (foreclosed/out of scope).
- D8: Two in-file comments die with the second visit and are updated in the same edit: the `site-capture.ts` file header sentence "measured in a second tab" and the evals block comment "run on a second tab at the same width". No markdown doc is affected (docs name keys, not the visit).

## Read first

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — owned surface: `routeScrollEvidence` (line ~556), `measureRouteExtras` (~539), route loop merge (~700).
- `.claude/skills/_shared/libraries/page-measure.mjs` — `capturePage`/`measureOnce` hook order (lines ~700-770), `openPage`, `bcOk`, `EXPR_*` contract; unchanged, read for placement only.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — real capture CLI used by every proof; `--no-card-measure` flag.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — real-capture test patterns (shared lazy runs, `runCapture`, fixture paths); the new criterion-1 test extends this file.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/` — fixture dist + project (7 routes, build_id `storefront-capture-fixture-v1`).
- `issues/chart/capture-session/forks/production-gain.md` — locked decisions and the 1a measurement recipe (PATH shim, scratch Stopsol copy, rewritten build records).

## Interfaces

No signature changes. `captureFinishedSite` keeps its options; consumers (`run-site-capture.ts`, `satellite-review-records.ts`, hooks tests) unchanged. `bcOk` op names used by the counting test: `open_tab`, `navigate`.

## Units and waves

Every wave holds one unit: serial-solo run; A implements the plan itself per implement-issue's rule.

### Wave 1 — U1: fold extras into the first visit

- Owns: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `.claude/skills/test-verify/test/storefront-evidence.test.ts` (new appended test; committed red before product code).
- Shared test resource: none (each test spawns its own browser and temp dirs).
- Land before: none.
- Changes:
  1. `routeScrollEvidence`: first two statements become `const actionInventory = await evalOnPage(browser, target, EXPR_ACTION_INVENTORY)` and `const sectionSurfaces = await evalOnPage(browser, target, EXPR_SECTION_SURFACES)`; return object gains `action_inventory: actionInventory, section_surfaces: sectionSurfaces`.
  2. Delete `measureRouteExtras`.
  3. Route loop: drop the `extras` call; `merged` drops the two `extras.*` fields; keep `url_path`, `width`, `failed_requests` union, cards skip field.
  4. Update the two stale comments (file header, evals block header).
  5. New test `one page visit per route and width, extras folded into scroll-0 evidence` appended to `storefront-evidence.test.ts`: builds a shim dir containing an executable `blepsis` script (`#!/bin/sh` + `printf '%s\n' "$*" >> "$OPLOG"` + `exec "$REAL_BLEPSIS" "$@"`, chmod 0755 — fixture-shim exec-bit lesson), resolves the real binary with `spawnSync("which", ["blepsis"])`, runs `runCapture` with `env.PATH` prefixed by the shim dir, then asserts: exit 0; `open_tab` lines count `=== FIXTURE_ROUTES.length * 2`; `navigate` lines map to URL pathnames and each of the 7 fixture routes appears exactly once; `home`-style measured JSONs keep `action_inventory` and `section_surfaces` as arrays (assert on `product-360.json`). Timeout 300000, matching the file's real-capture budget.
- Doc checklist: no markdown doc is affected; the only doc edits are the two code comments inside `site-capture.ts` (D8).

## Done-criterion proofs

| # | Criterion | Observation | Command | Size | Rerun trigger |
|---|-----------|-------------|---------|------|---------------|
| 1 | One page per route and width, no second navigation | Op stream of a real fixture capture: `open_tab` count 14 = routes x widths; each route URL navigated once. Before: 28 open_tab, 28 navigates (each URL twice). Catches a retained or reintroduced second visit. | `bun test --timeout 300000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts` | seconds-to-minutes (one real capture ~60s under load) | `site-capture.ts` or `page-measure.mjs` changed |
| 2 | Fixture equality, both card modes | Two capture pairs (base SHA detached worktree vs head worktree): every PNG byte-identical (`cmp`), every measured JSON equal after dropping `timings` and replacing `http://127.0.0.1:<port>` with `ORIGIN`; manifest compared field-by-field. Catches first-load placement drift (consent timing, scroll state, perf entries). | `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <h> --out <base-default>` then same at head, plus `--no-card-measure` pair; compare with `cmp` per PNG and a `bun -e` normalization+diff over the JSONs (command text in implementation/report.md). Each capture is one direct invocation of the product. | minutes (4 captures x ~60-90 s) | any capture-path change; PNG or JSON diff nonzero |
| 3 | Stopsol scratch-copy equality | Same normalized diff over `out-base`/`out-head` captures of one scratch copy of `/home/ivan/Work/personal/Stopsol/website/dist` (copy only: `.build-origin.json` rewritten with `build_id` + the 34 HTML-derived routes, `.build-published.json` with the same build_id, per the chart's method). Catches equality failures only a real 34-route build exposes (remote assets, consent shape absent). | `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <h> --out <scratch-out>` at base and at head; `cmp` per PNG; `bun -e` normalized JSON diff; both outs and the diff output preserved under `/tmp` and recorded in implementation/report.md. | hours-bound (~15 min per capture on an idle host; ~2 x 7 min observed under load) | any capture-path change; diff nonzero |

Criterion 2 and 3 proof runs are sequential (one loopback port pool and CPU contention make parallel runs flaky, and each capture binds an ephemeral port pair already); the plan's proof commands run one at a time.

Equality-failure exit: if the diff shows fields differing for a cause first-load placement created, record the differing field names and end failed; do not normalize beyond `timings` and the loopback origin (locked).

## Criterion tests written this pass

- Criterion 1 → new test in `storefront-evidence.test.ts` (name: `one page visit per route and width, extras folded into scroll-0 evidence`). Red at base: `check single-visit-c1-red: 1` — `Expected: 14 / Received: 28` on the `open_tab` count after a 48 s real fixture capture (log: `implementation/check-single-visit-c1-red-1792432450074-3925089.log`).
- Criterion 2 → no committed test can prove a base-vs-head pair; proven by the report-bound commands above.
- Criterion 3 → same; proven by the report-bound commands above.

## Risks

- R1: Consent click before extras would change `action_inventory`/`section_surfaces` on consent routes — mitigated by D1 ordering (evals first, click after); fixture `/product-consent` exercises exactly this.
- R2: PNG/JND drift from remote fonts on the Stopsol run — chart accepted remote fetches; identical-build identical-fetch assumption holds; a real diff ends failed per the locked rule, it is not retried away.
- R3: `reload` for the script-off pass could be miscounted as a second navigation — the test counts `navigate` ops only, not `reload`.
- R4: PATH shim breakage if `blepsis` resolution stops using PATH — test fails loudly; the shim is test-internal and removable without touching product code.

## Verification

- `bun test --timeout 300000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts` (new test green at head; existing cases unchanged green).
- `bun test ./.claude/skills/test-verify/test/site-capture.test.ts` (stub path unchanged green).
- `akrogon run-check --name 'cheap' -- <configured cheap>` once product code lands, per checks.cheap.
