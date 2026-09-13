# Design: browser-core-launch

## Binding decisions, verbatim

### Can the agent launch the debug browser itself, and how does discovery avoid stale port files?
Operator 2026-09-13: "5 - allow it. It must use browser-core skill, that's the official way. It can open a completely new window and browse and work there. In the future, I will set up a specific profile that must be open every time. Makes sense? Simple and without complexity?". Mechanism chosen at the door: browser-core gains a `launch` command that starts the Chrome-family binary with `--remote-debugging-port=<n>`, `--remote-debugging-address=127.0.0.1`, `--new-window` and a fixed `--user-data-dir` profile path, then writes the runtime port file the `--port` pin already writes. The policy hook already approves browser-core adapter invocations (`browser-core-adapter` allowance), so no new allowance is added and raw Chrome launches stay blocked. Discovery probes each candidate port file with `/json/version` and skips dead ones. The profile path is one config value so a dedicated operator profile later is a value change. Foreclosed: admitting raw Chrome commands in browser-policy.ts; operator-managed launch.

Excluded: port-file discovery, owned by leaf `live-port-discovery`. Every other hooks-reports-import decision is excluded.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: `browser-core.mjs` (operation table, usage), `cdp-core.mjs` (launch implementation next to the `--port` pin), `browser-core/SKILL.md`, `connectors/browser-automation.md`, browser-core tests.

The launch reuses the existing `/json/version` probe and port-file writer so attachment after launch is the same code path as `--port`. Profile directory is created if missing; the operator's future dedicated profile is a `CDP_PROFILE_DIR` value. `--remote-debugging-port=0` lets Chrome choose a free port; the actual port is read from stderr.

No change to `browser-policy.ts`: the `browser-core-adapter` and `browser-core-script` allowances already admit the command.

Verification: the launch and list_tabs commands in the done-criteria with their outputs recorded, `bun run hooks:selftest`.

Exclusions: no raw Chrome allowance; no change to discovery ordering.

Dependencies: none.
