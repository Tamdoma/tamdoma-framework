# Review A: header-fit-at-save

Base `915c373d08` (planning base `19961bcb83`, refreshed during implement; A recorded both refresh runs in implement notes). Reviewed head `62ebd071c9`.

## Scope checked

Full diff `915c373d08..62ebd071c9` (18 files, +305/-94) against plan.md decisions D1-D9, brief criteria 1-6, design 1-4, report claims and live contracts.

## Verification evidence

- `measuredStateFailures` move verified verbatim: `diff` of old body vs `measured-state-failures.ts` output identical (only `export` added); private copy deleted from `verify-rendered-review.ts`, imported back.
- `HEADER_MEASURE_WIDTHS` single list: capture loops `satellite-site-capture.ts:391`, review filter `:257`, save measure `pinned-renderer-check.ts:153`. No other hardcoded `[360, 390]` for headers remains.
- All `check-site-design.ts` spawn sites stubbed: `runCheck` helpers in `check-site-design{,.reachability,-content,-network}.test.ts`, `site-design.test.ts:138`, `design-instructions.test.ts:142`, `home-display-render.test.ts:245,317`, `package-output-signatures.test.ts:221`, `execChainDesignCheck` childEnv in `run-fixture-network.ts`; the in-process `pinnedRendererViolations` call at `check-site-design.test.ts:965` has scoped env. No unstubbed CLI spawn remains.
- Ordering: `pinnedRendererViolations` call sits after the live-rules block with `measureHeaderFit: violations.length === 0`; `writePlanInputsRecord` short-circuits on violations so plan inputs still omit the measure. `--network` never calls it.
- Resource handling: `serveStatic`/`browser`/`caseBrowser` each inside try/finally, closes narrow-to-wide; scratch `rmSync` in outer `finally` still wraps everything.
- Fallbacks: `haltToViolation` maps `BrowserUnavailableError` to `RENDER_CHECK_FAILED: BROWSER_UNAVAILABLE: <diagnostic>`; stubs bypass `page-measure` entirely (no `page-measure:` stderr on the stub path).
- AREA.md check: every `.claude/skills/` path the leaf's AREA/frontmatter names (`measured-state-failures.ts`, `satellite-site-capture.ts`, `check-site-design.ts`, `site-package-render.ts`) exists; no doc page describing changed behavior was found wrong — the only rule claim is the `SITE_PACKAGE_HEADER_FIT` line itself (design excludes docs).
- Kept evidence matches report: red log `check-header-fit-tests-red-*.log` (3 fail), green `check-header-fit-tests-*.log` (4/4), `homepage-design-lane` 262/262, `verify-review-tests` 35/35, `render-satellite-lane` 338/338, `fixture-network` PASS 353 files 0 mismatches, `akrogon verify` receipt green on `aeb7a96e85` (three trailer-only commits follow; branch files unchanged since).
- Proof recency: the `header-fit-tests` green ran after the `f27a25451c` staging change; the staged CSS is the only change to that test after planning's red, and the green run postdates it.
- One deliberate break: `stageMisfit` stages real broken #863 chrome and the refusal was shown; the fit check itself refuses 360 — reproduction evidence is the green file's cases plus the red run that preceded the fix.

## Findings

### N1 — Home-page fallback throws instead of falling back to `pages[0]`

Plan step 4 said: home = `url_path === '/'`, else `page_kind === 'home'`, else `pages[0]`. Implementation throws `sitemap ... carries no home page` when both lookups miss (`pinned-renderer-check.ts` ~:141). Consequence today: none observed — a sitemap without a home page fails earlier rules before the measure runs, and the thrown halt maps to `RENDER_CHECK_FAILED` which names the cause. Deferred because the only reachable input is an invalid sitemap that the check already refuses; promoted to a Fix if a realistic sitemap without `/`/`home` pages is shown reaching the measure and needing `pages[0]` semantics.

### N2 — Planned tests read the ambient `SATELLITE_REVIEW_CAPTURE_STUB`

`runCheck` in `check-site-design-header-fit.test.ts` merges `{ ...process.env, ...env }`; tests 1, 2 and 4 don't unset the stub, so a developer shell exporting `SATELLITE_REVIEW_CAPTURE_STUB=1` turns the misfit and browser tests red. No lane or CI sets it globally (verified: the var exists only in this leaf's files). Deferred per scope; a future run red from an ambient export would promote it.

## Fixes

None.

## Verdict

`nits`
