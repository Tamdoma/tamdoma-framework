# Brief: browser-core-launch

## What
Add a `launch` operation to `.claude/browser-core/scripts/browser-core.mjs` and `cdp-core.mjs`. It finds a Chrome-family binary (`google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge`, in that order, or an explicit `CDP_BROWSER_BINARY` env value), starts it detached with `--remote-debugging-port=0`, `--remote-debugging-address=127.0.0.1`, `--new-window`, `--user-data-dir=<profile>` and `about:blank`, reads the `DevTools listening on` line from its stderr, and writes the runtime `DevToolsActivePort` file the `--port` pin already writes (`cdp-core.mjs:348`). The profile path defaults to a `browser-profile` directory under the browser-core runtime directory and is overridable by one config value (`CDP_PROFILE_DIR`). Document the operation in `browser-core/SKILL.md` and in `.claude/skills/_shared/subroutines/connectors/browser-automation.md`, including the Linux binary names. Outcome: an agent runs the browser-core launch command, a new browser window opens, and every later browser-core command attaches to it without operator action.

## Why
The live-browser path needs a Chrome-family process with a debug port. The policy hook blocks every raw launch, so the operator had to start the browser by hand each time. The hook already approves browser-core invocations, so a browser-core launch command needs no policy change and keeps raw launches blocked.

## Operator inputs
None.

## Done-criteria
1. `bun run browser-core:launch` (or the adapter form) exits 0 on a machine with a Chrome-family binary, prints the profile path and port, and writes the runtime `DevToolsActivePort` file.
2. Immediately afterwards `list_tabs` succeeds and shows the new window's tab; `open_tab https://example.com` then `snapshot` return content. The leaf report records the command outputs as the artifact.
3. The launched process carries `--remote-debugging-address=127.0.0.1` and the `--user-data-dir` profile path (asserted from `/proc/<pid>/cmdline` or equivalent in a test).
4. `launch` with no Chrome-family binary present exits non-zero with a `browser_not_installed` error naming the binaries searched.
5. `bun run hooks:selftest` still passes with no change to `browser-policy.ts` or its fixtures; the browser-policy test asserts a raw `google-chrome-stable --remote-debugging-port=9222` command is still blocked.
6. `browser-core/SKILL.md` and `connectors/browser-automation.md` document `launch`, the profile variable and the Linux binary names.
