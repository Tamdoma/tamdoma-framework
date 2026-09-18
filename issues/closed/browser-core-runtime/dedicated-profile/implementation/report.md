# Implementation report: dedicated-profile

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Head: `acf6fb15b` on `dedicated-profile`

## Changed files and reasons

- `.claude/browser-core/scripts/cdp-core.mjs` — D1-D7, D9: `ProfileUnusableError`, `resolveProfileDir`, `devToolsCandidatePaths` reduced to owned surfaces, `applyPortOverride` writes `browser-pin.json` and verifies profile port file when `profileDir` omitted, `getWsUrl` rewritten as attach-or-launch with override validation, `launchBrowser` profile gate, three stale Allow strings fixed (:12, :2227, :2483).
- `.claude/browser-core/scripts/browser-core.mjs` — `runEngine` comment no longer references the Allow modal.
- `.claude/browser-core/SKILL.md` — `CDP_PORT_FILE`/`--port` docs state dedicated-profile binding and `incompatible_override`.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — prerequisites bullet states measured behavior (no approval dialog, no infobar, enterprise policy is an error).
- `tests/unit/discovery.test.mjs`, `port-override.test.mjs` — rewritten for pin/attach-or-launch/override contract.
- `tests/unit/launch.test.mjs` — exact flag set incl. no `--enable-automation`, `ProfileUnusableError` on file/0o000 profile dir.
- `tests/unit/errors.test.mjs` — `ProfileUnusableError` shape.
- `tests/unit/cdp-core-cli.test.mjs` — source scan: no `Allow debugging`/`click Allow` literals.
- `tests/integration/launch.test.mjs` — pin file assertion; auto-launch `list` on clean runtime.
- `tests/integration/port-flag.test.mjs` — foreign `--port`/`CDP_PORT_FILE` rejected; dedicated `--port` works.

## Commands run

- `cd .claude/browser-core && npm test` → **169 pass, 0 fail, 2 skipped** (parity fixtures absent)
- `cd .claude/browser-core && npm run test:integration` → 13 pass, 0 fail
- `AKROGON_BASE=3f7b9b6e… bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → ok (pre-existing test-audit warnings only)
- `bun run hooks:selftest` → 1441 pass, 0 fail
- Red→green evidence: new unit tests failed against unmodified code (12 discovery, 5 port-override, 5 launch/errors/cli), then passed after the change.

## Live run (done-criterion 5)

Chrome: `Google Chrome 153.0.8010.47` (`google-chrome-stable`).

Fresh `BROWSER_CORE_RUNTIME_DIR=/tmp/bc-live-gi4F8k`, no `launch`:
- `browser-core.mjs list_tabs` → auto-started dedicated browser, printed `7241DFA1 about:blank`; pin written `{"profile_dir":"…/browser-profile","port":46571,"host":"127.0.0.1","ws_path":"/devtools/browser/26f6de9f-…"}`.
- `open_tab` → `7217C02E`; `navigate 7217C02E https://example.com` → navigated; `snapshot` → Example Domain a11y tree. Zero clicks.
- Second `list_tabs` → same port 46571, same ws_path — instance reused.
- Personal Chrome (pid 58514, no debug flag) and unrelated debug browser on :9223 unchanged before/after.
- Launched browser group-killed, temp runtime removed.

## Known limitations

- Foreign Chrome manually pointed at the dedicated profile dir would pass pin verification (accepted in plan).
- Enterprise policy disabling remote debugging surfaces as `browser_launch_failed`/`port_unreachable`, not a dedicated code.
- Chrome only writes `DevToolsActivePort` in the profile dir for `--remote-debugging-port=0`, not explicit ports — positive `--port` test uses a port-0 launch.

## Unverified criteria

None. All six done-criteria verified; criterion 5 by the live run above.
