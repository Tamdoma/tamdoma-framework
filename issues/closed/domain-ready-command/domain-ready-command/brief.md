# Brief: domain-ready-command

## What

One committed command in dev-cf-domain-purchase takes every planned site that is purchased or adoptable but not ready to `domain_ready`: zone lookup, active check, nameserver comparison, terminal purchase log, ledger state and post-purchase validation, for new-mode sites after purchase-domains.ts and for existing-mode adoption. A site whose zone is missing, inactive or not delegated yet halts with its existing code and a rerun finishes it. The route text calls the command.

## Why

After purchase-domains.ts registers domains, per-network.md's five finishing steps have no command, so each run writes and deletes its own script on billed domains and behavior can differ between runs (Tamdoma/tamdoma-framework#728). Existing-mode adoption in the same route has the same gap.

## Done-criteria

1. A new-mode site whose purchase log is `registered` or `zone_ready`, whose zone lookup returns an active zone whose nameservers match public NS resolution, ends with a schema-valid `domain_ready` purchase log with `zone.branch: explicit` that keeps `approval` and `registration_response.attempts`, ledger `current_state: domain_ready`, and a purchase index holding every site's row. Proof: own test with the injected fetcher replaying the committed recorded zones reply and an injected `resolveNs`.
2. A new-mode site whose log is already `domain_ready` and whose state is not ready gets only the ledger write and validation, with no outside call. Proof: own test.
3. An existing-mode site whose zone is active and delegated ends with a `domain_ready` adoption log, ledger `domain.status: configured` and `current_state: domain_ready`. Proof: own test.
4. A site whose zone is absent, not active or not delegated halts `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE` or `CF_ZONE_DELEGATION_MISMATCH` naming the site with its log and state unchanged, the other sites finish, and the run exits `NETWORK_INCOMPLETE` naming it; a rerun after the zone is ready finishes it and makes no outside call for sites already ready. Proof: own test.
5. A held `purchase-domains.lock` refuses `PURCHASE_LOCK_HELD`, and a site whose ledger state cannot move to `domain_ready` refuses `SATELLITE_ILLEGAL_SITE_TRANSITION`, the lock before any outside call and the transition before that site's lookup, with the refused site reported through `NETWORK_INCOMPLETE` while the others finish; the command sends only GET requests to Cloudflare. Proof: own test. [corrected: C 3]
6. per-network.md, per-site.md, adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md and post-purchase.md name the command and match what it records (one check per run and the rerun loop, no zone creation, null TTLs, `configured` for existing mode); the route is complete only when the command's own log reads DONE; every documented launch line of the command carries the skill's `--env-file` flags. Proof: the prose pin in purchase-domains.test.ts and the env-file launch list in check-domains.test.ts, updated by the leaf, in the destination's `checks`. [corrected: B D7, D8, C 1]
