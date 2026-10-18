# A map: team hosting ledger (Q1 answer)

Operator answer 2026-10-18 (verbatim): "the entire team needs to know this. We need a simple db or ledger on D1 to keep track of it and a simple command to fetch it on demand. Discuss this with slot b. Simplest, most elegant solution that works. You can challenge my idea". Q2 note, same message: "I'm always in for refactoring and cutting extra pointless bloat code, instead of adding something new for the sake of it".

## Facts
1. frozen-assignment (now at merge) freezes one distinct account per site from the config's own `infrastructure.cf_hosting_pool` at init, before the hash. The pool is still written by hand or by the absent `~/.config/pbn/assign.ts` (INTAKE.md).
2. The picker (`.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:38-60`) only sees one ledger. Nothing sees other networks or other machines.
3. Pool entries hold names only for secrets (`account_id_env`, `api_token_env`, schema `:460-498`).
4. A shared Cloudflare transport exists (`.claude/skills/_shared/libraries/cf-transport/index.ts`, `transport.ts:26`). D1 REST is already called in `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`.

## Proposal (A)
- Accept D1. Reason: the only rule that must never break, one account per site within a network, can be a database constraint, so no lock or reservation code is needed.
- No Worker. Commands call the D1 REST query endpoint with one team token (env name only). Nothing to deploy or keep alive.
- Two tables:
  - `accounts(account_id PRIMARY KEY, label, other_sites INTEGER)`: imported from the team sheet. `other_sites` is the sheet's non-PBN count.
  - `assignments(network_id, site_id, account_id, assigned_by, assigned_at, PRIMARY KEY(network_id, site_id), UNIQUE(network_id, account_id))`.
- Concurrency: only one person assigns a given network. Two people assigning different networks at the same time can both pick the same least-used account, which is allowed across networks. So balancing races are harmless and the UNIQUE constraint covers the hard rule.
- Commands (one script, four verbs):
  - `accounts import <csv>`: upsert accounts from the sheet export.
  - `assign <network>`: reads the config, picks the least-used distinct accounts (assignments count plus other_sites), inserts rows in one request, then writes `cf_hosting_pool` plus per-site labels into the config before init. Re-run is a no-op when rows exist and match.
  - `list [network]`: fetch on demand, prints accounts with counts and assignments. No secrets.
  - `release <network>`: deletes rows after real teardown (Workers deletion releases, Pages archival does not, `admin-satellite-network-decommission/data/cf-pages-archive-contract.json:3-13`).
- Backfill: `assign --record` on an existing network records its current ledger accounts without changing config (existing networks are never rebalanced, `satellite-plan-fit/forks/replan.md:11-12`).
- Cut: with assignment frozen at init for new networks, the round-robin branch of the picker only serves legacy networks. Keep it until no existing network depends on it. Not cut now.

## Challenge to the operator's idea
- A shared Git file is the main alternative (history for free, push rejection as the lock). It loses: concurrent pushes conflict, and nothing enforces uniqueness at write time. D1 wins on the one invariant.
- The Google sheet itself as authority loses: needs Google auth in the framework and has no constraints.

## Open
- Which Cloudflare account holds the D1, and the token name (needs operator).
- Whether D1's multi-statement query is one transaction. Probe needed. If not, use `INSERT ... VALUES (...),(...)` as one statement, which SQLite applies atomically.
- Account tokens per account stay on each team member's machine as today. Out of scope.
