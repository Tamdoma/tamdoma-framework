# Brief 1: verify-lighthouse-floor.js gate script

## 1. Goal

Create `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`, the `lighthouse-floor` verification gate (plan D2-D8). On a built dist it serves the files over loopback HTTP, runs the framework-installed Lighthouse 12.8.2 CLI once per selected page under the default mobile preset (simulated throttling), and exits non-zero when any measured page's performance score is below 85.

## 2. Numbered acceptance criteria

1. `node .claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js <project> --dist-root <dist>` on a dist with a render-blocking stylesheet + main-thread-blocking script + heavy raster exits 1 and prints `LIGHTHOUSE_FLOOR:/:score=<n>:lcp_ms=<n>` with score < 85 plus `LIGHTHOUSE_FLOOR_BLOCKING:/:<url>` per render-blocking URL.
2. Same invocation on a minimal dist exits 0 with a `lighthouse-floor: ok` line.
3. A page that never paints (Lighthouse exit non-zero, `NO_FCP` stderr) makes the gate exit with Lighthouse's exit code, print `LIGHTHOUSE_RUN_FAILED:/:exit=<n>` and mirror Lighthouse's stderr.
4. Gate prints per measured page `lighthouse-floor: route=<route> version=12.8.2 chrome="<hostUserAgent>" throttling=<throttlingMethod>` and once at start `lighthouse-floor: lighthouse=<absolute resolved CLI path>`.
5. Lighthouse runs from the framework install via `createRequire(...).resolve('lighthouse/package.json')` → `bin.lighthouse`; never PATH. Chrome comes from `@playwright/test` `chromium.executablePath()` passed as `CHROME_PATH` env.
6. Dist scan drops `404.html` at any depth, sorts remaining `**/*.html` by POSIX relative path, measures `index.html` (or first sorted when absent) + next 4 sorted paths.
7. `LIGHTHOUSE_FLOOR_BIN` env var overrides the resolved CLI path (test seam).
8. Fail-closed: `LIGHTHOUSE_NO_ROUTES` (zero eligible pages), `LIGHTHOUSE_PLAYWRIGHT_MISSING`, `LIGHTHOUSE_CHROME_MISSING` (assert `fs.existsSync` on the executable path — Lighthouse ignores a bad `CHROME_PATH`), `LIGHTHOUSE_REPORT_MISSING:<route>` (exit 0, no JSON), `LIGHTHOUSE_SCORE_MISSING:<route>:runtimeError=<code>` (score not a number).
9. No Lighthouse flag beyond `--output=json --output-path=<tmp>/<n>.json --quiet --only-categories=performance --chrome-flags="--headless=new --no-sandbox"`. No retries.
10. Args and error codes reuse `scripts/lib/dist-dir.js` (`parseDistRoot`, `assertDistRoot`, `DIST_ROOT_*`) exactly as `verify-first-paint.js` does.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — module form, arg parsing, serve/fail shape to copy.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — dist-root contract.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)` → `{origin, requests, close}`; ESM, import via `pathToFileURL` like `BROWSER_OWNER` in first-paint.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — the planned test file asserting this contract (read it; it is red until your script lands).
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` — scratch-project invocation precedent.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (new file, CommonJS, `#!/usr/bin/env node` header, same structure as first-paint).

Interfaces:

- `require('./lib/dist-dir.js')` → `{parseDistRoot, assertDistRoot}`; first non-flag argv is projectPath.
- `createRequire(require('path').resolve(__dirname, '../../../package.json')).resolve('lighthouse/package.json')` → package dir; CLI = `path.join(dir, pkg.bin.lighthouse)`.
- `spawnSync(process.execPath, [cliPath, url, ...flags], {env: {...process.env, CHROME_PATH: chromePath}, encoding: 'utf8'})`.
- `chromium.executablePath()` via `await import('@playwright/test')` (same pattern as first-paint's `import(BROWSER_OWNER)`).
- Reports: `fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-floor-'))`, `fs.rmSync(dir, {recursive:true, force:true})` in `finally` alongside `server.close()`.
- Report fields: `lighthouseVersion`, `environment.hostUserAgent`, `configSettings.throttlingMethod`, `categories.performance.score` (0..1, `null` with `runtimeError`), `audits['largest-contentful-paint'].numericValue`, `audits['render-blocking-resources'].details.items[].url`.
- Failure: score `*100` rounded/truncated to integer printed; `< 85` fails.
- Must land first: nothing. Shared test resource: none (Playwright cache is read-only). Consumed by: `verification-gates.json` entry (U2) and the test file.

## 5. Do-not, reasons and exceptions

- Do NOT edit `verification-gates.json`, `post-build-gate.md`, `browser-default.md`, `default-browser-policy.ts`, `package.json`, `bun.lock` — owned by U2 / already landed. Touching them conflicts on cherry-pick.
- Do NOT write or edit tests — `lighthouse-floor.test.ts` is planned and red; a red or wrong expectation returns a mismatch, not a test edit.
- Do NOT add flags, retries, or non-mobile presets — locked design D5/D7.
- Do NOT resolve lighthouse through PATH or `npx` — design D2 requires the framework install.
- Do NOT block off-host requests — design D4 wants third-party cost measured.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restating: the exclusions above exist because sibling files are owned elsewhere, tests are A-owned, and the design pins run shape and resolution; any exception requires a revised brief.

## 6. Ordered steps

1. Read `verify-first-paint.js`, `lib/dist-dir.js`, `static-http.mjs`, and the planned test file (criteria 3-8).
2. `bun install --frozen-lockfile --backend=copyfile` in the worktree (deps needed to run the gate; `lighthouse` is already in `bun.lock`).
3. Write `verify-lighthouse-floor.js` implementing criteria 1-10 (advisory: 1 file, ~10 turns).
4. Run the targeted commands (§7); the failing/small/no-paint/select cases must go green.

## 7. Commands

Targeted tests (run in the worktree):

```bash
bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t "criteria 1 and 5"
bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t "criteria 2 and 5"
bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t "criterion 3"
bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t "criterion 4"
```

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Note: the `criterion 6` test will fail in your worktree (registry entry belongs to U2) — expected, do not repair it.

## 8. Done-when, evidence and report

All four targeted test names green; the script exists and prints the contract lines. Commit only `verify-lighthouse-floor.js` with message `feat(lighthouse-floor): blocking Lighthouse 12.8.2 performance floor gate` and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
