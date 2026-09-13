# Sub-brief 1: launch implementation + tests

## 1. Goal

Implement the `launch` operation end to end in the browser-core scripts (plan D1–D7). Leaf acceptance criteria 1–4.

## 2. Acceptance criteria

1. `node .claude/browser-core/scripts/browser-core.mjs launch` exits 0 with a Chrome-family binary present, prints profile path and port, writes `$BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort`.
2. `list_tabs` against the launched browser shows its tab.
3. Launched process cmdline carries `--remote-debugging-address=127.0.0.1` and `--user-data-dir=<profile>`; integration test asserts via `/proc/<pid>/cmdline` on Linux.
4. No binary → non-zero exit, `browser_not_installed` JSON envelope on stderr naming the six searched binaries.
5. `--port launch` rejected: cdp-core exits 1, adapter exits 2.
6. `cd .claude/browser-core && npm test` green including the new tests.

## 3. Read-first list

- `issues/open/browser-cdp-setup/browser-core-launch/plan.md` (D1–D7 binding)
- `.claude/browser-core/scripts/cdp-core.mjs` — `applyPortOverride` (~line 348), `BrowserCoreError` subclasses, `main()` dispatch order (`--port` → `_daemon`/meta → `list`/`open`/`stop` → `NEEDS_TARGET`), `USAGE`, `PORT_COMMANDS`, `logObservable`
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP` entry shape, `--port` rejection (`cmd === 'stop'`), `runEngine`
- `.claude/browser-core/scripts/render.mjs` — `resolveChromeBinary(deps)` + `probeExecutableOnPath` (~lines 262–310): copy this deps-injection pattern
- `.claude/browser-core/tests/unit/port-override.test.mjs` — env save/restore + `loadCore` cache-busting import convention
- `.claude/browser-core/tests/unit/adapter.test.mjs` — COMMAND_MAP assertions (update expected op lists)
- `.claude/browser-core/tests/integration/render.launch.test.mjs` — skip-without-Chrome convention
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

**`.claude/browser-core/scripts/cdp-core.mjs`**:

- New `export class BrowserNotInstalledError extends BrowserCoreError`: `code: 'browser_not_installed'`, `retryable: false`, `context.searched` = array of the six binary names, message names them.
- `export const LAUNCH_BINARY_NAMES = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge']`.
- Local `probeExecutableOnPath(name)` mirroring render.mjs (`which`/`where` spawnSync, first stdout line). Do NOT import from render.mjs — it imports cdp-core (cycle).
- `export async function launchBrowser(deps = {})` with `{ env = process.env, platform = process.platform, pathProbe = probeExecutableOnPath, spawnImpl = spawn, pinPort = applyPortOverride }`:
  - `binary = env.CDP_BROWSER_BINARY?.trim() || first LAUNCH_BINARY_NAMES hit via pathProbe`; none → `BrowserNotInstalledError`.
  - `profile = env.CDP_PROFILE_DIR?.trim() || resolve(RUNTIME_DIR, 'browser-profile')`; `mkdirSync(profile, { recursive: true, mode: 0o700 })`.
  - `spawnImpl(binary, args, { detached: true, stdio: ['ignore','ignore','pipe'] })`, `child.unref()`. Args: `--remote-debugging-port=0`, `--remote-debugging-address=127.0.0.1`, `--new-window`, `--user-data-dir=${profile}`, `--no-first-run`, `--no-default-browser-check`, `about:blank`.
  - Accumulate `child.stderr` data; first `/DevTools listening on (ws:\/\/\S+)/` match wins. Parse `new URL(match[1]).port` → `await pinPort(Number(port))` → `child.stderr.destroy()` → return `{ binary, pid: child.pid, port, profile, portFile }`.
  - 15s timeout, spawn `error` event, or `exit` before the line → `BrowserCoreError` `code: 'browser_launch_failed'`, `retryable: true`, `context: { binary, profile, reason }`; best-effort `child.kill()` first.
- `main()`: `if (cmd === 'launch')` case before `NEEDS_TARGET` gate — call `launchBrowser()`, print `Launched <binary> (pid <pid>)`, `DevTools port: <port>`, `Profile: <profile>` on stdout, `logObservable('cdp.launch', { binary, pid, port, profile })`. `launch` stays OUT of `PORT_COMMANDS` (existing rejection covers it). Add `launch` line to `USAGE`.

**`.claude/browser-core/scripts/browser-core.mjs`**:

- `COMMAND_MAP.launch`: `{ engine: 'cdp', internal: 'launch', signature: '', summary: 'Launch a Chrome-family browser with loopback-only CDP and pin its port' }` — first entry in the CDP block.
- `--port` rejection: `cmd === 'stop'` → `cmd === 'stop' || cmd === 'launch'`.

**`.claude/browser-core/tests/unit/launch.test.mjs`** (new): inject fakes via `launchBrowser` deps — search order precedence; `CDP_BROWSER_BINARY` wins over PATH; no binary → `browser_not_installed` with `context.searched` = six names; fake spawnImpl captures args (assert all flags + `about:blank` + `--user-data-dir`); fake child emits `DevTools listening on ws://127.0.0.1:51234/devtools/browser/abc` on stderr → `pinPort` called with 51234; `CDP_PROFILE_DIR` override used; no line → `browser_launch_failed`. CLI-level: `launch` with `PATH` set to an empty temp dir → non-zero + `browser_not_installed` on stderr; adapter `--port launch` → exit 2. Fake child: `{ pid, stderr: new PassThrough(), unref(){}, kill(){} }` shape is enough.

**`.claude/browser-core/tests/integration/launch.test.mjs`** (new): skip when no binary (probe `which` for the six names or set `CDP_BROWSER_BINARY`). Spawn `cdp-core.mjs launch` with `BROWSER_CORE_RUNTIME_DIR` + `CDP_PROFILE_DIR` under a temp dir → assert exit 0, runtime `DevToolsActivePort` exists, `/proc/<pid>/cmdline` contains the two required flags (Linux only), then `list` via same env exits 0. Kill the child pid in cleanup (`process.kill(pid)`).

**`.claude/browser-core/tests/unit/adapter.test.mjs`**: add `launch` to expected/control op lists.

## 5. Do-not, reasons and exceptions

- No `package.json` script — not an owned surface; adapter form is the contract.
- No `--port launch` — rejected by design (D2).
- No import from `render.mjs` into `cdp-core.mjs` — circular dependency.
- No extra CLI flags on `launch` (no `--profile` arg etc.) — env-only config per brief.
- Do not weaken or skip the integration test's cmdline assertion — criterion 3 requires it.
- Mismatch (conflicting requirement, wrong interface, scale beyond ~5 files) → return a mismatch report with evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write `tests/unit/launch.test.mjs` first; run `cd .claude/browser-core && npx node --test tests/unit/launch.test.mjs` → red (missing exports).
2. Implement `cdp-core.mjs` changes; rerun → green.
3. Adapter `COMMAND_MAP` + `--port` rejection; update `adapter.test.mjs` lists; run `npx node --test tests/unit/adapter.test.mjs tests/unit/launch.test.mjs` → green.
4. Write `tests/integration/launch.test.mjs`; run it → green (or skip if truly no binary — this host has `google-chrome-stable` and `chromium`, so it must run).
5. Full `cd .claude/browser-core && npm test` → green.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

Changed-tests: `cd .claude/browser-core && npm test`
Configured gate: `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity && bun run contracts:verify` (from worktree root)

## 8. Done-when, evidence and report

Criteria 1–6 green with pasted outputs. The live `launch` + `list_tabs` run is B's verification step — do not leave a browser running; kill any pid your integration test or manual run spawns.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
