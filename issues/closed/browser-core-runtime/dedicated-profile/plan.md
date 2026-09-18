# Plan: dedicated-profile

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — Discovery collapses to owned surfaces.** `devToolsCandidatePaths()` (`cdp-core.mjs:236-278`) drops every mac/linux/flatpak/Windows personal-profile path. It returns only `process.env.CDP_PORT_FILE` (when set) and `RUNTIME_DIR/DevToolsActivePort`. Personal-profile scanning is deleted, not deprecated.
- **D2 — Pin record.** `applyPortOverride` writes a second file `RUNTIME_DIR/browser-pin.json` (mode `0o600`): `{profile_dir, port, host, adapter_path, ws_path}`. `adapter_path` is `fileURLToPath(import.meta.url)` of `cdp-core.mjs`, so a pin written by a different install is rejected. The runtime `DevToolsActivePort` file stays as today (port + ws path lines) for `--port`/engine compatibility.
- **D3 — `getWsUrl` becomes attach-or-launch.** New signature `getWsUrl(deps = {})` with injectable `launchImpl` (default `launchBrowser`) for tests. Flow: validate env overrides (D4) → read pin → require `pin.profile_dir === resolveProfileDir()` and `pin.adapter_path === <this module>` → require `{profile_dir}/DevToolsActivePort` line 1 to equal `pin.port` (proves the responding browser runs our profile) → `probeCdpVersion(pin.host, pin.port)` → return `ws://{host}:{port}{pin.ws_path}`. Any pin/verify/probe failure launches via `launchImpl` and returns its ws URL. No pin and no port file → launch. `ChromeNotFoundError` is no longer thrown here; the class stays exported (errors.test, render.error-isolation reference it).
- **D4 — Override rejection.** `CDP_PORT_FILE` set to any path other than `RUNTIME_DIR/DevToolsActivePort` throws `BrowserCoreError` `code: 'incompatible_override'` naming the path. `CDP_HOST` set to anything but `127.0.0.1`/`localhost` throws the same code. These are errors, not fallbacks — a foreign port file or off-loopback host can only point at a browser we do not own.
- **D5 — `applyPortOverride(port, profileDir?)`.** With `profileDir` (called from `launchBrowser`): probe, write port file + pin. Without it (`--port` flag path in `cdp-core.mjs:2431` and `browser-core.mjs:412`): after probing, require `{resolveProfileDir()}/DevToolsActivePort` line 1 to equal `port`; mismatch or missing file → `incompatible_override`, nothing written. `--port` can now only pin our own browser.
- **D6 — Profile gate in `launchBrowser`.** Before spawn: `mkdirSync(profile, {recursive:true, mode:0o700})` then `accessSync(profile, R_OK|W_OK|X_OK)`, wrapped so any fs error throws `ProfileUnusableError`. Missing dir is still created (Chrome would anyway). Locked/corrupt/unreadable surfaces as `profile-unusable` naming the dir; a Chrome-side failure after spawn keeps `browser_launch_failed` which already carries `profile` in context. Flag set unchanged: `--remote-debugging-port=0 --remote-debugging-address=127.0.0.1 --new-window --user-data-dir=<profile> --no-first-run --no-default-browser-check about:blank`; `--enable-automation` is never added.
- **D7 — New `ProfileUnusableError extends BrowserCoreError`**, `code: 'profile-unusable'`, `retryable: false`, message and `context.dir` name the directory, `context.reason` carries the fs error.
- **D8 — Message and doc corrections** (measured behavior: no approval dialog on `--remote-debugging-port`, no infobar without `--enable-automation`; enterprise policy disabling remote debugging is an error):
  - `cdp-core.mjs:12` header comment (daemon exists for session reuse, not an Allow modal)
  - `cdp-core.mjs:2227` `daemon_start_failed` message — drop "did you click Allow in Chrome?"
  - `cdp-core.mjs:2483` `open` note — drop the per-tab approval claim
  - `browser-core.mjs:303` `runEngine` comment — drop the Allow-modal reference
  - `SKILL.md:113-114` — `CDP_PORT_FILE`/`--port` descriptions lose "checked before all profile paths" and state the owned-browser restriction
  - `_shared/subroutines/connectors/browser-automation.md:30` prerequisites bullet — replace the "Allow debugging?" sentence with the measured behavior
- **D9 — Auto-launch coverage.** `list` (`:2460`), `open` (`:2473`), and daemon attach (`:1899`) all route through `getWsUrl`, so each auto-launches on a clean runtime. Target-bound commands still need `pages.json` from a prior `list`/`open` — unchanged.
- **D10 — Test plan** (node:test, existing patterns: `loadCore` cache-busted import, `startStub` http server, `fakeChild`):
  - `tests/unit/launch.test.mjs`: assert exact spawn arg list including absence of `--enable-automation`; `CDP_PROFILE_DIR` pointing at a regular file and at a `0o000` dir → `ProfileUnusableError` with `context.dir`.
  - `tests/unit/discovery.test.mjs`: rewrite — candidates contain no `$HOME`-rooted personal paths; attach succeeds via stub + pin; stale pin (dead port) → `launchImpl` invoked; pin with foreign `profile_dir`/`adapter_path` → `launchImpl`; foreign `CDP_PORT_FILE` and non-loopback `CDP_HOST` → `incompatible_override`.
  - `tests/unit/port-override.test.mjs`: rewrite — pin file written with all fields; `--port`-style call without `profileDir` rejected when profile port file disagrees.
  - `tests/unit/errors.test.mjs`: `ProfileUnusableError` shape.
  - `tests/unit/cdp-core-cli.test.mjs`: source scan asserting `Allow debugging`/`click Allow` literals are gone from `cdp-core.mjs`.
  - `tests/integration/launch.test.mjs`: extend — pin file exists after launch; new skipped-without-binary case: clean runtime, `list` with no prior `launch` auto-starts the browser.

## Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — :128-140 `ChromeNotFoundError`, :236-278 `devToolsCandidatePaths`, :326-353 `getWsUrl`, :358-390 `applyPortOverride`, :446-530 `launchBrowser`, :1899 daemon `getWsUrl`, :2227 daemon error, :2360-2370 USAGE, :2431 `--port`, :2460-2485 `list`/`open`
- `.claude/browser-core/scripts/browser-core.mjs` — :36 import, :303 `runEngine` comment, :369-412 `--port`
- `.claude/browser-core/tests/unit/{discovery,port-override,launch,errors,cdp-core-cli}.test.mjs`
- `.claude/browser-core/tests/integration/launch.test.mjs`
- `.claude/browser-core/SKILL.md` :12, :22, :46, :113-119
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` :28-34
- `learnings/LESSONS.md` — leaf artifacts live in the authoritative checkout's `issues/` tree, not the worktree

## Interfaces

- `CDP_PROFILE_DIR` env override; default `resolve(RUNTIME_DIR, 'browser-profile')` via new `resolveProfileDir(env?)`.
- Pin record `{profile_dir, port, host, adapter_path, ws_path}` at `RUNTIME_DIR/browser-pin.json`.
- `ProfileUnusableError` → `{code: 'profile-unusable', dir}`; override rejection → `{code: 'incompatible_override'}`.
- `getWsUrl(deps?: {launchImpl?})`, `applyPortOverride(port, profileDir?)`.

## Ordered checklist

1. `cdp-core.mjs` — `ProfileUnusableError`, `resolveProfileDir`, reduced `devToolsCandidatePaths`, pin write in `applyPortOverride`, override validation, `getWsUrl` attach-or-launch → criteria 1, 5
2. `cdp-core.mjs` — `launchBrowser` profile gate → criterion 3
3. `cdp-core.mjs` + `browser-core.mjs` — message/comment replacements → criterion 4
4. `SKILL.md`, `browser-automation.md` — doc corrections → criterion 4
5. Unit tests per D10 → criteria 1, 2, 3
6. Integration test extension → criterion 5 (automated half)
7. Manual live run → criterion 5
8. `bun run browser-core:test` → criterion 6

## Verification

- `bun run browser-core:test` green.
- Live run (manual, recorded with Chrome version): fresh `BROWSER_CORE_RUNTIME_DIR`, no `launch` → `node browser-core.mjs list_tabs` auto-starts the dedicated browser → `open_tab` + `navigate` + `snapshot` complete with zero clicks → second op reuses the instance → personal Chrome's `/json/version` list unchanged if running.

## Notes for review

- N1: design names a `.claude/docs/browser-default.md` "prerequisites paragraph" — the file has none and no Allow claim. No edit planned there.
- N2: design names the `dev-cf-workers-setup` connector copy — it is a 15-line routing doc without the Allow claim. Only the `_shared` copy is edited.
- N3: brief cites `cdp-core.mjs:245-278` for personal-profile discovery; the live span is `devToolsCandidatePaths` at :236-278. Same surface.
- N4: `ChromeNotFoundError` becomes unreachable from `getWsUrl`; kept exported for API/test compatibility.

## Open limitation

A foreign Chrome manually launched with `--user-data-dir` pointed at our dedicated profile would pass pin verification; the profile dir is agent-owned by convention and this is accepted. Enterprise policy disabling remote debugging surfaces as `browser_launch_failed`/`port_unreachable`, not a dedicated code.

## Dependencies

None. Independent of `in-repo-adapter`; whichever lands second rebases.
