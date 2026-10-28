# Second final check C: server-wait

One defect, in the [check C 2] correction of item 3. The [check B, check C 1] corrections of item 1 match `cli/server.js` `background` (exit 1 after SIGTERM plus lock removal on timeout, exit 1 on child death) and no defect is found there.

## Item 3: `renderLocalWranglerConfig` has callers the shape does not name

The correction has `renderLocalWranglerConfig` take the origin "instead of hardcoding `http://127.0.0.1:<port>`". Besides the two `startLocalhostEmDash` copies being deleted, two callers pass `{ localId, port }` today and are not in the shape (practitioner, grep 2026-10-27):

- `dev-build-astro/test/emdash-kit/local-dev.test.ts` (unit test of the renderer, `{ localId: "e2e-kit-1", port: 4377 }`)
- `admin-emdash-fleet/test/live-probe.ts` (two calls writing `wrangler.cli.jsonc` and `wrangler.restore-cli.jsonc` for local wrangler d1 work, `{ localId, port }`)

A required origin parameter breaks both. Either the shape lists them for update, or the renderer and launcher take an optional host with `127.0.0.1` as default so every existing `{ localId, port }` call stays valid and only the two localhost callers pass `host: "localhost"`. The optional default is less code and keeps the public shape of a function the kit copies into consumer projects (`local-dev.ts` header).
