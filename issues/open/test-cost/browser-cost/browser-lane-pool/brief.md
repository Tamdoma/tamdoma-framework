# Brief: browser-lane-pool

## What
Lanes that run many site or case jobs reuse a fixed, measured number of browser instances inside the lane through shared-test-browser's isolated capture interface: site-nav, variant-review, emdash-kit (B).

## Why
Fan-out per lane multiplies browsers across concurrent leaf checks. Consumes shared-test-browser's one-browser-per-file launch path, which the pool reuses.

## Blocked by
shared-test-browser: consumes its one-browser-per-file launch path.

## Done-criteria
1. site-nav runs its 10 sites on a fixed in-code pool of browsers, and the lane passes; the report names the chosen value, its normal-path launch count and the measured wall time that justifies more than one (B).
2. variant-review and emdash-kit run on their fixed in-code values and pass; no concurrency input is added (B).
3. The `test_changed` and `cheap` checks pass.
