# Report: browser-core-launch

## What landed

`launch` operation on the browser-core adapter and cdp-core engine. Finds a Chrome-family binary (`CDP_BROWSER_BINARY` or PATH search over `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge`), spawns it detached with `--remote-debugging-port=0 --remote-debugging-address=127.0.0.1 --new-window --user-data-dir=<profile> --no-first-run --no-default-browser-check about:blank`, reads the `DevTools listening on` ws URL from stderr, and pins the port through the existing `applyPortOverride` (`/json/version` probe + runtime `DevToolsActivePort` write). Profile defaults to `<runtime>/browser-profile`, overridable via `CDP_PROFILE_DIR`. `--port launch` is rejected on both CLIs.

## Changed files and reasons

- `.claude/browser-core/scripts/cdp-core.mjs` — `BrowserNotInstalledError`, `LAUNCH_BINARY_NAMES`, local `probeExecutableOnPath` (render.mjs imports this module; importing back would cycle), exported `launchBrowser(deps)` with injectable env/platform/pathProbe/spawnImpl/pinPort, `main()` `launch` case, `USAGE` line.
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP.launch` (first CDP entry); `--port` rejection extended to `launch`.
- `.claude/browser-core/tests/unit/launch.test.mjs` (new) — 12 tests: search order, env override, `browser_not_installed` context, spawn args, profile default/override, stderr parse → pin, failure paths, CLI envelope, `--port launch` rejections.
- `.claude/browser-core/tests/integration/launch.test.mjs` (new) — real launch under temp runtime/profile dirs; asserts port file, `/proc/<pid>/cmdline` flags (Linux), `list` attach; kills the process group.
- `.claude/browser-core/tests/unit/adapter.test.mjs` — `launch` added to expected/control op lists.
- `.claude/hooks/tests/browser-policy.test.ts` — inline test: `google-chrome-stable --remote-debugging-port=9222` → blocked `chrome-debug-launch`. No fixture or policy-source change (criterion 5).
- `.claude/hooks/infrastructure/pack-manifest-shared.ts` — `launch` added to `CANONICAL_BROWSER_OPS`; the pack-registry parity check compares the connector doc's canonical table against this list, so publishing `launch` in the doc required the registry entry (same stale-enumeration mechanism as the satellite-skill lesson).
- `.claude/schemas/browser-pack.schema.yaml` — `launch` added to the `ops[].op` enum; the schema-enum test requires every declared manifest op.
- `.claude/browser-core/SKILL.md` — `launch` row, 30 operations, prerequisites, env knobs (`CDP_BROWSER_BINARY`, `CDP_PROFILE_DIR`), `BrowserNotInstalledError`, `runtime/browser-profile`, `--port` rejection note.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — `launch` row, prerequisites rewritten, env table + error-code table entries, auto-spawn note corrected, version 3.0.0 → 3.1.0.

## Tests run

- `cd .claude/browser-core && npm test` → 157 tests, 155 pass, 0 fail, 2 skipped (pre-existing).
- `bun run hooks:selftest` → 1317 pass, 0 fail.
- `bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutines, unrelated).

## Live verification (done-criteria 1–3)

```
$ node .claude/browser-core/scripts/browser-core.mjs launch
Launched /usr/bin/google-chrome-stable (pid 794426)
DevTools port: 39539
Profile: /tmp/bc-verify-prof-eBto
$ cat $BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort
39539
/devtools/browser/526a0ff0-c8df-4035-ba92-5927628ace6e
$ node .claude/browser-core/scripts/browser-core.mjs list_tabs
3F15DCF8  about:blank                                             about:blank
$ tr '\0' ' ' </proc/794426/cmdline
… --remote-debugging-port=0 --remote-debugging-address=127.0.0.1 --new-window --user-data-dir=/tmp/bc-verify-prof-eBto …
$ node .claude/browser-core/scripts/browser-core.mjs open_tab https://example.com
Opened new tab: 07941936  https://example.com
$ node .claude/browser-core/scripts/browser-core.mjs snapshot 07941936
[RootWebArea] Example Domain
  [heading] Example Domain …
```

Run under temp `BROWSER_CORE_RUNTIME_DIR`/`CDP_PROFILE_DIR`; browser killed and temp dirs removed after verification.

Criterion 4 (`browser_not_installed`) is covered by unit + CLI tests (`PATH` pointed at an empty dir → non-zero, envelope names all six binaries).

## Known limitations

- Binary discovery is PATH-name probing; macOS/Windows need `CDP_BROWSER_BINARY` (plan D3).
- Chrome's one-time per-tab "Allow debugging?" prompt can still appear on first tab attach with a fresh profile; `list_tabs` is unaffected. Not observed in the verification run.
- `npm install` was needed in the worktree's `.claude/browser-core` for `jpeg-js`/`pngjs`/`pixelmatch` devDeps; without it two unrelated render integration tests fail `ERR_MODULE_NOT_FOUND`.

## Unverified criteria

None.
