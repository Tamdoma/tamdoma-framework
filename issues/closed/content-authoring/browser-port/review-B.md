# Review B: browser-port

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: 12541c437 (browser-port: --port flag and runtime DevToolsActivePort discovery)

## Scope checked

9 files, +621/-16: `scripts/{cdp-core,browser-core,render}.mjs`, `SKILL.md`, new `tests/unit/port-override.test.mjs` + `tests/integration/port-flag.test.mjs`, repairs to `tests/integration/render.{launch,parity,pipeline}.test.mjs`. No AREA.md in the diff.

## Verification evidence

- `cd .claude/browser-core && npm test` → 141 tests, 139 pass, 2 skipped (parity fixtures absent — never committed), 0 fail.
- `bun run hooks:parity` → 36 pass 0 fail. `bun run contracts:verify` → ok.
- Done-criterion 1: `browser-core.mjs --port N` writes `RUNTIME_DIR/DevToolsActivePort` (0o600) via `applyPortOverride`; `cdp-core.mjs` reads it (runtime file is candidate #2 after `CDP_PORT_FILE`) and accepts its own `--port`. Verified by unit tests + fixture A.
- Done-criterion 2: fixture A (`--port` launch → `list_tabs` exit 0, file contents asserted, follow-up `cdp-core list` exit 0) and fixture B (`--remote-debugging-port=0` → `CDP_PORT_FILE` → `list` exit 0) both pass against real chromium.
- Plan conformance: D1 rejection set (stop/render/meta, exit 2 adapter / 1 cdp-core), D2 error codes (`port_unreachable` retryable, `invalid_version_response`), D3 discovery order, D4 no argv forwarding, D5 docs — all present and tested.

## Findings

- **N1 (Nit)** — `cdp-core.mjs` runs `applyPortOverride` before unknown-command validation, so `--port N bogus` fetches `/json/version` and writes the port file before exiting 1. Harmless (the written file is correct data) but the fetch is wasted work on invalid input; moving the `NEEDS_TARGET`/known-command check ahead of the fetch would be tidier.
- **N2 (Nit)** — `applyPortOverride` trusts `webSocketDebuggerUrl`'s host: a browser returning `ws://other-host/...` still writes only the path, and `getWsUrl` re-attaches `CDP_HOST`. Consistent with existing port-file semantics (Chrome's own files carry no host), so acceptable; noted for completeness.
- Scope-adjacent repairs (`win32.join`, NDJSON key order, parity/pipeline skip-on-missing-fixtures) are each pre-existing-failure fixes, verified unrelated to the port diff, and recorded in plan D6/report. The parity skip weakens a gate that could never execute in this checkout; acceptable, fixtures remain the real fix.

## Verdict

nits
