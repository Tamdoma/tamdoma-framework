# Can the agent launch the debug browser itself, and how does discovery avoid stale port files?

## Question
The live-browser path needs a Chrome-family process started with `--remote-debugging-port`. `browser-policy.ts:70-72,198` blocks every such launch (`chrome-debug-launch`), so the operator must launch by hand. Discovery at `cdp-core.mjs:274` takes the first existing `DevToolsActivePort` file without checking that its port answers, so a stale file from another browser profile wins. A `--port N` pin that probes `/json/version` exists (`browser-core.mjs:283`, `cdp-core.mjs:298`). Admit a standalone loopback-only launch and make discovery liveness-checked, or keep operator-managed launch with `--port` as the documented path.

### Carries
- Operator preference recorded 2026-09-13 in satellite-network-operations/decisions/republish-route.md: operations should be easy to run, even with the agent.
- browser-policy.ts is a hook surface; cdp-core.mjs is browser-core.

## Findings
- (both) `classifyBrowserCommand('google-chrome-stable --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1')` returns `chrome-debug-launch` today. The consumer's local allowance is not on main.
- (both) Admitted form, if chosen: a single Chrome-family command carrying both `--remote-debugging-port=<n>` and `--remote-debugging-address=127.0.0.1`; chained commands and non-loopback addresses stay blocked. Fixture cases in `tests/fixtures/browser-policy/classifier-cases.json`.
- (both) Discovery half: probe each candidate's port with `/json/version` (the probe already exists for `--port`) and skip candidates that do not answer. The two halves are independent leaves.
- (both) Document Linux binary names (`google-chrome-stable`, `chromium`) in the connector subroutine.

## Resolution
Operator 2026-09-13: "5 - allow it. It must use browser-core skill, that's the official way. It can open a completely new window and browse and work there. In the future, I will set up a specific profile that must be open every time. Makes sense? Simple and without complexity?". Mechanism chosen at the door: browser-core gains a `launch` command that starts the Chrome-family binary with `--remote-debugging-port=<n>`, `--remote-debugging-address=127.0.0.1`, `--new-window` and a fixed `--user-data-dir` profile path, then writes the runtime port file the `--port` pin already writes. The policy hook already approves browser-core adapter invocations (`browser-core-adapter` allowance), so no new allowance is added and raw Chrome launches stay blocked. Discovery probes each candidate port file with `/json/version` and skips dead ones. The profile path is one config value so a dedicated operator profile later is a value change. Foreclosed: admitting raw Chrome commands in browser-policy.ts; operator-managed launch.
