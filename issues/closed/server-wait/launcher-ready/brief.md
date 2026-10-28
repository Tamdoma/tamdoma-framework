# Brief: launcher-ready

## What

`startLocalEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`) awaits its `bunx astro dev --background` process, which Astro 7.3.3 ends only once the server listens, and fails loudly when it cannot. Every startup wait that follows a launcher call in tests, scripts, live scripts and e2e specs is deleted, the two `startLocalhostEmDash` copies fold into the kit launcher through an optional host value, and the end-offer hub writes its added pages before the server starts instead of polling for them. The change removes far more code than it adds.

## Why

The launcher returns before the server is up, so 16 call sites each re-implemented a "retry until a 3-minute deadline" loop that swallows every error as "not up yet". When a test file stubbed `fetch`, each server test waited out its deadline, and the emdash suite took about 65 minutes instead of 8.5 (framework leaf `config-helper-require`). The loops are clocks measuring something Astro already reports.

## Done-criteria

1. A request sent immediately after `startLocalEmDash` resolves gets an HTTP response from the returned origin, for both the default `127.0.0.1` host and the `localhost` host.
2. A start whose Astro server dies before it listens rejects with an error naming the command, project path, origin, exit code and `<project>/.astro/dev.log`, and afterwards the project holds no `.emdash/wrangler.local.jsonc`.
3. No startup wait remains after a launcher call in the surfaces the design lists: no `pollOrigin`, `waitForOrigin`, `waitFor200` or `startLocalhostEmDash` definition, no startup `waitReady` call and no `pollUntil(origin, () => true)` startup call, and the leaf's diff deletes more lines than it adds.
4. The client-acceptance claim flow and `scripts/spine.ts` run against a `localhost` origin from the kit launcher, with `SITE`, the `EMDASH_SITE_URL` process env entry and the wrangler `vars.EMDASH_SITE_URL` all equal to that origin, and existing `{ localId, port }` callers of `renderLocalWranglerConfig` keep producing the `127.0.0.1` config they produce today.
5. The end-offer hub serves its variant page and both legal pages with status 200 on the first request after start.
6. The kit test-site copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` is byte-identical to the kit launcher.
7. Both Playwright e2e flows that start a server reach their first page under Node, through the specs' `Bun` shim.
