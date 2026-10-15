# Brief 3 — W2-U2: deploy capture on injected browser

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-test-browser-u3` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Plan decision D3 of leaf `shared-test-browser`: `unchanged-output.ts` `captureSite` accepts an injected Playwright browser (the test file shares one across all its calls) plus launch options for the owned launch path; production `deploy-core.ts` shares one launch across its two gate captures.

## 2. Acceptance criteria

- `captureSite(source, observe?, deps?)` where `deps?: { browser?: Browser; launchOptions?: LaunchOptions }` (types from `@playwright/test`, import type only).
- With `deps.browser` set: use it, never launch, never close it. Without: launch via `chromium.launch({ headless: true, ...deps?.launchOptions })` and close in `finally` — today's behavior when `deps` is omitted.
- Fresh `browser.newContext()` per route stays exactly as now (it is the fetch-cancellation mechanism, not just isolation).
- `deploy-core.ts` :1635-1636 — the two sequential `captureSite` calls (`live`, `candidate`) share one `chromium.launch({ headless: true })` acquired before them and closed in the existing `finally` (alongside the build-tree discards). Only that call site changes; other `captureSite` callers keep the owned-launch default.
- Header comment on `captureSite`/`unchanged-output.ts` names the injection contract in one or two lines.
- Committed tests green in `deploy-core.test.ts` (already adapted): "captureSite runs on the injected browser and opens a fresh context per route" (launchSpy never called, `newContext` called once per route with `[]` args), "captureSite rejects once with the launch error when its browser cannot start" (the `launchOptions.executablePath: '/nonexistent/...'` call rejects with a launch-named error), and every adapted call site (`browser: sharedCaptureBrowser`) still captures identically.
- Full-file run of `deploy-core.test.ts`: only failures are pre-existing none — everything green (the two new cases were the only reds).

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureSite` (:731-783); launch at :746-747, per-route context loop :750-778, `finally { await browser.close() }` tail.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` :1633-1644 — the two `captureSite` calls and surrounding `try/finally`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — shared-browser block at ~:7985 (`sharedCaptureBrowser` beforeAll/afterAll) and the three new tests at the file end; all call sites already pass `browser:`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `unchanged-output.ts`, `deploy-core.ts` only.

- `unchanged-output.ts`: `deps` param typed `{ browser?: Browser; launchOptions?: LaunchOptions }` (`import type { Browser, LaunchOptions } from "@playwright/test"` if not already present — check existing imports). Body: `const own = deps?.browser === undefined; const browser = own ? await chromium.launch({ headless: true, ...deps?.launchOptions }) : deps.browser;` — `finally { if (own) await browser.close(); }`. Keep the `const { chromium } = await import("@playwright/test")` lazy import where it is (only needed on the own path — move it inside `if (own)`).
- `deploy-core.ts`: acquire `const captureBrowser = await (await import("@playwright/test")).chromium.launch({ headless: true });` before the two captures (or reuse an existing chromium import if the file already imports playwright — check); pass `{ distDir: liveDist, browser: captureBrowser }` and `{ distDir: candidateDist, browser: captureBrowser }`; `await captureBrowser.close()` in the `finally` with the discards.

## 5. Do-not, reasons and exceptions

- Do not edit test files; a red planned test with correct product code is a mismatch return.
- Do not change the route-interception or context lifecycle inside captureSite — the per-route `newContext`/`context.close` semantics are the fetch-drain mechanism other tests pin.
- Do not alter `captureRoute`, `compareSites`, or any non-launch code.
- Do not stop processes by pattern.
- Reasons restated: the seam is browser ownership only; route contexts already isolate state, so the diff stops at who launches/closes.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Read the three new tests at the end of `deploy-core.test.ts`.
3. Edit `unchanged-output.ts` (deps param), then `deploy-core.ts` (shared browser for live/candidate).
4. `bun test --timeout=30000 -t "captureSite" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — expect all matching tests green.
5. `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — full file green (takes a few minutes; the capture section is the bulk).
6. `bunx biome lint` both files → 0 errors; `bun run skills:typecheck` → clean (file is in tsconfig.skills).
7. One commit, e.g. `feat(unchanged-output): injectable Playwright browser for captureSite`.

Advisory size: 2 files, under ~25 turns.

## 7. Commands

- `bun test --timeout=30000 -t "captureSite" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `bunx biome lint .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

Green outputs pasted, lint/typecheck clean, commit id, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
