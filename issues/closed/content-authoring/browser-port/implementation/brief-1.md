# Sub-brief 1: port flag mechanism + unit tests + docs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-port

## 1. Goal

Implement plan D1–D6: `--port <N>` flag on `cdp-core.mjs` and `browser-core.mjs`, `applyPortOverride`, runtime port-file discovery, win32.join fix, unit tests, doc updates.

## 2. Acceptance criteria

1. `cdp-core.mjs --port N <cdp-cmd>` and `browser-core.mjs --port N <cdp-cmd>`: fetch `http://{CDP_HOST||127.0.0.1}:N/json/version` (5s timeout), write `RUNTIME_DIR/DevToolsActivePort` as `N\n<wsPath>\n` mode 0o600 where wsPath = `pathname+search` of `webSocketDebuggerUrl`, set `process.env.CDP_PORT_FILE` to that path, then run the command.
2. `devToolsCandidatePaths()` returns `[CDP_PORT_FILE?, RUNTIME_DIR/DevToolsActivePort, ...existing profile paths]` — runtime file second, before all profile scans.
3. Rejections (usage error, no fetch): `--port` with `stop`, any render-engine command, `--help`/`--version`/`--self-check`/`help`, missing value, non-integer, out of 1–65535. Adapter exits 2, cdp-core exits 1 (match each CLI's existing unknown-input code).
4. Errors: connect/timeout/non-2xx → `BrowserCoreError` code `port_unreachable`, `retryable: true`, context `{host, port, reason}`; bad JSON/missing `webSocketDebuggerUrl` → `invalid_version_response`, `retryable: false`. No file written on failure.
5. `render.mjs` `WINDOWS_CHROME_CANDIDATES` uses `win32.join` so the injected-win32 test passes on Linux.
6. `buildUsage()` and cdp-core `USAGE` document `--port <N>`; SKILL.md env-knobs list gains the flag + runtime `DevToolsActivePort` file.

## 3. Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — `devToolsCandidatePaths` (~:197), `getWsUrl` (~:230), `USAGE`, `main()` tail
- `.claude/browser-core/scripts/browser-core.mjs` — `main()`, `buildUsage()`, `runEngine`
- `.claude/browser-core/scripts/render.mjs` :46 and imports
- `.claude/browser-core/tests/unit/discovery.test.mjs` (env-save/restore + mkdtemp patterns), `cdp-core-cli.test.mjs` (spawnSync + HOME isolation), `runtime-dir.test.mjs` (cache-busted import `?t=`)
- `.claude/browser-core/SKILL.md` :109 env knobs
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `cdp-core.mjs`: export `applyPortOverride(port: number): Promise<string>`; insert runtime candidate in `devToolsCandidatePaths`; in `main()` parse leading `--port N` before command dispatch, apply D1 rejection set, `await applyPortOverride`; add `USAGE` line. Node 22 global `fetch` + `AbortSignal.timeout(5000)`.
- `browser-core.mjs`: in `main()` parse leading `--port N`, reject for render bindings/`stop`/meta, `await applyPortOverride` (import from `./cdp-core.mjs`), then `runEngine`. `buildUsage()` additions.
- `render.mjs`: `import { resolve, join, win32 } from 'node:path'` (match existing import line) and `win32.join` inside `WINDOWS_CHROME_CANDIDATES`.
- New `.claude/browser-core/tests/unit/port-override.test.mjs`.
- `.claude/browser-core/SKILL.md` env knobs.

## 5. Do-not

- No new dependencies; no Playwright. No changes outside `.claude/browser-core/`.
- Do not forward `--port` into engine argv or daemon argv — env pin carries it.
- Do not swallow fetch errors or write the file on failure.
- Do not change existing command behavior when `--port` is absent.
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write `tests/unit/port-override.test.mjs` first (red): discovery order (runtime file found when env unset — use `BROWSER_CORE_RUNTIME_DIR` + cache-busted import; env wins when set; runtime file precedes a fake profile path — set `HOME` to tmp so real profiles can't interfere); `applyPortOverride` against a `node:http` stub on an ephemeral port serving `/json/version` → asserts file contents, env pin, return path; closed port → `port_unreachable`; stub returning `{}` → `invalid_version_response`; `spawnSync` CLI rejections (`--port abc`, `--port 99999`, `--port` alone, `--port N stop`, `--port N --self-check`, adapter `--port N render_html`). Note: `applyPortOverride` reads `RUNTIME_DIR` captured at import — set `BROWSER_CORE_RUNTIME_DIR` before the cache-busted import.
2. `cdp-core.mjs` changes (green the unit tests).
3. `browser-core.mjs` changes.
4. `render.mjs` win32.join.
5. `USAGE`/`buildUsage`/SKILL.md text.
6. Run changed tests (below) until green.

Advisory size: ~5 files, under 40 turns.

## 7. Commands

```
cd .claude/browser-core && node --test --test-concurrency=1 tests/unit/port-override.test.mjs tests/unit/discovery.test.mjs tests/unit/render.discovery.test.mjs tests/unit/adapter.test.mjs tests/unit/cdp-core-cli.test.mjs
```

## 8. Done-when, evidence and report

All listed tests pass with pasted tail output. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
