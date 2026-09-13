# Review B: browser-core-launch

Base: `786aead6e0516fe5179605fb257bfde36dfab394` (AKROGON_BASE)
Reviewed head: `ecf425a96` (`58ccd89ba` implementation + `ecf425a96` checksum regeneration)

## Scope checked

Diff vs base: `cdp-core.mjs` (launch impl), `browser-core.mjs` (COMMAND_MAP + `--port` rejection), `launch.test.mjs` (unit, 12 tests), `launch.test.mjs` (integration), `adapter.test.mjs`, `browser-policy.test.ts` (inline blocked assertion), `pack-manifest-shared.ts` + `browser-pack.schema.yaml` (`launch` in canonical op registry + enum), `SKILL.md`, `connectors/browser-automation.md`, `checksums.json` regenerated.

## Verification evidence

- `bun run hooks:selftest` → 1317 pass, 0 fail (includes new `google-chrome-stable --remote-debugging-port=9222` blocked assertion and the pack-registry parity + schema-enum tests).
- `bun run hooks:parity` → 13 pass; `bun run contracts:verify` → ok (pre-existing warnings only).
- `cd .claude/browser-core && npm test` → 155 pass, 0 fail, 2 pre-existing skips.
- Live run (temp `BROWSER_CORE_RUNTIME_DIR`/`CDP_PROFILE_DIR`): `launch` → pid + port + profile printed, runtime `DevToolsActivePort` written; `list_tabs` showed `about:blank`; `open_tab https://example.com` + `snapshot` returned the Example Domain AX tree; `/proc/<pid>/cmdline` carried `--remote-debugging-port=0`, `--remote-debugging-address=127.0.0.1`, `--user-data-dir=<profile>`; browser killed after.
- `PATH=<empty>` launch → non-zero, `browser_not_installed` envelope naming all six binaries (unit + CLI tests).
- No AREA.md files in the diff; no path-existence check owed.
- `browser-policy.ts` and `fixtures/browser-policy/` untouched (criterion 5): `git diff` confirms.

## Judgment notes

- `launchBrowser` reuses `applyPortOverride`, so post-launch attach is the same code path as `--port` — matches design.
- Tests exercise real behavior (fake child process is a test double for the spawned binary boundary, not a mock of the unit under test; the unit's own logic — binary resolution, arg construction, stderr parsing, pin call — runs for real). Integration test spawns real Chrome.
- `pack-manifest-shared.ts` + schema enum additions were forced by the connector-doc parity check; `launch` is a canonical adapter op, so the registry was stale, not over-admitting.
- `checksums.json` regenerated after the hooks edits (README step 6); the registry was already stale at base for other files, so the diff includes unrelated hash refreshes — acceptable, matches the regenerate-after-rebase lesson.

## Findings

None blocking.

Nits (non-blocking):
- `BrowserNotInstalledError` context carries an `override` field that is always `undefined` (the error is only reachable when the override is unset). Harmless.
- `launch` ignores extra CLI args, consistent with `list`/`open` behavior.

## Verdict

ready
