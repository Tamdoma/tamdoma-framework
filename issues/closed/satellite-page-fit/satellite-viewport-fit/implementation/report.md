# Report: satellite-viewport-fit

Serial-solo implement (plan: every wave holds one unit), no workers.

## Base and head

- Base (`AKROGON_BASE`, also merge-base with origin/main): `152ea7a238e5d74030a37004d12947e836ae030e`
- Prior reviewed base/head (from check.fix): `152ea7a23` / `4bbd6c518`
- Handed-off base/head: `152ea7a23` / `ada0cca4ae072fdca29ed08de9f83f35d4248d2d`
- Committed head: `ada0cca4ae072fdca29ed08de9f83f35d4248d2d`
- Refresh: branch rebased onto `origin/main` (`905eb1491` -> `152ea7a23`) at implement start; check.fix refresh and pre-verify refresh were no-ops (branch already on `152ea7a23`).

## Commits

- `fe9b0d62a` test file only, before product code: `test/viewport-fit.test.ts`
- `f1c8c581a` product: `templates/styles.ts` (img cap, hero-plain wrap/gap/flex-basis, `.table-scroll`), `scripts/render-page.ts` (`table_open`/`table_close` emit `.table-scroll` wrapper)
- `b64822ed6` test correction with `Test-Change:` trailer: filler 9->20 paragraphs so the fixture table starts below the first viewport at both viewports (real output: top 652px then 860px vs 900px fold)
- `f556677b1` U2: `RENDERER_VERSION` + `modules.json` bumped to 1.8.7, generated `renderers/1.8.7/` and `renderer-expectations/1.8.7.json` by `freeze-renderer.ts`
- `82b85b9e1` check.fix (review-A F1): `favicon-e2e.test.ts` `to_version` 1.8.4 -> 1.8.7, `Test-Change:` trailer
- `ada0cca4a` check.fix (review-B F1): `viewport-fit.test.ts` adds `BASE_LOGO_HEIGHT_PX` baseline assertions, `Test-Change:` trailer

## check.fix repairs

- **Review-A F1 (stale `to_version` pin):** repin to `"1.8.7"` restores the no-change upgrade shape. Red before (recorded): `check render-satellite-suite: 1 implementation/check-render-satellite-suite-1792580115690-981636.log` (expected `FAVICON_MARKS_EXHAUSTED`, got `VARIANT_SPREAD_EXHAUSTED`). Green after: `check render-satellite-suite: 0 implementation/check-render-satellite-suite-1792580319930-1075395.log` (174/174).
- **Review-B F1 (logo test lacked base comparison):** measured the base stylesheet's loaded logo heights in headless Chromium with the test's own render pattern — 32px brand-left/brand-center, 20px nav-minimal, identical at 360x800 and 1440x900 — and asserted each variant's new-renderer height equals both viewports' measurements and that base. Deliberate break shown red: `check logo-deliberate-break: 1 implementation/check-logo-deliberate-break-1792580362100-1176236.log` (injected `.site-logo { height: 3rem }` -> 48px vs base 32px fails). Green after: `check criterion-viewport-fit: 0 implementation/check-criterion-viewport-fit-1792580369145-1180961.log` (12/12, 127 assertions).

## Criterion proof

- C1-C4 (`viewport-fit.test.ts`, 12 tests, ~2s): red on plan head (`check criterion-viewport-fit: 1 implementation/check-criterion-viewport-fit-1792579886262-919260.log`), green on `b64822ed6` after U1 (`check criterion-viewport-fit: 0 implementation/check-criterion-viewport-fit-1792579964646-930202.log`). Inputs (styles.ts, render-page.ts, test file) unchanged since; result carries to head.
- C5a freeze + version strings + byte-identity: `check criterion-5-scope: 0 implementation/check-criterion-5-scope-1792580000601-934662.log` on `f556677b1` — diff names only `renderers/1.8.7/**` and `renderer-expectations/1.8.7.json`, so all pre-existing renderer folders and expectation files are byte-identical to base; `git grep` shows `1.8.7` in `render-sites.ts` and `modules.json`.
- C5b reproduction + drift: `check criterion-5-renderer-expectations: 0 implementation/check-criterion-5-renderer-expectations-1792579996251-932469.log` (~2 min) — all 21 shipped versions reproduce recorded fixture hashes on Bun 1.4.3, `current source reproduces frozen 1.8.7`, both scenarios pass.
- Freeze command: `check freeze-renderer: 0 implementation/check-freeze-renderer-1792579975075-931617.log` — created the version dir and expectation file, no hand edits.

## Checks

- `akrogon verify` on `f556677b1`: green; `verify cheap: 0 implementation/check-cheap-1792580037672-935025.log` (~3 min). Rerun after check.fix on `ada0cca4a`: green; `verify cheap: 0 implementation/check-cheap-1792580407346-1187955.log` (~4 min). No `merge_checks` run (merge-stage only, no criterion names a whole run).

## Notes for review

- D3 `flex: 1 1 30rem` on `.hero-plain > .container > *`: the minimal addition (probe-verified) beyond locked Q3 text, needed for criterion 2's shared row at 1440. `wrap` + `min-width: 0` alone keeps the photo on its own line at every width because the h1's max-content claims the line. Plan "Note for review" carries the same.
- Known limitation (design standing note): already-built consumer sites need their own `renderer_upgrade`; recorded in close text, not leaf work.
- No env values required; `akrogon status` showed no `Missing:` lines.
