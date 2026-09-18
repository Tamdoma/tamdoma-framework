# Brief 1: cdp-core.mjs dedicated-profile core + unit tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dedicated-profile`
All paths below are relative to that worktree.

## 1. Goal

Implement plan decisions D1-D7 and D9 plus the unit-test half of D10: collapse discovery to owned surfaces, add the pin record, make `getWsUrl` attach-or-launch, reject incompatible overrides, gate the profile dir in `launchBrowser`, and fix the three stale "Allow" strings in `cdp-core.mjs`.

## 2. Acceptance criteria

1. `devToolsCandidatePaths()` returns only `process.env.CDP_PORT_FILE` (when set) and `RUNTIME_DIR/DevToolsActivePort`; no `$HOME`-rooted personal-profile paths remain.
2. `applyPortOverride(port, profileDir?)` writes `RUNTIME_DIR/DevToolsActivePort` (unchanged format, mode 0o600) AND `RUNTIME_DIR/browser-pin.json` (mode 0o600) containing `{profile_dir, port, host, adapter_path, ws_path}`. `adapter_path` = `fileURLToPath(import.meta.url)` of cdp-core.mjs. When `profileDir` is omitted, it first requires `{resolveProfileDir()}/DevToolsActivePort` line 1 to equal `port`; mismatch or missing file → `BrowserCoreError` code `incompatible_override`, nothing written.
3. `getWsUrl(deps = {})` with injectable `launchImpl` (default `launchBrowser`): validates overrides (criterion 4), reads pin, requires `pin.profile_dir === resolveProfileDir()` and `pin.adapter_path` to equal this module's path, requires `{profile_dir}/DevToolsActivePort` line 1 === `pin.port`, probes `probeCdpVersion(pin.host, pin.port)`; success → `ws://{host}:{port}{pin.ws_path}`; any pin/verify/probe failure or absent pin → `launchImpl()` then return `ws://{host}:{port}{ws_path}` from the launch result's port file. Malformed pin JSON counts as absent pin.
4. `CDP_PORT_FILE` set to a path other than `resolve(RUNTIME_DIR,'DevToolsActivePort')` → `incompatible_override` naming the path. `CDP_HOST` set to anything but `127.0.0.1`/`localhost` → `incompatible_override`.
5. `launchBrowser` before spawn: `mkdirSync(profile,{recursive:true,mode:0o700})` then `accessSync(profile, R_OK|W_OK|X_OK)`; fs failure → new `ProfileUnusableError` (`code:'profile-unusable'`, `retryable:false`, message + `context.dir` name the dir, `context.reason` the fs error). Launch args unchanged and never include `--enable-automation`.
6. `cdp-core.mjs:12` header comment, `:2227` daemon error message, `:2483` open note no longer claim an Allow/approval prompt; replacement text states the daemon holds the session for reuse / no approval dialog exists on this path.
7. Unit tests per D10 all pass; new tests fail against the unmodified code where applicable (red→green evidence).

## 3. Read-first list

- `.claude/browser-core/scripts/cdp-core.mjs` — :128-140 errors, :236-278 `devToolsCandidatePaths`, :326-353 `getWsUrl`, :358-390 `applyPortOverride`, :446-530 `launchBrowser`, :1899 daemon call, :2227 daemon error, :2431 `--port`, :2460-2485 list/open
- `.claude/browser-core/tests/unit/discovery.test.mjs`, `port-override.test.mjs`, `launch.test.mjs`, `errors.test.mjs`, `cdp-core-cli.test.mjs` — copy their `loadCore`/`startStub`/`fakeChild`/`saveEnv` patterns
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `scripts/cdp-core.mjs`: add `ProfileUnusableError`; add `resolveProfileDir(env = process.env)` returning `env.CDP_PROFILE_DIR?.trim() || resolve(RUNTIME_DIR,'browser-profile')`; reduce `devToolsCandidatePaths`; extend `applyPortOverride`; rewrite `getWsUrl`; add profile gate in `launchBrowser` (pass `profile` to `pinPort`→`applyPortOverride`); fix the three strings. Keep `ChromeNotFoundError` exported. `launchBrowser` result already includes `port` and `portFile`; `getWsUrl` reads the ws path from the written port file line 2 after launch.
- `tests/unit/discovery.test.mjs`: rewrite for new behavior (candidates list, attach via stub+pin, stale pin → launchImpl called, foreign profile_dir/adapter_path → launchImpl, foreign CDP_PORT_FILE and non-loopback CDP_HOST → `incompatible_override`).
- `tests/unit/port-override.test.mjs`: rewrite for pin file + `--port`-style rejection.
- `tests/unit/launch.test.mjs`: add exact-args assertion incl. absence of `--enable-automation`; `CDP_PROFILE_DIR` as regular file and as `0o000` dir → `ProfileUnusableError` with `context.dir`.
- `tests/unit/errors.test.mjs`: `ProfileUnusableError` shape.
- `tests/unit/cdp-core-cli.test.mjs`: source scan asserting `Allow debugging` and `click Allow` literals absent from `cdp-core.mjs`.

## 5. Do-not, reasons and exceptions

- Do not touch `render.mjs`, `browser-core.mjs`, docs, or integration tests — other units own them.
- Do not remove `ChromeNotFoundError` or change `probeCdpVersion` signature — external tests reference them.
- Do not add fallback profiles, `--enable-automation`, or personal-profile scanning — locked exclusions.
- Do not weaken or delete a failing test to go green; return a mismatch instead.
- Mismatch path: name the conflicting requirement + evidence + smallest brief correction; the exception is a revised brief from B.

## 6. Ordered steps

1. Write the new unit tests first (discovery rewrite, port-override rewrite, launch additions, errors, cli scan). Run them against unmodified code; paste the failures that demonstrate red (some rewritten tests may already pass or error differently — note which).
2. Edit `cdp-core.mjs` per section 4.
3. Run the changed-test command; iterate to green.
4. Advisory size: ~6 files, under 30 turns.

## 7. Commands

Changed tests: `cd .claude/browser-core && npm test`
Framework check: `AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65 && bun run hooks:parity && bun run contracts:verify` (run from worktree root)

## 8. Done-when, evidence and report

All criteria green with pasted command output; red→green evidence for new tests; pin file shape shown.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
