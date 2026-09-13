# Plan: browser-core-launch

Synthesized from `brief.md` + `design.md`. Debate was configured (`debate: yes`) but no `positions-*.md` or `rebuttal-*.md` artifacts exist in the leaf; nothing to integrate, so the plan resolves implementation choices directly against the locked design and live code.

## Decisions

- **D1 — `launch` is a target-less cdp-core command, dispatched through the adapter.** `browser-core.mjs` gains one `COMMAND_MAP` entry: `launch: { engine: 'cdp', internal: 'launch', signature: '', summary: 'Launch a Chrome-family browser with CDP on a loopback-only ephemeral port' }`. `cdp-core.mjs` handles `launch` in `main()` before the `NEEDS_TARGET` gate, same level as `list`/`open`/`stop`. No new npm script: the adapter form `node .claude/browser-core/scripts/browser-core.mjs launch` satisfies done-criterion 1 and `package.json` is not an owned surface.
- **D2 — `--port launch` is rejected on both CLIs.** Launch writes the port file itself; pinning first is meaningless. `cdp-core.mjs`: `launch` stays out of `PORT_COMMANDS`, so the existing `--port cannot be used with launch` rejection applies. `browser-core.mjs`: the `cmd === 'stop'` rejection becomes `cmd === 'stop' || cmd === 'launch'` (exit 2).
- **D3 — Binary resolution: `CDP_BROWSER_BINARY` env wins unconditionally, then a fixed PATH search.** Search order per brief: `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge`. A non-empty `CDP_BROWSER_BINARY` is used as-is (bare name or absolute path; `spawn` does PATH resolution and surfaces ENOENT). PATH probing uses a local `which`/`where` `spawnSync` probe mirroring `render.mjs`'s `probeExecutableOnPath` — not imported from `render.mjs`, which imports `cdp-core.mjs` and would create a cycle. No match → `BrowserNotInstalledError` (new `BrowserCoreError` subclass, code `browser_not_installed`, `retryable: false`, `context.searched` = the six names plus the override state), exit non-zero. macOS/Windows have no PATH-name candidates; `CDP_BROWSER_BINARY` is the escape hatch there (open limitation).
- **D4 — Spawn shape.** `spawn(binary, args, { detached: true, stdio: ['ignore', 'ignore', 'pipe'] })` then `child.unref()`. Args: `--remote-debugging-port=0`, `--remote-debugging-address=127.0.0.1`, `--new-window`, `--user-data-dir=<profile>`, `--no-first-run`, `--no-default-browser-check`, `about:blank`. The two extra flags are required for the outcome: a fresh profile otherwise opens Chrome's first-run/default-browser UI instead of a clean new window. Profile = `CDP_PROFILE_DIR` env if non-empty, else `resolve(RUNTIME_DIR, 'browser-profile')`, created `mkdirSync(recursive, mode 0o700)`.
- **D5 — Port comes from stderr, pin reuses `applyPortOverride`.** Accumulate `child.stderr` lines until `/DevTools listening on (ws:\/\/\S+)/` matches (15s timeout). Parse the ws URL, take its port, call `applyPortOverride(port)` — the same `/json/version` probe + runtime `DevToolsActivePort` writer the `--port` pin uses (`cdp-core.mjs:348`), so post-launch attachment is literally the `--port` code path. Then `child.stderr.destroy()` so the pipe can't fill and the parent can exit while Chrome stays up. Timeout, spawn error, or early exit → `BrowserCoreError` code `browser_launch_failed`, `retryable: true`, with `context.binary`/`context.profile`/`context.reason`, after a best-effort `child.kill()`.
- **D6 — Exported, injectable `launchBrowser(deps)`.** `export async function launchBrowser({ env, platform, pathProbe, spawnImpl, pinPort } = {})` returning `{ binary, pid, port, profile, portFile }`; defaults are the real implementations, `pinPort` defaults to `applyPortOverride`. This mirrors `resolveChromeBinary(deps)` in `render.mjs` and keeps unit tests hermetic (fake spawn emits the stderr line; fake pinPort records the port). CLI prints `Launched <binary> (pid <n>)`, `DevTools port: <port>`, `Profile: <dir>` on stdout and one `logObservable('cdp.launch', { binary, pid, port, profile })` NDJSON line on stderr.
- **D7 — Tests.** New `tests/unit/launch.test.mjs`: search-order precedence, `CDP_BROWSER_BINARY` wins, `browser_not_installed` with `context.searched` naming all six binaries, spawn-arg assertion (all required flags + `about:blank` + profile), `CDP_PROFILE_DIR` override, stderr-parse → `pinPort` called with the parsed port, no-line timeout → `browser_launch_failed`, CLI `launch` with `PATH` pointed at an empty dir → non-zero + `browser_not_installed` JSON envelope, adapter `--port launch` → exit 2. New `tests/integration/launch.test.mjs` (skips when no binary, matching `render.launch.test.mjs` convention): real CLI launch with `BROWSER_CORE_RUNTIME_DIR` + `CDP_PROFILE_DIR` under a temp dir, assert runtime `DevToolsActivePort` written, `/proc/<pid>/cmdline` contains `--remote-debugging-address=127.0.0.1` and `--user-data-dir=<profile>` (Linux; skip the cmdline read elsewhere), `list_tabs` via the same env attaches, then `process.kill(pid)`.
- **D8 — browser-policy assertion goes inline in the test file, not the fixture.** Criterion 5 forbids changing `browser-policy.ts` and its fixtures; `browser-policy.test.ts` is neither. Add one `test(...)` asserting `classifyBrowserCommand('google-chrome-stable --remote-debugging-port=9222')` → `status: 'blocked'`, `violationKind: 'chrome-debug-launch'`. The existing `CHROME_EXECUTABLE_NAME` pattern already covers `google-chrome-stable`; this pins it.
- **D9 — Docs.** `browser-core/SKILL.md`: `launch` row first in the control table, "29 operations" → 30, prerequisites bullet now offers `launch` instead of only manual `--remote-debugging-port`, env knobs gain `CDP_BROWSER_BINARY` and `CDP_PROFILE_DIR`, error surface gains `BrowserNotInstalledError`, operator-state paragraph names `runtime/browser-profile`. `connectors/browser-automation.md`: `launch` row in the control table, prerequisites rewritten (run `launch` once; no manual Chrome start), env table gains both vars, error-code table gains `browser_not_installed` + `browser_launch_failed`, the "does not auto-spawn Chrome" note corrected, frontmatter `version: "3.0.0"` → `"3.1.0"`. Both docs list the six Linux binary names.

## Read-first paths

- `issues/open/browser-cdp-setup/browser-core-launch/{brief,design}.md`
- `.claude/browser-core/scripts/cdp-core.mjs` — `applyPortOverride` (~line 348), `devToolsCandidatePaths`, `getWsUrl`, `main()` command dispatch, `USAGE`, `PORT_COMMANDS`
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP`, `buildUsage`, `--port` handling in `main()`
- `.claude/browser-core/scripts/render.mjs` — `resolveChromeBinary`/`probeExecutableOnPath` pattern (lines ~262–310), `buildChromeLaunchArgs`
- `.claude/browser-core/tests/unit/{port-override,adapter,cdp-core-cli}.test.mjs`, `tests/integration/render.launch.test.mjs` — test conventions (env save/restore, `loadCore` cache-busting import, skip-without-Chrome)
- `.claude/hooks/infrastructure/browser-policy.ts` — `APPROVED_COMMANDS`, `CHROME_LAUNCH_PATTERN`; `.claude/hooks/tests/browser-policy.test.ts` + `fixtures/browser-policy/classifier-cases.json`
- `.claude/browser-core/SKILL.md`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `learnings/LESSONS.md` (leaf artifacts go to the authoritative checkout; `bun test` needs `./` prefix; fixture shims need `chmod 0o755`)

## Needed interfaces

- `cdp-core.mjs`: `export class BrowserNotInstalledError extends BrowserCoreError`; `export const LAUNCH_BINARY_NAMES: string[]`; `export async function launchBrowser(deps?: { env?, platform?, pathProbe?, spawnImpl?, pinPort? }): Promise<{ binary: string, pid: number, port: number, profile: string, portFile: string }>`; `main()` case `'launch'`; `USAGE` line.
- `browser-core.mjs`: `COMMAND_MAP.launch` → `{ engine: 'cdp', internal: 'launch' }`; `--port` rejection extended to `launch`.
- `browser-policy.test.ts`: one inline `google-chrome-stable --remote-debugging-port=9222` blocked assertion (no fixture change).

## Ordered checklist

1. `cdp-core.mjs`: `BrowserNotInstalledError`, `LAUNCH_BINARY_NAMES`, binary probe, `launchBrowser`, `main()` `launch` case, `USAGE` line.
2. `browser-core.mjs`: `COMMAND_MAP.launch` entry; extend `--port` rejection to `launch`.
3. `tests/unit/launch.test.mjs` per D7; run `cd .claude/browser-core && npm test`.
4. `tests/integration/launch.test.mjs` per D7.
5. `.claude/hooks/tests/browser-policy.test.ts` inline assertion per D8.
6. Docs per D9: `browser-core/SKILL.md`, `connectors/browser-automation.md`.
7. Live verification below; record command outputs as the leaf artifact.

## Verification

- `node .claude/browser-core/scripts/browser-core.mjs launch` → exit 0, prints profile path + port, `$BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort` (default `~/.tamdoma/browser-core/runtime/DevToolsActivePort`) exists with two lines. Record output.
- Immediately after: `node .claude/browser-core/scripts/browser-core.mjs list_tabs` shows the new window's tab; `open_tab https://example.com` then `snapshot <target>` return content. Record outputs.
- `tr '\0' ' ' </proc/<pid>/cmdline` shows `--remote-debugging-address=127.0.0.1` and `--user-data-dir=<profile>` (also covered by the integration test).
- `PATH=<empty-dir> node .claude/browser-core/scripts/browser-core.mjs launch` (no `CDP_BROWSER_BINARY`) → non-zero, `browser_not_installed` envelope naming the six searched binaries.
- `cd .claude/browser-core && npm test` → exit 0 including `launch.test.mjs`.
- `bun run hooks:selftest` → exit 0; `browser-policy.test.ts` contains the inline `google-chrome-stable --remote-debugging-port=9222` blocked assertion; `git diff` shows no change to `browser-policy.ts` or `fixtures/browser-policy/`.
- `bun run hooks:parity && bun run contracts:verify` → exit 0.
- `grep` checks: `launch` row + `CDP_BROWSER_BINARY` + `CDP_PROFILE_DIR` + all six binary names present in both `browser-core/SKILL.md` and `connectors/browser-automation.md`.
- Cleanup after verification: kill the launched Chrome pid so no debug browser is left running.

## Open limitation

Headed `launch` opens a real window on the operator's desktop — that is the intended outcome. Two honest edges remain: (1) binary discovery is Linux PATH names only; on macOS/Windows `CDP_BROWSER_BINARY` is required. (2) Chrome's one-time per-tab "Allow debugging?" prompt can still appear on first tab attach with a fresh profile; `list_tabs` (browser-level WS) is unaffected, and the verification run records actual behavior.

## Dependencies

None. `live-port-discovery` is a sibling leaf; launch writes the runtime port file through `applyPortOverride` directly and does not order against it.
