# Brief: liveness-settle

## What
Wait for the apex name to resolve before probing, make the attempt count configurable, remove the dead flag, and share one liveness loop.

## Why
`.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts:13` hardcodes five attempts (about 150 seconds) against a negative-cache TTL of 1800 seconds, and the first probe poisons the resolver cache. Deploy admits a site on DNS delegation but verifies address resolution. `liveness_check_required` is declared in `contracts.ts:22`, `schemas/satellite-network-config.schema.json:581`, both examples and `site-fixture.ts:75`, and read nowhere. The pitch lane duplicates the loop at `deploy-core.ts:247-268`.

## Done-criteria
1. A settle step after the custom-domain binding polls for apex address resolution (DNS lookup, not an HTTP probe) until it resolves or `liveness_settle_timeout_sec` elapses; the HTTP liveness probe runs only after that.
2. `liveness_check_attempts` joins the existing timeout and backoff keys in the config schema and contracts; the default total window is at least 1800 seconds.
3. `liveness_check_required` is removed from contracts, schema, examples and fixture.
4. One `checkLiveness` in `liveness/index.ts` serves satellite and pitch; the duplicate loop is deleted.
5. Failure artifacts distinguish settle timeout, liveness failure and publish failure by halt code in the phase log.
6. Tests cover settle success, settle timeout, configured attempts, and both lanes calling the shared loop.
