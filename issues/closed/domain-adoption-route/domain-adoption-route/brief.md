# Brief: domain-adoption-route

## What
Add an adoption route to dev-cf-domain-purchase that verifies an existing zone and emits the same downstream artifacts as registration.

## Why
The phase can only register new names; `prep/check-availability.md` reports an owned name as unregistrable, so every operator-supplied domain fails before any step could accept it. `purchase-log.schema.json:26` `slug_type: operator-supplied` and `ledger.schema.json:387-391` `domain.mode: existing` are specified and unreachable.

## Done-criteria
1. The network config declares per site either a generated slug or `domain: {mode: existing, name}`; `phases/per-site.md` routes existing-mode sites to a new `prep/adopt-existing-zone.md` backed by `domain-purchase-core.ts`.
2. Adoption verifies through `cf-zone-resolve` that the zone exists in the assigned account, is active and resolves to its delegated nameservers; any failure halts with a named code. No spend gate runs.
3. Adoption writes the purchase log with `slug_type: operator-supplied`, the ledger domain record with `mode: existing`, and the same propagation record the registration path writes, then advances the site through `writeSiteState` (state-authority leaf) to `domain_ready`.
4. Fixtures: an existing active zone adopts; a zone in another account halts; a missing zone halts.
