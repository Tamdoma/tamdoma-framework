# Final check C: server-wait

Two defects.

## 1. Items 1 and 2 contradict each other on cleanup after a failed start

Item 1 says that after the launcher throws, "the caller's existing cleanup still runs". Item 2 deletes "the try/catch around it in `launchHub`". Both cannot hold.

Today a startup failure surfaces inside the poll, after the caller holds the handle, so the existing cleanup is reachable: `helpers/offer-hub.ts` `launchHub` defines `stop` (server stop plus `rm(prepared.root)`) and calls it in the catch around `pollOrigin`; `helpers/content-fixture.ts` `setupContentFixture` has its `cleanupOnFail` (removes the scratch root) in the same position; `scripts/fill-local.ts`, `export.ts`, `crawl-compare.ts`, `gate-script-execution.ts` and the test files run `server.stop()` in a `finally` that also removes `.emdash/wrangler.local.jsonc`. After the change the failure throws from `startLocalEmDash` before any handle exists, so none of that code runs: the offer-hub and content-fixture scratch roots leak on a failed start, and in the production scripts the config file the launcher wrote into the real project stays behind (practitioner, code read 2026-10-27).

Fix inside the shape, no new code path: the launcher removes the config file it wrote before it throws (it already owns that file in `stop`), and in `launchHub` and `setupContentFixture` the catch moves to wrap the launcher call instead of being deleted, keeping only the `rm` of the root (no server to stop: on exit 1 Astro has already killed the child and removed the lock, `cli/server.js` `background`, read 2026-10-27).

## 2. Item 3 drops an env var both localhost copies set

Both `startLocalhostEmDash` copies (`client-acceptance.test.ts`, `scripts/spine.ts`) spawn with `EMDASH_SITE_URL: origin` in the process env as well as `SITE`, and override `cfg.vars.EMDASH_SITE_URL`. The kit launcher sets only `SITE` in env and takes `vars.EMDASH_SITE_URL` from `renderLocalWranglerConfig`, which hardcodes `http://127.0.0.1:${port}` (practitioner, code read 2026-10-27). Item 3 names the RP ID and `EMDASH_SITE_URL` var but not the env entry. The unified launcher must either carry the env entry for the localhost case or the leaf must show nothing reads it (`spine.ts` comment: "WebAuthn refuses an IP address as RP ID"). Otherwise the client-acceptance claim flow can change behavior with no test naming why.
