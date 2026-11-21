# Final Check of Leaf Corrections: full-suite-load-flakes (Slot C)

## step-commit-quiet-git

none

## suite-load-floors

none

## route-buckets-disposal

1. **Criterion 1 (`[B R1]`) cannot show red at base and green at head as written.**
   - *Committed case branch*: a committed slow-removal case does not exist at base, so `bun run test:emdash-routes` at base never runs it.
   - *Throttled `bun run test:emdash-routes` branch*: (a) base `route-buckets.test.ts` prints no removal time, and (b) `test:emdash-routes` also runs unowned `served-rest-routes.test.ts` and `add-offer-sitemap.test.ts`, both calling `startLocalEmDash` (hitting Astro's 30 s cap under CPU throttle) plus `served-rest-routes.test.ts`'s untimed `afterAll`.
   - *Fix*: either use a committed child-process witness (matching `kit-fixture-dispose`'s `fixture-dispose.test.ts`: old `afterEach` fails at 5 s on a >5 s removal, per-test `finally` passes) plus unthrottled `bun run test:emdash-routes` at head, or throttle `route-buckets.test.ts` alone with removal time measured externally.

## emdash-start-deadline

1. **Criterion 2 (`[B E5]`): `astro dev status` cannot prove a pre-listen hung child was stopped.**
   - In `node_modules/astro/dist/cli/dev/index.js` (`dev()`), `writeLockFile` runs only *after* `await devServer(inlineConfig)` finishes. When the short deadline expires during the 31 s `astro.config.mjs` delay, `.astro/dev.json` has never been written, so `astro dev status` reports "No dev server is running" even if `startLocalEmDash` leaked a live `astro` child (which would keep running and later bind the port).
   - *Fix*: keep a real process check (no surviving process referencing the project path after deadline rejection) instead of relying on `astro dev status` alone.

Other corrections (`ASTRO_DEV_BACKGROUND=1`, optional deadline with `CPUQuota=15%`-measured default, base stderr vs error text, `fixture-dispose.test.ts` guard, `astro dev logs` exclusion) are sound.
