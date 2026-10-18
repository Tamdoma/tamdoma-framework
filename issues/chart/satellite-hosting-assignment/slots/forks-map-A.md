# Slot A: blind fork map, satellite-hosting-assignment

## Facts
- The operator's improvised scripts are not on this machine (`~/.config/pbn` absent, 2026-10-18). The intake text is the only record of them.
- The pool is config input: `infrastructure.cf_hosting_pool` entries hold label, account_id and env names only (`dev-cf-pages-deploy/scripts/libraries/contracts.ts:3-8`). Tokens resolve from env by name (`scripts/libraries/env-resolver.ts:5-9`).
- The picker assigns at deploy time, least-used within this network's own ledger (`subroutines/prep/pick-hosting-account/index.ts:38-62`). Each site gets a distinct account only when the pool has at least as many distinct accounts as sites. Nothing checks that.
- init hashes the whole config into the ledger (`arch-plan-satellite-network/scripts/init.ts:105,153`) and plan refuses a changed hash (`network-plan.ts:604-616`). So the pool must be final before init.
- Each client repo already has an account index with env names only: `.spec/shared/infrastructure/deploy-accounts.yaml`, validated by `.claude/hooks/validation/validate-deploy-accounts.ts`.

## Systems view
- The balancing loop "no two sites in one network share an account" has no sensor. The rule lives only in the operator's head and the improvised script. The target is checkable from the config alone: distinct account ids, pool size at least the site count under round_robin, overrides not colliding.
- The cross-network "least used" preference needs usage. A scan of `~/Work` ledgers sees one machine only. The team sheet and Cloudflare itself are the real stock. A local scan is the wrong sensor for a team.

## Forks
- Q1 invariant: enforce at init config validation, before the hash. Halt names the colliding sites or the shortfall. Small, local, no inventory. (A)
- Q2 who picks the pool: (a) the operator writes it, helped by a framework script that reads an account list and proposes distinct least-used accounts; (b) the framework owns a cross-network inventory with reservations. (a) is smaller. (b) needs a shared store the team can see, which the framework does not have.
- Q3 usage source for least-used: per-account Cloudflare listing of Pages projects and Workers scripts (authoritative, cross-machine, needs each account's token and a read grant) vs local ledger scan (one machine).
- Q4 hash ordering: keep the pool inside the hash. Excluding it would let a pool change slip past plan, which is the drift the hash exists to stop.
- Q5 release: decommission stage 2 deletes the hosting (`admin-satellite-network-decommission/SKILL.md:7`), so live Cloudflare usage releases itself. A reservation file would need its own release step.

## Split
- L1 local now: init validation of the within-network invariant, plus picker halt when round_robin would reuse an account. Fixtures only.
- L2 held: pool proposal script reading the account list and live Cloudflare usage. Needs operator answers (where the account list lives, the team sheet) and a read-only grant across accounts.

## Pitfalls
- Storing tokens in the inventory. Keep names only, as deploy-accounts.yaml does.
- Halting existing networks that already share accounts. The init check runs on fresh ledgers only, and an existing ledger gets a report, not a halt.
