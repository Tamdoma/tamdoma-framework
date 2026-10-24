# Hosting assignment

## Question
Q1: How does a new network get one distinct Cloudflare account per site before the config hash, and who owns the cross-network inventory?
- Freeze a distinct site-to-account mapping from the config's own pool at foundation-init, and hold the cross-network inventory for the operator's authority answer (A).
- Build the full allocation lifecycle now: inventory, locked reservations, frozen assignment, decommission release (B, conceded).

### Carries
- Locks: [satellite-plan-fit replan](../../satellite-plan-fit/forks/replan.md) lines 11-12 (no silent rewrite of existing networks). [satellite-current drip-inputs](../../satellite-current/forks/drip-inputs.md) lines 16-18 (canonical path and hash).

## Findings
- The improvised `~/.config/pbn` scripts are absent on this machine. Their behavior is intake assertion only (A,B).
- The picker counts labels in one ledger and permits reuse. Its ten-site test expects five sites per account (`dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:38-60`, `test/subroutines/prep/pick-hosting-account.test.ts:52-75`) (A,B).
- Purchase approval simulates the picker and deploy picks again (`dev-cf-domain-purchase/libraries/purchase-approval.ts:87-112`, `dev-cf-pages-deploy/scripts/deploy-core.ts:150-163`) (B).
- init and plan hash the whole config (`arch-plan-satellite-network/scripts/init.ts:89-107,150-154`, `network-plan.ts:602-615`) (A,B).

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R1-R2.

- Invariant: within one network every site has a distinct full Cloudflare account ID. Labels alone do not count. (A,B)
- Local leaf frozen-assignment: on a fresh ledger only, init (foundation-init) gives every site without one a sticky `per_site_overrides[].overrides.cf_hosting_label` from the config's own pool, distinct by account ID, in stable config order, written atomically before the hash. A pool too small halts with no write. init's fresh-ledger validation rejects duplicate account IDs and uncovered sites, so a direct init run enforces the same rule. Purchase and deploy read the frozen labels through the existing sticky path (`index.ts:31-52`). (A; B D3)
- Existing networks: the existing-ledger path (`init.ts:102-118`) is unchanged, keeps its hash checks and is not rebalanced. The picker keeps its round-robin behavior for them. Legacy collisions are reported, not halted. (B R1)
- Held: cross-network inventory, least-used balancing, reservations and decommission release wait on the operator's answer to one question: is allocation run from one machine, or by several team members at once? Also needed: the sheet export shape and the improvised scripts. Live Cloudflare listings are occupancy observations to reconcile with a reservation authority, not the authority itself. A proposal-only snapshot without reservations is advisory and makes no concurrent-balancing claim. Release follows real teardown evidence: Workers deletion releases, Pages archival does not (`admin-satellite-network-decommission/data/cf-pages-archive-contract.json:3-13`). (B D2, D4, D5, R2)
- Tokens: names only in config and any inventory. The existing `readSecret` and resolver path stays (`_shared/libraries/secret-env/index.ts:35-54`). (A,B)

Rejected: excluding the pool from the hash (lets account changes slip past plan, A,B). A blanket picker halt on reuse (breaks existing networks, B R1). A state-home reservation store before the authority answer (a second local authority a team answer would replace, A; B conceded). A local `~/Work` ledger scan as usage authority (one machine, A,B).

### Operator answer 2026-10-18, held question
Verbatim: "the entire team needs to know this. We need a simple db or ledger on D1 to keep track of it and a simple command to fetch it on demand. Discuss this with slot b. Simplest, most elegant solution that works. You can challenge my idea". Later the same day: "Q1 one". Read as team/D1, because the explicit answer names the team and D1, and the short reply was a compressed confirmation (A, to confirm with the operator). D1 account: "tamdoma-primary. But only if thats the best solution".

Details are A's pick in autopilot (not an operator answer), from [ledger-merged](../slots/ledger-merged.md) items 1-23 with B's [rebuttal](../slots/ledger-rebuttal-B.md) adopted:
- One D1 database, REST `/query` through `_shared/libraries/cf-transport`. No Worker. Challenge result: a Git file and the sheet lose on write-time uniqueness. (A,B)
- Two tables, `accounts` and `assignments`, with a partial unique index on `(network_key, account_id) WHERE legacy = 0`, `CHECK (legacy IN (0,1))` and explicit NOT NULL keys. (A trims; B R2)
- Assign selects least-used inside SQL in the same batch. Shortage and a second request for the same network fail on NOT NULL and roll back. Retry returns stored rows only when they match. (A,B; B R1)
- Assign runs inside fresh foundation-init and replaces frozen-assignment's selection loop. Purchase approval's simulated picker is cut for labelled networks. Legacy round-robin stays. (A,B)
- Release marks rows, never deletes. Import records labelled legacy sites as legacy and disables accounts serving unlabelled ones until the operator re-enables them. (A,B; B R3)
- Tokens stay out of D1. (A,B)
- Account: tamdoma-primary holds the database only if it has no other D1 data the team token should not reach, because a D1 Edit token covers every D1 database in its account. Pending one operator yes/no.

## Proof records

### P1-P2, 2026-10-18T11:03:45Z, operator approval 2026-10-18 ("done, go ahead")
- Command: `bun --env-file=<framework>/.env issues/chart/satellite-hosting-assignment/slots/ledger-p1-p2-probe.ts` (D1 REST: create, `/query` single and `batch`, delete, absence read).
- Identity: `TAMDOMA_LEDGER_CF_ACCOUNT_ID` and `TAMDOMA_LEDGER_D1_TOKEN` (framework `.env`), the operator's new ledger-only account with a D1 Edit token. Account name not read back, because the token holds D1 permission only.
- Target: throwaway D1 `probe-20261018-ledger`, uuid 04905ee7-1545-4bc7-95a9-f0c2cd69ef03.
- Result:
  - P1a: a `batch` of a valid insert then a duplicate returned 400 code 7500 UNIQUE, and 0 rows remained. The batch is atomic.
  - P2: a two-insert batch returned per-statement `success` and `meta.changes` 1 each. A parameterized read returned both rows.
  - P1b: the `CASE WHEN EXISTS ... THEN NULL` guard on an existing network failed NOT NULL (400, 7500) and rolled back the whole batch (rows stayed 2).
  - P1c: the same guard on a fresh network inserted both rows (4).
- Cleanup: DELETE 200, then authenticated GET 404 code 7404.
- Limits: proves REST `/query` batch atomicity and the guard on this account. Retry, producer-to-reader, import and release (B P2-P5) stay leaf criteria. The 100-bound-parameter limit was not exercised.

### Operator answers 2026-10-19, sheet and permanent database
Verbatim: "f1  this is okay, let it go. f2 - this is for the satellite networks only | q1 yes, q2 a, q3a".
- Sheet: `/home/ivan/Downloads/accounts.csv`, columns `account_id, account_name, website, network_label, status`, 80 rows, 19 accounts, 8 networks with 10 sites each, every row active, no token column. One account holds two sites of `fredericksburg-hvac-2026-q3`: recorded as it is, not fixed (F1, Q3 a).
- The sheet lists satellite network sites only, and the accounts host no other client sites (F2, Q2 a). So `other_sites` is 0 for every account, and the sheet rows are the legacy usage.
- Q1 yes: create the permanent ledger and load the sheet into it.

A's pick in autopilot (not an operator answer), 2026-10-19, from the sheet shape:
- The sheet is the backfill source. Each row becomes a legacy assignment `(network_key "legacy/<network_label>", site_id <website>, account_id, legacy 1)`. This replaces ledger-merged item 15 (import from consumer roots), because the sheet already covers every network, so a second legacy source would count sites twice. (A)
- Account rows: `label` = `account_name`, `account_id_env` = `CF_<first 8 of account_id, upper case>_ACCOUNT_ID` and `api_token_env` = `CF_<same>_API_TOKEN` (the intake's env convention, INTAKE.md:23), `enabled` from `status` (active 1, anything else 0), `other_sites` 0. (A)
- The database is found by name `tamdoma-hosting-ledger` through the D1 list call, so no new env value is needed. (A)

### Permanent database, 2026-10-19
- Command: `bun --env-file=<framework>/.env <scratchpad>/ledger/create-permanent.ts` (D1 REST: list by name, create with `primary_location_hint: enam`, read).
- Identity: `TAMDOMA_LEDGER_CF_ACCOUNT_ID` and `TAMDOMA_LEDGER_D1_TOKEN` (framework `.env`).
- Result: list by name 200 with 0 matches and 0 databases in the account, POST 200, uuid `8e52253b-504c-45ab-98e1-5865c42fcae1`, GET 200 `tamdoma-hosting-ledger`, 0 tables, running in ENAM.
- Retained: this is the product database, not a fixture. Owner: the operator. No removal date. Schema and sheet load are the leaf's work.
