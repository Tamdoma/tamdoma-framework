# Plan: deploy-gate-dist

Debate off (`debate: "no"`); synthesized directly from brief, design, and live surfaces.

## Decisions

- D1 The gate-wiring cases build `SiteCapture` with a new test helper `readDistSite(siteDir)` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. It reproduces what `captureSite` collects without a browser. No exported function in `unchanged-output.ts` reads a dist into a `SiteCapture` without a browser, so the design's helper alternative applies.
- D2 `unchanged-output.ts` and `deploy-core.ts` stay untouched. `unchanged-output.ts` is imported by production `deploy-core.ts` (`:95`) and `dev-build-emdash`; production deploy code is excluded. The deduplication needed lives test-side. `runPrep`'s internal captures (`deploy-core.ts:1638-1640`) are production and stay.
- D3 `readDistSite` replicates `captureSite` dist semantics exactly, since `RouteCapture` feeds `compareSites` byte-for-byte: per route, `documentStatus` and raw HTML from `resolveDistFile`; request URL strings taken from load-bearing positions — `src`/`srcset`/`poster` on media tags, `link` `href`, `url()` in `style` attrs and `<style>`/external CSS (base = the CSS file URL), string literals in `scriptRefSpans` positions (loader calls, module specifiers, `.src` assignments) in inline and referenced `.js`/`.mjs` scripts (base = page URL) — resolved with `new URL(ref, LOCAL_ORIGIN + route)`; only same-origin (`http://192.0.2.1`) refs load; `responses` get one `{url: LOCAL_ORIGIN+path, sha256}` per resolved file via `resolveDistFile` (404 ⇒ sha of `"Not found"`), deduped on `url\nsha256`, documents excluded from `loadedRefs`; `htmlNormalized` applies the production substitution algorithm (needles: URL, path+search, `path.posix.relative` from `baseFile`/`baseDir`; length-descending; replace inside `substitutableSpans` positions only); `formKeysFromHtml(html)`; sitemaps read from dist (`sitemap*.xml` at root); `closedRouteSet` = whether routes were discovered (true) or given by `routes.json` (false). Fixture evidence: loader literals only occur in `fetch(...)`, `xhr.open(...)`, `import ...` strings, conditional branches, and `url(/old.svg)`/relative `srcset`/`../shared/old.css` cases — all covered by the above. `form action` and `a href` are not loaded; they need no resolution (substitution can never match them: `action` is external-origin, route `href`s resolve only to documents).
- D4 `captureFixtureSiteOnce` calls `readDistSite` for both branches: `routes.json` sites pass `routes: JSON.parse(routesFile)` (preserves `closedRouteSet: false`, keeps case 10's `notBuilt: [/emdash-hub]`); other sites pass only `distDir` (`closedRouteSet: true`). `serveDistDir`/`sharedCaptureBrowser` leave this helper. The `fixtureSiteKey`/`fixtureSiteCaptures` dedup stays (deploy-test-setup work, not re-counted) and still satisfies `gate wiring: fixture sites with identical inputs are captured once`.
- D5 `gate wiring: URL capture equals dist capture` is rewritten to prove browser ⇔ static equality: `captureSite({baseUrl: served.url, routes, browser: sharedCaptureBrowser})` on `serveDistDir(11-url-equality/live/dist)` vs `readDistSite` on the same dist, with the existing per-field assertions (route keys, `htmlNormalized`, `documentStatus`, response path+sha signatures, `formKeys`, `sitemaps`). This is the committed criterion-2 test.
- D6 The `join prep` test at `deploy-core.test.ts:6509` uses `readDistSite` for its trailing `documentStatus === 404` assertion; the assertion reads only `documentStatus`, which the static reader reproduces (`/release/v1.0` resolves 404 via `resolveDistFile` since `extname("/release/v1.0") === ".0"`). Other join-prep captures live inside `runPrep` production code and are out of scope.
- D7 Criterion 1 is proven by four deliberate cross-wire breaks in the wiring loop, each run once and reverted: asset — feed case 04's candidate capture into 03's case (byte-equal rename passes while shared-css must fail, ⇒ asset diffs); html — feed 03's live as its candidate (expected fail becomes pass, ⇒ html diff lost, assertion red); missing — feed 10's `routes` with `closedRouteSet: true` (⇒ `missing` diff replaces `notBuilt`); undeclared — feed case 05's candidate into 04 (⇒ undeclared-route diff). Runs use `bun test ... -t 'gate wiring'`; each red output is recorded in the report.
- D8 Criterion 3 is a measurement, not a new test: `time bun run test:cf-workers-deploy` run to completion, wall time recorded before/after in the report. No committed test asserts the budget.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `captureFixtureSiteOnce`/`captureFixtureSite` (`:7371-7390`), wiring loop (`:7431-7445`), equality test (`:7452-7479`), join-prep 404 assertion (`:6509`), imports (`:28`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `SiteCapture`/`RouteCapture` (`:42-86`), `resolveDistFile` (`:116`), `serveDistDir` (`:128`), `discoverDistRoutes` (`:152`), `sitemapsFromDist` (`:181`), span machinery `tagEnd`/`eachTag`/`tagAttrs`/`cssUrlSpans`/`scriptRefSpans`/`substitutableSpans` (`:253-501`), `formKeysFromHtml` (`:505`), `captureRoute` needle/`loadedRefs` logic (`:569-735`), `captureSite` (`:737`), `compareSites` (`:822`).
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/` — `expect.json` per case; `10-request-time-routes/live/routes.json`; `11-url-equality/live/dist` for the equality proof.
- `learnings/LESSONS.md` — 2026-09-30 loader-reference-positions (literal branches both widths), 2026-09-13 bun-test-path-needs-dot-slash (`./` prefix on `bun test` paths).

## Interfaces needed

- `readDistSite(siteDir): Promise<SiteCapture>` — test-only helper beside `captureFixtureSiteOnce` in `deploy-core.test.ts`. Reads `siteDir/dist` when present (a site dir), else treats `siteDir` as the dist dir (join-prep `src-site` call), and reads optional `routes.json` beside the resolved site dir. No new production exports; test copies the unexported span internals (`eachTag`, `tagEnd`, `tagAttrs`, `cssUrlSpans`, `scriptRefSpans`, `substitutableSpans` machinery) — ported verbatim, guarded by D5's equality proof.
- Existing imports already cover `resolveDistFile`, `serveDistDir`, `formKeysFromHtml`, `captureSite`, `createHash`; add `normalizeRoute` to the `:28` import if needed for `routes.json` parity.

## Checklist

### Wave 1 (serial-solo: the only unit owns the single affected file)

- U1 `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
  - Commit 1 (tests first): port `captureFixtureSiteOnce` to a stub `readDistSite` (`Promise.reject("readDistSite not implemented")`); rewrite the equality test per D5; convert `:6509` per D6. Red evidence: every `gate wiring` test plus the 404 join-prep test reject.
  - Commit 2: real `readDistSite` + ported span internals; all `gate wiring` tests and the equality test green; record the four D7 breaks and the D8 timing.

Docs checklist: no doc is affected — the leaf touches test internals of one file; SKILL.md and AREA docs describe behavior, not this helper.

## Done-criteria proof map

1. Each gate-wiring case still turns red when its gate is unwired or wired wrong — Proof: four D7 breaks, each `akrogon run-check --name '<kind>-break' -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring'` shown red then reverted. Catches: dead or miswired captures/declarations. Size: seconds–minutes. Rerun: after any edit to the wiring loop or `readDistSite`. No committed test; evidence lives in the report.
2. One real browser capture proves URL capture of a served dist equals browser-free dist reading — Proof: `akrogon run-check --name 'url-equality' -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'URL capture equals dist capture'`. Catches: reader/browser divergence (status, sha set, normalization, sitemaps, form keys). Size: seconds (one browser capture). Rerun: after edits to `readDistSite` or `unchanged-output.ts` normalization.
3. `test:cf-workers-deploy` ≤ 90 s wall — Proof: `akrogon run-check --name 'deploy-lane-walltime' -- bash -c 'time bun run test:cf-workers-deploy'` run to completion, test exit status and wall `time` recorded in the report, judged against 90 s after the run under design.md's cost-proof rule. Catches: leftover browser-driven wiring cases and other lane bloat. Size: ~1–3 min. Rerun: once per leaf completion.

Planned new test: D5's rewritten `gate wiring: URL capture equals dist capture` — committed red in commit 1 (stubbed reader rejects), command as in criterion 2. Intended red observed 2026-10-14: `gate-wiring-stub-red` run — 30 fail / 2 pass, all failing with `readDistSite not implemented`; the two passes are `buildAtCommit` and `identical inputs captured once`, which never enter the reader.

## Restart boundaries

None — no long-running state; all proof commands are single `bun test` invocations.
