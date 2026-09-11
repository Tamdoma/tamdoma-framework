# Seeded Issue

## Observed Behavior

The browser policy hook refuses any Chrome-family launch that carries `--remote-debugging-port`, reporting `chrome-debug-launch`. The CDP control path of the browser connector has exactly one prerequisite: a Chrome instance started with that flag. So the sanctioned live-browser path cannot be set up by the orchestrator at all. The operator had to be asked to launch Chrome by hand, and on a fresh Linux install the documented `google-chrome` binary name did not even exist (`google-chrome-stable` did), so the round trip failed twice before a browser was reachable.

Separately, once a debug-enabled Chromium 152 was running, it never wrote `DevToolsActivePort` into its profile directory, and a stale `DevToolsActivePort` from an earlier Google Chrome run sat in the default Chrome profile. Connector discovery picked the stale file first and reported `connection_refused` on a dead port. The only way to attach was to delete the stale file and hand-write a port file for the live Chromium from the `DevTools listening on` line in its stderr.

Local fix applied in the consumer project: an approved `chrome-cdp-launch` allowance in `browser-policy.ts` that accepts a standalone Chrome-family launch carrying both `--remote-debugging-port=<n>` and `--remote-debugging-address=127.0.0.1`, plus two fixture cases. The chained and non-loopback fixture cases still block.

## Expected Behavior

A loopback-only remote-debugging launch of a Chrome-family binary is the connector's own prerequisite and should be an approved framework browser path, not a violation. Connector discovery should prefer a port file whose port actually answers, or fall back to probing loopback ports declared in the launch, instead of failing on the first stale file it finds.

## Where It Happened

Consumer project, orchestrator session, phase `info-gathering`. Hooks: `browser-policy.ts` through `pretool-bash-astro-init.ts`. Connector: `browser-core` CDP path, `cdp-core.mjs` discovery. Platform: Arch Linux, Chromium 152, Google Chrome running without the flag.

## Reproduction Context

Operator asks the orchestrator to open sites that block headless rendering in a real browser. Orchestrator runs `google-chrome-stable --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1` and is blocked. After the operator launches Chromium by hand, `list_tabs` refuses on the stale port from the other browser's profile. Recurs on every project that needs the live-browser path on a machine where the operator's daily browser is not the debug-enabled one.

## Urgency

Medium. Every live-browser task starts with a manual browser relaunch and a discovery failure. Workaround is the local allowance plus a hand-written port file.

## Recommended Direction

Promote the local `chrome-cdp-launch` allowance into the framework policy. In `cdp-core.mjs` discovery, verify the candidate port answers `/json/version` before using it and skip stale files. Document the Linux binary names (`google-chrome-stable`, `chromium`) in the connector subroutine.

## Grounding Anchors

- `.claude/hooks/infrastructure/browser-policy.ts` — `CHROME_LAUNCH_PATTERN` plus `REMOTE_DEBUGGING_PATTERN` block the launch; new `CHROME_CDP_LAUNCH_PATTERN` allowance added locally at the top of `APPROVED_COMMANDS`
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` — two `chrome-cdp-launch` allowed cases added; existing `chrome-debug-launch` blocked cases unchanged
- `.claude/browser-core/scripts/cdp-core.mjs` — `devToolsCandidatePaths()` returns the first existing file without checking the port is alive
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — documents the CDP prerequisite but not the launch command or Linux binary names
