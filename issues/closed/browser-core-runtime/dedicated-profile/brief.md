# Brief: dedicated-profile

## What
`browser-core.mjs` attaches only to a Chrome instance it launched on the dedicated profile directory (`CDP_PROFILE_DIR` or `<runtime>/browser-profile`), else launches one there. Personal-profile discovery is deleted. Launch needs no approval click and shows no automation infobar. A missing directory is created by Chrome; a locked, corrupt or unreadable directory is an error naming it.

## Why
The adapter scans personal profiles (`cdp-core.mjs:245-278`) and can attach to the operator's own browser. The connector doc claims a per-tab Allow prompt that does not exist on this path (GitHub Tamdoma/tamdoma-framework#13). The operator requires automatic control with no popup.

## Done-criteria
1. `cdp-core.mjs:245-278` personal-profile discovery is deleted; (B) attach metadata is bound to the resolved selected profile and the verified owned browser; a pin from another profile, a stale pin, or an incompatible `CDP_PORT_FILE`/`CDP_HOST` override (`:258,328,364-390`) is rejected, with negative tests for a profile change and a personal-browser port.
2. `launchBrowser` (`cdp-core.mjs:446-520`) keeps `--remote-debugging-port=0 --remote-debugging-address=127.0.0.1 --user-data-dir=<dedicated> --no-first-run --no-default-browser-check` and never passes `--enable-automation`; a unit test asserts the flag set.
3. Locked, corrupt or unreadable profile directory fails with the directory in the error; no throwaway profile is created.
4. `connectors/browser-automation.md:30` and (B) the control-path messages at `cdp-core.mjs:2227` and `:2483` replace the per-tab Allow claim with the measured behavior: no approval dialog on `--remote-debugging-port`, no infobar without `--enable-automation`; enterprise policy disabling remote debugging is an error.
5. Mandatory live test (B): from a clean runtime, a normal control operation with no preceding `launch` starts the dedicated browser automatically (today `getWsUrl` throws ChromeNotFoundError, `cdp-core.mjs:326-353,2460,2473`), then a navigate and a page read complete with zero clicks, recorded with the Chrome version; a second operation reuses the same instance; the personal Chrome, if running, is never touched (its DevTools port list is unchanged).
6. `bun run browser-core:test` passes.
