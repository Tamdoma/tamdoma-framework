# Plan: browser-port

Direct synthesis (debate off). One mechanism covers both done-criteria: a leading `--port <N>` flag on both entrypoints resolves the browser's ws path via `http://<CDP_HOST|127.0.0.1>:<N>/json/version`, writes `RUNTIME_DIR/DevToolsActivePort`, and pins `process.env.CDP_PORT_FILE` to it; the runtime port file joins discovery right after the env override so plain invocations find the pinned browser.

## Decisions

- **D1 — Flag shape.** `--port <N>` is a leading global flag on `browser-core.mjs` and `cdp-core.mjs`, space-separated, parsed before the command word. Value must be an integer 1–65535; anything else is a usage error naming the value (adapter exit 2, cdp-core exit 1, matching each CLI's existing unknown-input code). Valid only on commands that open a CDP connection (`list`, `open`, every target command). `stop`, render-engine commands, and meta commands (`--help`, `--version`, `--self-check`, `help`) reject it as a usage error — `stop` touches only local sockets and must not depend on a live browser.
- **D2 — One mechanism.** New `applyPortOverride(port)` exported from `cdp-core.mjs`: fetch `http://{CDP_HOST||127.0.0.1}:{port}/json/version` with `AbortSignal.timeout(5000)`; derive the ws path from `webSocketDebuggerUrl` (`pathname + search`); write `resolve(RUNTIME_DIR, 'DevToolsActivePort')` as `${port}\n${wsPath}\n` mode 0o600; set `process.env.CDP_PORT_FILE` to that path. The env pin makes the in-process `getWsUrl`, the spawned per-tab daemon (env inheritance), and the adapter's spawned engine all agree with `--port` even when `CDP_PORT_FILE` was already set. Fetch/connect/timeout/non-2xx → `BrowserCoreError` code `port_unreachable`, `retryable: true`, context `{host, port, reason}`; malformed JSON or missing `webSocketDebuggerUrl` → code `invalid_version_response`, `retryable: false`. No file is written on either failure.
- **D3 — Discovery order.** `devToolsCandidatePaths()` inserts `resolve(RUNTIME_DIR, 'DevToolsActivePort')` immediately after `process.env.CDP_PORT_FILE`, before all profile scans. This is what lets a plain `cdp-core list` connect to the browser a prior `--port` invocation pinned (criterion 1 "reads either", criterion 2 port-file fixture).
- **D4 — Adapter behavior.** `browser-core.mjs` strips the leading `--port N` pair, resolves the command binding, rejects render/meta/`stop` per D1, awaits `applyPortOverride`, then calls `runEngine('cdp', internal, tail)` unchanged. The flag is never forwarded into engine argv.
- **D5 — Docs.** `buildUsage()` gains a `--port <N>` usage line and an env-table note; cdp-core `USAGE` gains the flag line; SKILL.md env knobs gain the flag and the runtime `DevToolsActivePort` file. README untouched (documents no env surface).
- **D6 — Pre-existing red test repaired.** `WINDOWS_CHROME_CANDIDATES` in `render.mjs` uses POSIX `join`, so the injected-win32 unit test fails on Linux. Switch to `win32.join` (add `win32` to the `node:path` import). One-line fix inside the owned surface so `npm test` is green evidence; recorded for review.
- **D7 — Tests.** New `tests/unit/port-override.test.mjs`: discovery order (runtime file found when env unset; env wins when set; runtime file precedes profile scan), `applyPortOverride` against a `node:http` stub serving `/json/version` (file contents, env pin, `port_unreachable` on closed port, `invalid_version_response` on bad payload), CLI rejection cases via `spawnSync` (`--port abc`, `--port 99999`, `--port` with `stop`/meta/render). New `tests/integration/port-flag.test.mjs` with `t.skip` on missing Chrome binary (existing pattern): fixture A launches `resolveChromeBinary()` headless with `--remote-debugging-port=<free>` and a temp `--user-data-dir`, then `spawnSync browser-core.mjs --port <N> list_tabs` under `HOME=<tmp>` + `BROWSER_CORE_RUNTIME_DIR=<tmp>/runtime` + `BROWSER_CORE_QUIET=1` must exit 0 and leave `<runtime>/DevToolsActivePort`; a follow-up `cdp-core.mjs list` with the same env and no flag must exit 0 through the runtime file. Fixture B launches with `--remote-debugging-port=0`, waits for `<userDataDir>/DevToolsActivePort`, then `cdp-core.mjs list` with `CDP_PORT_FILE=<that file>` must exit 0. Children killed in `finally`; free ports found by binding `:0` then closing (accepted race, same as any ephemeral pick).

## Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — `devToolsCandidatePaths` (~:197), `getWsUrl` (~:230), `runDaemon`/`getOrStartTabDaemon` env inheritance, `USAGE`, `main()`
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP`, `runEngine`, `buildUsage`, `main()`
- `.claude/browser-core/scripts/render.mjs` — `WINDOWS_CHROME_CANDIDATES` (:46), `resolveChromeBinary` (:262), `buildChromeLaunchArgs`/`waitForDevToolsActivePort` (:341–400) as the launch-fixture pattern
- `.claude/browser-core/tests/unit/discovery.test.mjs`, `cdp-core-cli.test.mjs` (HOME-isolation + spawnSync patterns), `runtime-dir.test.mjs`
- `.claude/browser-core/tests/integration/render.launch.test.mjs` — Chrome-skip pattern
- `.claude/browser-core/SKILL.md` — env knobs (~:109)
- `learnings/LESSONS.md` — criterion-verbatim lesson: each done-criterion item lands verbatim in the leaf log

## Interfaces

- `applyPortOverride(port: number): Promise<string>` — `cdp-core.mjs`; returns the written port-file path; throws `BrowserCoreError` (`port_unreachable` | `invalid_version_response`)
- `devToolsCandidatePaths(): string[]` — unchanged signature; order contract `[CDP_PORT_FILE?, RUNTIME_DIR/DevToolsActivePort, ...profiles]`
- CLI: `browser-core.mjs [--port N] <command> [args]`; `cdp-core.mjs [--port N] <command> [args]`

## Ordered checklist

1. `cdp-core.mjs`: runtime port-file candidate in `devToolsCandidatePaths`; `applyPortOverride` + both error codes; leading `--port` parse in `main()` with D1 rejection set; `USAGE` line. — `tests/unit/port-override.test.mjs`, `discovery.test.mjs`
2. `browser-core.mjs`: leading `--port` parse, render/meta/`stop` rejection, `applyPortOverride` call, `buildUsage` text. — `adapter.test.mjs`, `port-override.test.mjs`
3. `render.mjs`: `win32.join` fix (D6). — `render.discovery.test.mjs`
4. `tests/unit/port-override.test.mjs` (new). — `node --test tests/unit/`
5. `tests/integration/port-flag.test.mjs` (new, fixtures A+B). — `node --test tests/integration/port-flag.test.mjs`
6. `SKILL.md` env knobs + usage (D5). — doc review
7. `npm ci` inside `.claude/browser-core` if `node_modules` absent (worktree lacks it; parity tests import `pixelmatch`/`pngjs`/`jpeg-js`), then full `npm test`. — suite green
8. Repo gates: `bun run hooks:parity && bun run contracts:verify`. — exit 0

## Verification

- Fixture A (flag): headless chromium `--remote-debugging-port=<N>` → `node .claude/browser-core/scripts/browser-core.mjs --port <N> list_tabs` exits 0 and prints the tab list; `<BROWSER_CORE_RUNTIME_DIR>/DevToolsActivePort` exists with `<N>` on line 1 and a `/devtools/browser/…` path on line 2.
- Fixture A follow-up (written file): `node .claude/browser-core/scripts/cdp-core.mjs list` with the same env and no flag exits 0 — proof the runtime port file is discovered.
- Fixture B (browser-written file): chromium `--remote-debugging-port=0 --user-data-dir=<tmp>` → `CDP_PORT_FILE=<tmp>/DevToolsActivePort node .claude/browser-core/scripts/cdp-core.mjs list` exits 0.
- Negative: `--port` on a closed port → non-zero exit, `port_unreachable` JSON on stderr, no file written; `--port abc` / `--port 99999` → usage error, no fetch attempted; `--port N` with `stop`, `render_html`, or `--self-check` → usage error.
- `cd .claude/browser-core && npm test` → all pass (Chrome-absent skips allowed).
- `bun run hooks:parity && bun run contracts:verify` → 0.

## Open limitations (recorded, not fixed here)

- The runtime `DevToolsActivePort` persists after the pinned browser exits and shadows real-profile discovery until the next `--port` write or manual delete; `getWsUrl` then fails `connection_refused` (retryable). Same failure shape as a stale profile port file today.
- `--port` is leading-position only; `list --port N` is not parsed (extra args to `list` are ignored by existing argv handling).
