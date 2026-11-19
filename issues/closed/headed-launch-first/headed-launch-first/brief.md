# Brief: headed-launch-first

## What

1. `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`: `blepsis launch --headed` runs exactly once, as the first blepsis command of the invocation. Its `browser_already_running` refusal is the status check. On refusal the invocation halts `PROVIDER_MAPS_READ_FAILED` with the existing occupied-profile repair, and runs no list, no Maps read and no quit. The never-quit rule stays.
2. `.claude/skills/_shared/subroutines/connectors/browser-automation.md` states that any control command that connects to the dedicated browser (`list_tabs`, `open_tab` and every target command) starts it headless when none is running, while `quit`, `stop`, version, self-check and the isolated render commands start none, so a caller that needs headed runs `launch --headed` first. Its launch usage shows `--headed`. Its Typical flow and Drive-a-live-tab steps match that rule. The false claim that blepsis does not auto-spawn Chrome is replaced. The `chrome_not_found` and `invalid_port_file` rows of the error-code table are corrected to what blepsis throws, citing the throw site or its absence. `quit` stays out of `## Canonical Operations`.

## Why

#689: provider sourcing ran `blepsis list_tabs` before `blepsis launch --headed`. With no browser running, `list_tabs` started a hidden browser on the shared profile. The headed launch then refused with `browser_already_running`, and the never-quit rule left no way forward. Two of two runs halted. blepsis's auto-launch is intended and tested. The framework connector doc teaches `list_tabs` as step 1 and claims blepsis never auto-spawns Chrome, which is the opposite of how it behaves.

## Done-criteria

1. The Maps startup sequence in `search-providers.md` runs no blepsis command before `launch --headed`, launches once, and on `browser_already_running` halts with the occupied-profile repair and no list, Maps read or quit, on both a cold profile and an occupied one. The reviewing seat reads the sequence for both profiles and records its reading in the review.
2. Every statement in `browser-automation.md` about when blepsis starts a browser matches blepsis 324776f behavior: a control command that connects to the dedicated browser launches it headless when none is running, and an explicit `launch --headed` starts headed. No line claims blepsis never auto-spawns. The reviewing seat checks each such line against `blepsis:scripts/cdp-core.mjs` `getWsUrl` and `launchBrowser`.
3. The connector doc's canonical operations table still agrees with the browser adapter's canonical operation list, as the existing connector agreement check verifies.
