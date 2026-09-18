# Intake: browser-core-runtime

## Scope
Destination: the sanctioned browser path attaches to a live CDP browser or launches its dedicated-profile browser without operator repair, the adapter the framework runs is the one the framework ships, and the Bash policy judges the executed program rather than command text. One completion owner: #13.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#13
- Operator: 2026-09-18 session, /chart-issues "New issues pulled. We need to consolidate, find the best and most elegant solutions and fix everything if it's really systemic. Use slot B as well."

## Source: Tamdoma/tamdoma-framework#13
# browser-core: stale CDP endpoint never revalidated, no launch fallback, and path policy matches on command text

Source: Tamdoma/tamdoma-framework#13
URL: https://github.com/Tamdoma/tamdoma-framework/issues/13

Unverified intake.

## Observation
Four related problems hit while trying to drive a local preview page through the sanctioned browser path.

1. **Stale endpoint is never revalidated.** The adapter's `list_tabs` kept failing with `connection_refused` against `ws://127.0.0.1:9223/devtools/browser/8ea861d1-e6db-449e-9032-6a2ba4c4bfc1`. A live Chrome (Chrome/153.0.8010.47) was running and answering on the same port `9223`, but with a different browser UUID (`017ffd5f-ba39-418d-ab87-73ac5a6ae0f0`). The stale UUID survived every correction attempted: rewriting `~/.tamdoma/browser-core/browser-profiles/debug/DevToolsActivePort` with the live `webSocketDebuggerUrl`, deleting `runtime/pages.json`, removing runtime sockets, and killing the adapter's processes. A grep of the home directory could not locate the stale UUID in any file, so the resolved endpoint appears to come from somewhere other than the port file an operator can correct. There is no self-heal and no documented recovery path: on `connection_refused` the adapter should re-probe `/json/version` on the resolved port and adopt the live `webSocketDebuggerUrl` instead of failing on a cached one.

2. **No `launch` in the installed build.** The connector `connectors/browser-automation` (version 3.1.0) documents a `launch` operation as the "easiest posture" prerequisite. Running the adapter with `launch` printed the adapter help text and then the same `connection_refused` error, so the installed payload predates the documented operation. The doc and the shipped adapter are out of sync, leaving no sanctioned way to get a debuggable browser up.

3. **Path policy keys on how the path is spelled.** Invoking the adapter with a literal tilde-prefixed path was blocked by the pretool hook with `[tamdoma][BLOCK][browser-path-policy] ... violationKind=raw-browser-core`. The same command with the script path assigned to a shell variable first was allowed and ran. The distinction is the literal spelling in the command text, not the behavior. Meanwhile the `claude-in-chrome` MCP tools stayed callable and only emitted a WARN, so the blocked path and the permitted path are inconsistent.

4. **The policy blocks writing about itself.** Filing this very issue through `gh issue create` with a heredoc body was blocked, because the issue text quotes the tilde-prefixed adapter path. Prose that merely mentions the path is not browser work, so matching on raw command text catches documentation and bug reports as false positives.

Reported desired behavior, in the reporter's words: browser-core should be the only way to use browser automation; it should allow use on the default open browser; and if that doesn't exist, then start a new browser with the existing profile.

## Location
Framework repo Tamdoma/tamdoma-framework. Surfaces: `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (v3.1.0), the installed browser-core adapter script under the global skills root, the browser path policy in `.claude/hooks/infrastructure/browser-policy.ts`, and `.claude/docs/browser-default.md`. Observed on consumer project d-r-maintenance-office-cleaning while verifying a contact form served by a local Astro preview server.

## Reproduction
Observed once, reproducible for the duration of the session on this machine.
1. Have a previously-used `DevToolsActivePort` in the browser-core debug profile pointing at a browser UUID that no longer exists.
2. Start Chrome with `--remote-debugging-port=9223` against that same profile so a live browser answers on the port with a new UUID.
3. Run the adapter's `list_tabs`. It fails with `connection_refused` naming the dead UUID, even after the port file is corrected and caches, sockets and daemons are cleared.
4. Run the adapter's `launch`. Help text is printed instead of a browser being launched.
5. Run the same `list_tabs` spelled with a literal tilde-prefixed script path. The pretool hook blocks it as `raw-browser-core`.
6. Try to file a bug report whose body quotes that path. The `gh issue create` call is blocked by the same rule.

## Expected behavior
browser-core resolves a working endpoint or explains precisely why it cannot. On `connection_refused` it re-probes `/json/version` on the resolved port and adopts the live `webSocketDebuggerUrl` rather than reusing a cached UUID. It attaches to the operator's already-open default browser when one exposes CDP, and when none does it launches one against the existing profile, so a single entrypoint covers both cases without operator intervention. The documented `launch` operation exists in the installed payload, or the connector doc matches what actually ships. The path policy keys on the resolved script identity rather than on how the path is spelled, and does not fire on command text that only quotes a path.

## Urgency
Blocking for agent-driven browser verification on this machine. Workarounds attempted and failed: manual port-file repair, cache and socket deletion, adapter process kill, and the variable-assignment spelling (which passed the hook but hit the same stale endpoint). No working workaround found; a contact-form change was left unverified in a real browser as a result.

## Agent findings
See ../skill-fork-lifecycle/slots/map-merged.md (#13 section). Verified: installed ~/.claude/skills/browser-core payload (Jul 22 / Sep 8) predates dd6670f2d and e8a5925c7; HEAD getWsUrl cdp-core.mjs:326-353 probes /json/version but returns the port-file path at :348, so a stale UUID survives even at HEAD; browser-policy.ts:57 allow is anchored while :63 raw block scans full command text including heredocs; Chrome 136+ ignores remote-debugging switches on the default user-data-dir (developer.chrome.com/blog/remote-debugging-port, read 2026-09-18).
