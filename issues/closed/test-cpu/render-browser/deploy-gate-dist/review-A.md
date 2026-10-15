# Review A: deploy-gate-dist (initial)

Base `3008d9008`, reviewed head `9a80a7111`. Diff: one file, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (+449/-13), two commits with `Test-Change` trailers.

## Verified against plan, brief, design

- D1/D3/D4: `readDistSite` is a test-side helper; production `unchanged-output.ts` and `deploy-core.ts` untouched (design exclusion honored). Span machinery is a verbatim port (`dist*` prefixes) since the internals are unexported; the rewritten equality test is the drift guard.
- D5: `URL capture equals dist capture` now compares `captureSite` on a `serveDistDir` URL vs `readDistSite` on the same dist — matches criterion 2's wording (browser-vs-browser-free, not browser-vs-browser).
- D6: join-prep 404 assertion uses the reader and passes (run `join-prep-404`, 10.5s).
- Criterion 1: four breaks recorded in report, each run red on case 01 and reverted. Worktree clean at review time.
- Criterion 3: two timed runs under the 21:31 contract (load recorded, better run judged): 94s @ load 8.26, then 77s @ load 50.32 — under the 90s cap, all 361 tests green.
- Reader semantics verified against `captureSite`/`captureRoute`/`compareSites` source: `resolveDistFile` statuses, `url\nsha256` dedup, documents excluded from `loadedRefs`, needle set (URL, path+search, `path.posix.relative` from both bases), length-descending substitution inside substitutable spans only, `formKeysFromHtml`, `closedRouteSet` false under `routes.json` (keeps case 10's `notBuilt`), dotted-extension 404 behavior (`/release/v1.0`).
- `akrogon verify` green receipt on `9a80a7111`; `gate wiring` suite green in 3.8s (32 tests).
- Docs: no doc describes these test internals; no documented behavior changed.

## Fixes

None.

## Nits

- N1: `readDistSite` reads `siteDir/routes.json` even when `siteDir` itself is a bare dist dir; a fixture shipping a `routes.json` file *inside* dist would be misread as a route list instead of served as an asset. Deferred: no current fixture or caller hits this (`find */dist/routes.json` empty; only call sites pass fixture site dirs or `src-site`). Promoted by: a fixture or caller passing a dist dir that contains `routes.json`.
- N2: the static reader only loads same-origin literals from known positions (attrs, srcset, style url(), script loader calls, CSS url()). A fixture loading an external-origin URL or a computed/non-literal URL would diverge from the browser silently. Deferred: every current fixture is same-origin literals only; the URL-equality test guards reader fidelity on the fixture set it exercises. Promoted by: a fixture with an external or computed load.
- N3: `distSitemaps` reads every root `sitemap*.xml`, while production's `sitemapsFromBaseUrl` (routes.json/serve mode) only follows `sitemap.xml`/`sitemap-index.xml` plus nested locs — an unreferenced extra root sitemap would be compared by the reader but ignored by serve-mode capture. Deferred: no fixture has one (`find` shows only `sitemap.xml`, no nested locs). Promoted by: a fixture adding an unreferenced `sitemap-*.xml`.
- N4: criterion-3 proof ran via a background script instead of the `akrogon run-check` wrapper named in plan.md. Evidence is complete (two runs, loads, wall times recorded in report); deviation is command-shape only. Promoted by: nothing — noted for record.

## Verdict

`nits` — all done-criteria met with real evidence; no defect with a realistic source today.
