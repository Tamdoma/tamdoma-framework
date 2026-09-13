# Implementation brief: browser-core-launch

## 1. Goal

Add a `launch` operation to browser-core that starts a detached Chrome-family browser with loopback-only CDP on an ephemeral port and writes the runtime `DevToolsActivePort` file, so every later browser-core command attaches without operator action. Plan decisions D1–D9 in `../plan.md`.

## 2. Acceptance criteria

1. `node .claude/browser-core/scripts/browser-core.mjs launch` exits 0 on a machine with a Chrome-family binary, prints profile path and port, writes `$BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort`.
2. `list_tabs` then `open_tab https://example.com` then `snapshot <target>` work against the launched browser with no other setup.
3. Launched process cmdline carries `--remote-debugging-address=127.0.0.1` and `--user-data-dir=<profile>` (asserted via `/proc/<pid>/cmdline` in the integration test on Linux).
4. No binary found → non-zero exit, `browser_not_installed` error naming the six searched binaries.
5. `bun run hooks:selftest` green; `browser-policy.test.ts` asserts `google-chrome-stable --remote-debugging-port=9222` is blocked; no change to `browser-policy.ts` or `fixtures/browser-policy/`.
6. `browser-core/SKILL.md` and `connectors/browser-automation.md` document `launch`, `CDP_PROFILE_DIR`, `CDP_BROWSER_BINARY`, and the six Linux binary names.

## 3. Read-first list

- `issues/open/browser-cdp-setup/browser-core-launch/plan.md` (D1–D9 are binding)
- `.claude/browser-core/scripts/cdp-core.mjs` — `applyPortOverride` (~line 348), `main()` dispatch, `USAGE`, `PORT_COMMANDS`
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP`, `--port` handling
- `.claude/browser-core/scripts/render.mjs` — `resolveChromeBinary`/`probeExecutableOnPath` (~lines 262–310)
- `.claude/browser-core/tests/unit/{port-override,adapter}.test.mjs`, `tests/integration/render.launch.test.mjs`
- `.claude/hooks/tests/browser-policy.test.ts`
- This skill folder's `ponytail.md`

## 4. Units

- `brief-1.md` — cdp-core launch implementation + adapter entry + unit and integration tests.
- `brief-2.md` — browser-policy inline assertion + both docs.

## 5. Do-not

- No `package.json` script (`browser-core:launch`): adapter form satisfies criterion 1 and package.json is not an owned surface.
- No change to `browser-policy.ts` or `fixtures/browser-policy/*`: criterion 5 forbids it; the assertion goes inline in the test file.
- No `--port launch` support: rejected on both CLIs (D2).
- No raw-Chrome policy allowance, no discovery-order changes, no `stop`-kills-browser feature: foreclosed or out of scope.
- No edits outside the owned surfaces: `cdp-core.mjs`, `browser-core.mjs`, `browser-core/SKILL.md`, `connectors/browser-automation.md`, browser-core tests, `browser-policy.test.ts`.

## 6. Order

brief-1 then brief-2, sequential in this worktree.

## 7. Commands

Configured changed-tests (both workers): `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when

All six acceptance criteria verified with pasted command output; full `bun run hooks:selftest` + `npm test` in `.claude/browser-core` green; live launch verification recorded; code committed on the leaf branch.
