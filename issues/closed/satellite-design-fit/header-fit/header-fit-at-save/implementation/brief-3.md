# Brief 3 — header-fit-at-save U3: header-fit measure + CLI ordering

Worktree: `/home/ivan/.akrogon/worktrees/framework/header-fit-at-save-u3` (detached HEAD, creation commit `e9f3e28487`).
Install dependencies there first: `bun install --frozen-lockfile --backend=copyfile`.

## 1. Goal

Plan decisions D3, D4, D5: the save check measures the prepared preview's home header at every review width through the review's own judge, refuses `SITE_PACKAGE_HEADER_FIT: <width>: <failure>` on a misfit, refuses loudly when no browser can launch, and skips the measure with one stderr line under `SATELLITE_REVIEW_CAPTURE_STUB=1`. The measure runs last, only when every other rule passed, never in `--network` mode.

## 2. Acceptance criteria

1. `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` on the staged committed site-1 package exits 0 (planned test `the committed package passes the unstubbed save check` GREEN).
2. On a staged site-1 whose `logo.svg` viewBox is `0 0 600 20` and `04-content/chrome.json` `menu_label` is long, the same run exits 1 and stdout matches `SITE_PACKAGE_HEADER_FIT: 360:` (planned test `a fixed-width logo beside a long menu label is refused naming 360` GREEN).
3. Same misfit + `SATELLITE_REVIEW_CAPTURE_STUB=1` env: exit 0, stdout empty, exactly one stderr line naming the stub (planned test `SATELLITE_REVIEW_CAPTURE_STUB skips the measure with one stderr line` GREEN).
4. Same run with `CDP_BROWSER_BINARY` pointing at a nonexistent path: exit 1 and stdout contains `BROWSER_UNAVAILABLE` (planned test `a browser the launch cannot resolve refuses and never passes` GREEN).
5. `--network` mode unchanged: no measure, no browser.
6. The measure runs inside `pinnedRendererViolations` after `runFrozenPrepare`, before the scratch `rmSync` — the scratch still deletes in `finally`; frozen prepare still runs whenever resolution succeeds (existing pin tests stay green).
7. One browser launch per single-site run; the preview is served over `serveStatic` (never `file://`).

## 3. Read-first list

- `.claude/skills/_shared/libraries/pinned-renderer-check.ts` — `pinnedRendererViolations(siteRoot, skillDir?)`; add `opts?: { measureHeaderFit?: boolean }`. `haltToViolation` already maps thrown errors to `rule: detail` violations.
- `.claude/skills/_shared/scripts/check-site-design.ts` — `const pinViolations = await pinnedRendererViolations(siteRoot);` currently sits BEFORE `validateSitePackage` (~line 194); `violations.push(...pinViolations)` happens at the end.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — exports `HEADER_MEASURE_WIDTHS` (landed) and `SitemapPage` shape.
- `.claude/skills/_shared/libraries/measured-state-failures.ts` — `measuredStateFailures(state, measured, width): string[]` (landed).
- `.claude/skills/_shared/libraries/page-measure.mjs` — `launchIsolatedBrowser(opts)`, `closeBrowser(browser)`, `openCaseBrowser(browser)`, `closeCaseBrowser(caseBrowser)`, `measurePhoneHeader(caseBrowser, url, width, height, pngPath)`, `measureHeaderFit(...)`; `pngPath` may be null; throws `BrowserUnavailableError` when no binary resolves.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, null)` returns `{ origin, requests, close }`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` ~line 740: prepare preview writes `06-images/preview/<slug>.html` where `slug = sitemapPages.find(p => p.url_path === source.urlPath)?.slug ?? source.url_path.replaceAll('/', '')`.
- `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` — the planned tests (run them, do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns: `.claude/skills/_shared/libraries/pinned-renderer-check.ts`, `.claude/skills/_shared/scripts/check-site-design.ts`. Chunks that must land first: `measured-state-failures.ts` and `HEADER_MEASURE_WIDTHS` (already on HEAD). Shared test resource: none. Consumed output: none. Commit created at: `e9f3e28487`.

**check-site-design.ts:** move the `pinnedRendererViolations` call (and its `pinViolations` variable) to run after the `if (violations.length === 0) { ... checkPackagePagesRender ... }` block, passing `measureHeaderFit: violations.length === 0` — keep `violations.push(...pinViolations)` where it is, i.e. `pinViolations.push(...await pinnedRendererViolations(siteRoot, undefined, { measureHeaderFit: violations.length === 0 }))` or equivalent minimal restructure. The variable may be inlined; keep `violations.push(...pinViolations)` before the print loop unchanged.

**pinned-renderer-check.ts:**
- Signature: `pinnedRendererViolations(siteRoot: string, skillDir?: string, opts?: { measureHeaderFit?: boolean })`.
- Inside the existing `if (resolved !== null)` `try`, after `await runFrozenPrepare(version, siteId, copy)`:
  - If `opts?.measureHeaderFit === true`:
    - If `process.env.SATELLITE_REVIEW_CAPTURE_STUB === '1'`: write exactly one stderr line `check-site-design: header fit not measured (SATELLITE_REVIEW_CAPTURE_STUB=1)` via `process.stderr.write(...)` — and launch nothing.
    - Else measure:
      - Read `join(copy, '03-ia', 'sitemap.json')`; home page = `url_path === '/'`, else first `page_kind === 'home'` (sitemap entries carry `slug`, `url_path`, `page_kind`); preview file = `join(copy, '06-images', 'preview', slug + '.html')` with the emitter fallback `url_path.replaceAll('/', '')`.
      - `const server = await serveStatic(previewDir, null)` where `previewDir = join(copy, '06-images', 'preview')`.
      - `const browser = await launchIsolatedBrowser()` then one `caseBrowser = await openCaseBrowser(browser)`; for each `width` of `HEADER_MEASURE_WIDTHS`: `const measured = width < 1024 ? await measurePhoneHeader(caseBrowser, url, width, 800, null) : await measureHeaderFit(caseBrowser, url, width, 800, null)` where `url = server.origin + '/' + slug + '.html'`; `for (const failure of measuredStateFailures('header', measured, width)) pinViolations.push(new SitePackageViolation('SITE_PACKAGE_HEADER_FIT', width + ': ' + failure))`.
      - `finally`: `server.close()` then `closeCaseBrowser`/`closeBrowser` — close in nested try/finally so a measure throw still closes everything.
- Keep everything else byte-identical: resolution, version floor, `haltToViolation`, the `finally` scratch `rmSync`. A throw from the measure lands in the existing `catch` → `haltToViolation` (a `BrowserUnavailableError` produces `RENDER_CHECK_FAILED: BROWSER_UNAVAILABLE: ...` — loud, correct).
- Import additions: `HEADER_MEASURE_WIDTHS` and the sitemap read (reuse local `readFileSync`/`JSON.parse` — the file is already in `copy`; no need for `readSitemap`'s halts, inline the three-line parse), `measuredStateFailures` from `./measured-state-failures`, `launchIsolatedBrowser`, `closeBrowser`, `openCaseBrowser`, `closeCaseBrowser`, `measurePhoneHeader`, `measureHeaderFit` from `./page-measure.mjs`, `serveStatic` from `./static-http.mjs`.

## 5. Do-not

- Do not edit `check-site-design-header-fit.test.ts` or any test; a planned test staying red after your code is correct is a mismatch returned with evidence.
- Do not change the `--network` branch, `writePlanInputsRecord`, `validateSitePackage` order, or any violation print formatting.
- Do not add `expect().rejects`-style wrappers or new env names; `SATELLITE_REVIEW_CAPTURE_STUB` is the only switch.
- Do not install or vendor a browser; the managed Chromium + blepsis on PATH resolve through `resolveBrowserBinary`.
- Never run `git stash`; WIP-commit then `git reset --soft e9f3e28487` and make one commit before returning.
- A conflicting requirement or interface returns as a mismatch with evidence.

## 6. Ordered steps

Advisory: 2 files, under 30 turns.

1. Move the `pinnedRendererViolations` call after the live-rules block in `check-site-design.ts` with the `measureHeaderFit` flag (criteria 1, 6).
2. Add the measure block inside `pinnedRendererViolations` (criteria 1-4, 6, 7).
3. Run section 7 commands; iterate on your own code only.

## 7. Commands

From the worktree, via `akrogon run-check --name <label> -- <cmd>`:

- `bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` — the four planned tests; all must pass (the two real-measure tests launch a headless Chromium; expected a few seconds each).
- `bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design.test.ts` — the pin-resolution suite must stay green.
- `tsc --noEmit -p tsconfig.skills.json` — the moved code typechecks (`.mjs` imports are untyped in this repo's pattern; match how `satellite-site-capture.ts` imports page-measure).
- `bun run lint` on touched files (or repo lint if fast).

## 8. Done-when, evidence, report

All four planned tests green + pin suite green + typecheck/lint clean; one commit `feat(header-fit-at-save): measure prepared preview header at save` on the worktree HEAD (no `Test-Change:` trailer — no existing test file changed). Return the commit id and the pasted result of the header-fit test file run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
