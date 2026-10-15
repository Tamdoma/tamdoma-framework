# Brief 1: motion-probe per-run port allocation

## 1. Goal

Give the motion-probe fixture server its own free port per run (plan D1, D2). Kills the fixed `8177` that collided two concurrent `test:motion-probe` runs (brief criterion 1, 2).

## 2. Acceptance criteria

1. `serve.mjs` binds `127.0.0.1` on `Number(process.env.PORT)` when `PORT` is set, else `0`, and its log line prints the real bound port (`server.address().port`), never a stale value.
2. `PORT=<occupied>` → the process exits non-zero with stderr naming the requested port; it never attaches to another run's server.
3. `playwright.config.ts` has no `webServer` key and no hardcoded `127.0.0.1:8177`; `baseURL` comes from the fixture-server worker fixture via a `test.extend` override.
4. `motion-probe.spec.ts` imports `test`/`expect` from `./fixture-server.mjs` (re-export), not `@playwright/test`; spec behavior otherwise unchanged (it still writes states to `MOTION_PROBE_TEMP`).
5. `run.js` unchanged: it only spawns `bunx playwright test`. Verify it needs no edit; if it does, that is a mismatch.
6. A killed playwright run leaves no serve.mjs behind: serve exits on stdin EOF (spawned with stdin piped).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `test/motion-probe/serve.mjs`, `playwright.config.ts`, `motion-probe.spec.ts`, `run.js`, `package.json` inside the fixture dir `.claude/skills/test-audit-design-impeccable/test/motion-probe/` (all paths below are relative to it).
- Planned proof (read, do not run): `.claude/hooks/tests/port-parallel.test.ts`, `port-contract.test.ts`.

## 4. Change list and needed interfaces

Paths this unit owns (all under `.claude/skills/test-audit-design-impeccable/test/motion-probe/`):

- `serve.mjs` — `PORT` env honored, default 0; print bound origin; `server.on('error')` prints `port <PORT>: <err>` and `process.exit(1)`; exit on stdin EOF (`process.stdin.on('end', () => process.exit(0))` plus `process.stdin.resume()`), guarded so the `webServer`-free spawn still works when stdin is a TTY/ignored (`if (!process.stdin.isTTY) process.stdin.resume()`).
- `fixture-server.mjs` (new) — the whole Playwright server lifecycle:
  ```js
  import { test as base, expect } from '@playwright/test';
  import { spawn } from 'node:child_process';
  // startFixtureServer(): spawn('node', ['serve.mjs']) with piped stdio,
  // resolve the bound origin from the first stdout line matching
  // /http:\/\/127\.0\.0\.1:\d+/, then poll fetch(origin + '/') until status < 500
  // (deadline ~10s), kill child on timeout.
  export const test = base.extend({
    fixtureServer: [async ({}, use) => {
      const server = await startFixtureServer();
      await use(server.origin);
      server.close();
    }, { scope: 'worker', auto: true }],
    baseURL: async ({ fixtureServer }, use) => { await use(fixtureServer); },
  });
  export { expect };
  ```
  The spawned child's stdin stays open so serve.mjs's EOF guard fires when the playwright process dies; `close()` kills the child explicitly.
- `playwright.config.ts` — delete `webServer` block; delete hardcoded `baseURL: 'http://127.0.0.1:8177'` (the fixture supplies it); keep outputDir/trace/projects/timeout as-is.
- `motion-probe.spec.ts` — change only the import line to `from './fixture-server.mjs'`.

No shared test resource with other units; no prerequisite chunks.

## 5. Do-not, reasons and exceptions

- Do not edit `run.js` — it spawns `bunx playwright test` in the installed fixture root and nothing in it names a port. Exception: a real interface change forces an edit → return a mismatch with evidence.
- Do not edit `motion-probe.spec.ts` beyond the import line — planned-test rules; anything else is a mismatch.
- Do not write or edit any test — planned tests are A's.
- Do not add `reuseExistingServer` anywhere — criterion forbids attaching to another run's server.
- Do not probe/free a port in JS before binding — criterion 2 requires the kernel to allocate at listen(0).
- Do not keep `webServer` with a `port:` key — Playwright's own port mechanism probes and releases, same violation.
- Do not use `pkill -f`/`killall` — kill only PIDs you started.
- If a requirement conflicts with reality, return a mismatch naming the conflicting requirement, evidence, and smallest brief correction; exception: a revised brief from A.

Restated: every exclusion above stands; the only authorized deviation path is a mismatch return to A.

## 6. Ordered steps

1. Read serve.mjs + config + spec + run.js. (criteria 1, 3, 5)
2. Edit `serve.mjs` (criteria 1, 2, 6).
3. Write `fixture-server.mjs` (criterion 3).
4. Edit `playwright.config.ts` (criterion 3).
5. Edit `motion-probe.spec.ts` import (criterion 4).
6. Run commands in §7; green where reachable pre-integration.
7. Commit one commit on top of worktree HEAD. The commit changes `motion-probe.spec.ts` (a `*.spec.*` test file): end the message with the trailer `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts changed import source to ./fixture-server.mjs for per-run port allocation; no expectation changed`.

Advisory size: ~4 files, under 20 turns.

## 7. Commands

Setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` at repo root.

Targeted (from the fixture dir `.claude/skills/test-audit-design-impeccable/test/motion-probe/`):

- `node serve.mjs & sleep 1; curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:<printed-port>/reveal.html` → 200, port is a real bound port (not 8177 unless env says so).
- `PORT=<port you bound> node serve.mjs` → exits non-zero, stderr names the port.
- `bunx playwright test --list` in the fixture dir → lists the 4 spec cases without error (proves config + fixture-server load; do NOT run the full spec — A's parallel proof does that).

## 8. Done-when, evidence and report

serve.mjs binds 0 by default and prints its real port; busy PORT fails naming it; config has no webServer/fixed baseURL; spec imports from fixture-server; commands in §7 pasted with results; run.js verified untouched. Commit the chunk; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
