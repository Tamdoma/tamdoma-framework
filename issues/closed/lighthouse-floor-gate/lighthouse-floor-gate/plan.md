# Plan: lighthouse-floor-gate

Slot A synthesis. `debate: no` — planned directly from brief and locked design.

## Decisions

- **D1** — One new blocking gate `lighthouse-floor` in `.claude/skills/dev-build-astro/verification-gates.json`, routes `["default","build-verify","page-assembly-finalize"]` (identical to `first-paint`), `blocking: true`, `timeout_ms: 300000`. `first-paint` is unchanged. Design D1.
- **D2** — `lighthouse` pinned at `12.8.2` in `package.json` devDependencies and `bun.lock` (installed this pass). The gate resolves the CLI through `createRequire(resolve(__dirname,'../../../package.json')).resolve('lighthouse/package.json')` → `bin.lighthouse` (`cli/index.js`), and launches it with `spawnSync(process.execPath, [cliPath, url, ...flags], {env: {...process.env, CHROME_PATH: chromePath}})`. Never PATH. The satellite audit's own PATH `lighthouse` call is unchanged.
- **D3** — Chrome path = `chromium.executablePath()` from `@playwright/test` resolved with the same module resolution `verify-first-paint.js` uses (`await import('@playwright/test')` inside the script; resolution walks to the checkout's `node_modules`). Passed to Lighthouse through the `CHROME_PATH` env var, not a flag.
- **D4** — The dist is served by `serveStatic(distRoot, null)` from `.claude/skills/_shared/libraries/static-http.mjs`. Third-party requests are not blocked, so fonts and tags count.
- **D5** — Flags: `--output=json --output-path=<tmpdir>/<page>.json --quiet --only-categories=performance --chrome-flags="--headless=new --no-sandbox"`. Default mobile preset with simulated throttling is Lighthouse's default when no `--form-factor`/`--throttling-method` is given; verified against the live install (`configSettings.formFactor === "mobile"`, `throttlingMethod === "simulate"`). Floor: `score < 85` fails (score field is 0..1, compared at `score*100 < 85`).
- **D6** — Page selection (answers design "Open for the plan" for base path / offer prefix): scan `dist/**/*.html`, drop `404.html` at any depth (mirrors the `/404` skip in `verify-sitemap.js:94`), sort the remaining paths by POSIX relative path. The home page is `index.html` at root; when absent, the first sorted path. Then take the next 4 sorted paths. Total measured per run: 1 + min(4, remaining). The same sorted list over an unchanged dist yields the same pages. Serving stays at origin root: under a base-path dist, Astro emits `dist/base/**` and absolute asset URLs include the base segment, so `<origin>/base/...` resolves under the served root — scanning file paths needs no route mapping at all. Proven shapes in fixtures: directory index pages; file-format `page.html` is covered by the same sorted path space.
- **D7** — One run per page, no retries. Per measured page the gate prints `lighthouse-floor: route=<route> version=12.8.2 chrome="<hostUserAgent>" throttling=simulate` (throttling read from `configSettings.throttlingMethod`). A failing page prints `LIGHTHOUSE_FLOOR:<route>:score=<0-100 integer>:lcp_ms=<integer>` plus one `LIGHTHOUSE_FLOOR_BLOCKING:<route>:<url>` per `audits['render-blocking-resources'].details.items[].url`. A run where Lighthouse exits non-zero mirrors its exit code and its stderr lines to the gate's stderr (`LIGHTHOUSE_RUN_FAILED:<route>:exit=<n>` + raw stderr), and the gate exits with that code. Exit 0 with a missing/unparseable report or `categories.performance.score` not a number fails `LIGHTHOUSE_REPORT_MISSING:<route>` / `LIGHTHOUSE_SCORE_MISSING:<route>:runtimeError=<code>` (a `NO_FCP` report carries `runtimeError`; score `null` never silently passes). `dist` with zero eligible pages fails `LIGHTHOUSE_NO_ROUTES`. Missing Playwright/Chromium fails `LIGHTHOUSE_PLAYWRIGHT_MISSING` / `LIGHTHOUSE_CHROME_MISSING` (assert `fs.existsSync` on `executablePath()` — verified: Lighthouse ignores a bad `CHROME_PATH` and silently uses its own bundled Chrome, so the existence check is the only fail-closed surface).
- **D8** — Report files write to `fs.mkdtempSync(os.tmpdir() + '/lighthouse-floor-')`, removed in `finally` with `server.close()`. Debug hook `LIGHTHOUSE_FLOOR_BIN` env var overrides the resolved CLI path, matching the `STUB_BIN_DIR` precedent in `script-execution-base-url.test.ts`; used only by the criterion-4 determinism test.
- **D9** — The gate needs a documented browser-path exception: it launches Chromium through the Lighthouse CLI, which requires a chrome binary path and its own headless flags — the connector op surface has no lighthouse op. Add the script to `ALLOWLIST_PATHS` + `SANCTIONED_EXCEPTIONS` in `.claude/hooks/infrastructure/default-browser-policy.ts` and a `#### Lighthouse floor gate` block under `.claude/docs/browser-default.md#documented-exceptions` (surface / reason / return path: "when the connector exposes a lighthouse op" / review date next blepsis connector release or 2027-10-23).
- **D10** — `post-build-gate.md`: add a Content Safety Checks bullet naming `lighthouse-floor` and its output contract, a matching report-template line, and a Failure Recovery row (`LIGHTHOUSE_FLOOR:<route>` → fix per `libraries/performance-checklist.md`; `LIGHTHOUSE_RUN_FAILED` → rerun the printed command and fix the page; `LIGHTHOUSE_CHROME_MISSING` → `npx playwright install chromium`).
- **D11** — Open for the plan, resolved **no**: the `ecommerce-website.md` contract table needs no `lighthouse-floor` row. The table is a per-blueprint contract ledger, and `first-paint` (same class of dist-content gate) is absent from all three website blueprints. Adding a row would start a convention. The hook-owned registry is the single source of truth. Review note: if reviewers want per-blueprint gate rows, that's a sweep over all gates, not this leaf.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — module form, `parseDistRoot`/`assertDistRoot`, serving, Playwright resolution, failure printing.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `--dist-root` contract and `DIST_ROOT_*` codes.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)` → `{origin, requests, close}`.
- `.claude/skills/dev-build-astro/verification-gates.json` — registry shape; append after `first-paint` for run order.
- `.claude/hooks/posttool/skill-completion.ts` (`runVerificationGates`, ~:1260-1620) — spawn contract: `spawnSync(process.execPath, [scriptPath, ...args], {cwd: resolveInRepo('.'), timeout})`; env inherited; resolves `${dist_root}` from `.build-published.json`.
- `.claude/hooks/infrastructure/default-browser-policy.ts` + `.claude/docs/browser-default.md` — exception allowlist + doc fields.
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` — scratch project + `Bun.spawn` gate-invocation precedent, `STUB_BIN_DIR` env override.
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — per-case dist fixture precedent.
- `learnings/LESSONS.md` — `bun test` paths need `./` prefix; worktree needs `bun install` before dep-import checks (done: `bun install --frozen-lockfile` + `bun add -d lighthouse@12.8.2`).

## Needed interfaces

- `lighthouse@12.8.2` `bin.lighthouse` = `cli/index.js`; report JSON fields: `lighthouseVersion`, `environment.hostUserAgent`, `configSettings.throttlingMethod`, `categories.performance.score` (0..1, `null` with `runtimeError`), `audits['largest-contentful-paint'].numericValue` (ms float), `audits['render-blocking-resources'].details.items[].url` (verified on live runs this pass: score 0.55/0.56 stable across two runs on the criterion-1 fixture shape, 0.98 on heavy-asset-only, 1.00 on minimal page).
- `@playwright/test` `chromium.executablePath()` → `/home/ivan/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`.
- `sharp@0.35.4` `sharp({create:{width,height,channels,noise}}).png()` for the heavy raster fixture.

## Implementation units

### Wave 1

- **U1** `lighthouse-floor` gate + test suite wiring.
  Owns: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (new), `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` (new), `.claude/skills/dev-build-astro/test/lighthouse-floor/stub-lighthouse.js` (new), `package.json` (`devDependencies.lighthouse`, `scripts.test:lighthouse-floor` = `bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, entry added to `framework:verify:rest-d`), `bun.lock`.
  Shared test resource: none beyond the Playwright browser cache (read-only).
- **U2** Gate registry + docs + browser-policy exception.
  Owns: `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `.claude/docs/browser-default.md`, `.claude/hooks/infrastructure/default-browser-policy.ts`.

### Wave 2

None. U1's script path is referenced by U2's registry entry, but a missing script already fails closed through the runner — no ordering dependency.

### Affected docs (one line each)

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate description + recovery row (U2).
- `.claude/docs/browser-default.md` — documented exception (U2).
- No other agent or human doc affected: `verification-gates.json` is the single source of truth (`post-build-gate.md` says so); blueprint contract tables need no row (D11).

## Done-criteria → proof

Test file: `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, run by `bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` via `akrogon run-check --name lighthouse-floor -- ...`. Each test builds a scratch project (`mkdtemp`, `.build-published.json` + `dist/.build-origin.json` sharing one `build_id`), spawns `process.execPath verify-lighthouse-floor.js <project> --dist-root <dist>` (the same exec shape `runVerificationGates` uses) and observes exit code + stdout/stderr.

- **C1** (fails under floor, prints page/score/LCP/blocking URLs): fixture dist `index.html` links `/big.css` (render-blocking, ~200KB), `<script src="/blocking.js">` busy-waiting ~3.5s (models early analytics main-thread cost), and an 11MB PNG background via sharp → measured Lighthouse run scored 0.55-0.56 this pass, far under 85 so variance cannot flip it. Assert: exit 1; stderr/stdout carries `LIGHTHOUSE_FLOOR:/:` with `score=` < 85, `lcp_ms=` a number, and a `LIGHTHOUSE_FLOOR_BLOCKING:/:` line per reported URL including `/big.css` and `/blocking.js`. Size: minutes (~15s). Rerun: any change to gate output format, score comparison, or blocking-URL extraction.
- **C2** (small dist passes): fixture dist = `index.html` + `about.html`, minimal inline CSS, ~1KB PNG. Measured 1.00 this pass. Assert exit 0, `lighthouse-floor: ok`. Folds with C5 (same run asserts the per-run `version=12.8.2`, `chrome=` UA, `throttling=simulate` lines). Size: minutes (~25s). Rerun: same as C1.
- **C3** (no report → non-zero with exit code + stderr): fixture home page has `<body style="display:none">` — verified this pass: Lighthouse exits 1, stderr `Runtime error encountered: The page did not paint any content ... (NO_FCP)`. Assert: gate exit = Lighthouse exit (1, non-zero, not the gate's own codespace), stderr carries the `NO_FCP` message, gate prints `LIGHTHOUSE_RUN_FAILED`. Size: ~45s (NO_FCP waits for first paint before timing out). Rerun: changes to run-failure handling.
- **C4** (>5 pages → home + exactly 4 others, deterministic): fixture dist with `index.html` + 6 content pages + `404.html`, run through the **real** gate twice (real pinned Lighthouse + Playwright Chromium — locked standing design requires criteria 1, 2, 4 and 5 to run the real stack; the original stub proof was corrected by B under the proof-command rule, see Implementation notes). Assert: each run's printed `route=` set is exactly `['/','/alpha','/beta','/delta','/epsilon']` (home + first 4 sorted others, 404 excluded, gamma/zeta skipped) and identical across both runs; `version=12.8.2` and `throttling=simulate` printed. Size: minutes (~110s, ten real runs). Rerun: selection changes.
- **C5** (version/Chrome/throttling printed): asserted inside C2's passing run and the C1 run: per-measured-page line carries `version=12.8.2` (the framework install, resolved off `package.json`, not PATH — the test asserts the resolved CLI path contains `node_modules`), a `HeadlessChrome` UA, and `throttling=simulate`. Same commands as C1/C2.
- **C6** (registry lists gate blocking on the three routes): test reads `verification-gates.json` and asserts a `lighthouse-floor` entry with `blocking === true` and `routes` deep-equal to the `first-paint` entry's `routes` (read from the file, not copied) — and both `default`, `build-verify`, `page-assembly-finalize` present. No Lighthouse run. Size: seconds.

## Red-before-green record

`akrogon run-check --name lighthouse-floor -- bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` → exit 1, all 5 tests fail on the missing gate script / registry entry. Log: `issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-lighthouse-floor-1792744408529-3999723.log` (`check lighthouse-floor: 1`).

- C1/C2/C3/C4: exit 1 with `Module not found .../verify-lighthouse-floor.js`; `LIGHTHOUSE_FLOOR`, `LIGHTHOUSE_RUN_FAILED`, `lighthouse-floor: ok` and measured `route=` lines all absent.
- C6: registry read finds no `lighthouse-floor` entry.

## Notes for review

- The brief says "up to 4 other pages"; D6 drops `404.html` from candidacy. A dist of home + 404 only measures 1 page — still "exactly 4 others" compliant since there are no others to measure.
- Criterion 1's fixture mirrors the #377 mechanism (render-blocking script + stylesheet + heavy raster), not just weight: heavy assets alone scored 0.98.
- ~~`LIGHTHOUSE_FLOOR_BIN`~~ (removed in check.fix): the debug seam existed only to fake a measured-page set for criterion 4; B's F2 required a real-run proof, making the seam and `test/lighthouse-floor/stub-lighthouse.js` dead — both deleted rather than kept as unused machinery.
- `merge_checks` unchanged; the suite joins `framework:verify:rest-d` so the full verify still covers it.
- Design↔brief tension resolved per design: "Lighthouse version ... from the framework install" is satisfied by resolving `lighthouse/package.json` off the script's `createRequire`, which the runner's `cwd: resolveInRepo('.')` reaches in both source and consumer checkouts (same mechanism `first-paint` relies on for `@playwright/test`).

## Implementation notes

- 2026-10-23: Print the installed Lighthouse version, selected Chromium binary version and simulated throttling before invoking Lighthouse, so failed/no-report runs also satisfy brief criterion 5 and design D7 (review B F1).
- 2026-10-23: Criterion 4's stub proof replaced by two real gate runs asserting the measured `route=` set, under the plan.synthesis proof-command rule — old proof: `LIGHTHOUSE_FLOOR_BIN` stub recording URL args (synthetic reports, no measurement); new proof: real Lighthouse ×2 over the same >5-page dist asserting `['/','/alpha','/beta','/delta','/epsilon']` identical across runs (review B F2). Equivalence guard: the same selection outcome (home + exactly 4 sorted others, 404 excluded, deterministic) is still proven, and a deliberate break in selection still fails the run; `report.md` records the correction.
