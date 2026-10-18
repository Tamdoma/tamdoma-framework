# Slot B: independent map, shared hosting ledger

Recommend one team D1 database and one small framework CLI using Cloudflare REST. D1 owns allocation and occupancy. The frozen network config remains the execution input. No Worker, dashboard, periodic scanner, or second local inventory is needed for the stated request. This is a proposed design, not an implementation or live proof. I did not read `ledger-map-A.md`.

## D1. Authority and access

The team scope is now explicit (`issues/chart/satellite-hosting-assignment/slots/ledger-map-brief-B.md:5`). The earlier decision to defer shared inventory no longer blocks this work. The existing local leaf still supplies the correct downstream contract: complete labels before hashing, unchanged existing networks (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:4-7`).

| Option | Judgment and failure boundary |
| --- | --- |
| O1. One D1 database, REST CLI | Recommended. A shared SQL write can select and reserve together. Every writer needs network access and suitable D1 credentials. A direct write token is administrative access, not permission restricted to our four commands. |
| O2. Shared Git file | Good reviewable snapshot. Concurrent clones can both allocate from the same old counts. Making push acceptance the reservation commit, validating the merged state, and retrying allocation would add another coordination protocol. Do not deploy from an unaccepted local edit. |
| O3. Existing Google sheet | Keep it as an import source for account metadata and external occupancy. A manually maintained sheet alone does not implement our allocation transaction or uniqueness rule. An authoritative sheet would need a serialized allocator and protected writes, effectively another application. |
| O4. Worker in front of D1 | Appropriate if writers must have only domain-operation permissions instead of D1 administrative access. It adds a deployed API, authentication, and release management. Team visibility alone does not require it. |

These are design comparisons. Cloudflare describes REST as suitable for administrative use and a proxy Worker as useful for custom access controls and limiting queried tables: [D1 API tutorial](https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/). D1 Read and Write are account permissions. Give readers read access and a smaller writer group write access to the selected account. Do not promise table-level isolation or database-only token scope from that permission: [API token permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/).

Use `POST /accounts/{account_id}/d1/database/{database_id}/query` with bound parameters. Reuse `requestCf` for bearer authentication, secret redaction, outer-envelope errors, and 429/5xx retry (`.claude/skills/_shared/libraries/cf-transport/index.ts:67-110`). Its generic JSON cast is not D1 result validation. Parse the D1 response schema once, check each statement's success and expected result, and preserve errors. Retries mean mutations must be idempotent.

The Workers deploy client already wraps that transport and lists D1 databases, but has no query method (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:140-169,315-316`). Add a small ledger client over the shared transport rather than importing deployment-specific halt codes and unrelated resource methods. Wrangler can bootstrap/migrate the database. It need not be a subprocess dependency of every `list` or `assign` call.

### Transaction answer

**A single REST `/query` request containing the allocation statements is the intended transaction boundary. Separate HTTP requests are not one transaction.** The evidence needs qualification:

- **F1.** The [REST query reference](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/) supports a batch body and semicolon-separated SQL executed as a batch, but does not explicitly state rollback semantics.
- **F2.** The [binding API documentation](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) explicitly documents transaction rollback for `D1Database.batch()`. That wording alone is not proof about REST.
- **F3.** The [foreign-key documentation](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) says queries run in implicit transactions. Cloudflare contributor alsuren explicitly explains that `/query` wraps its work in a transaction in the Dec 1, 2025 reply to [workers-sdk discussion 13499](https://github.com/cloudflare/workers-sdk/discussions/13499).

That supports the REST recommendation, with the exact REST request shape subject to the rollback proof P1 below. Do not claim an explicit REST-reference guarantee that is absent. Do not add `BEGIN` in one call and `COMMIT` in another. Do not substitute the bulk-import endpoint for the allocation transaction.

## D2. Minimal data model and counting rule

Propose three tables. The network table holds identity and retry/legacy semantics once, instead of repeating them in every site row.

| Table | Required content |
| --- | --- |
| T1. `accounts` | Full Cloudflare account ID primary key, unique canonical label, account-ID/token environment variable names, enabled flag, non-PBN site count, source reference/digest and observation time. Count must be a nonnegative integer. Missing count is unknown, never silently zero. |
| T2. `networks` | Stable team identity composed of consumer/repository identity and network ID, original allocation request manifest, creation time, immutable mode `distinct` or `legacy`, and legacy source/config hash when imported. No absolute checkout path as identity. |
| T3. `assignments` | Network key, site ID, full account ID foreign key, matching network mode, reservation time, nullable release time and release evidence. Primary key `(network_key, site_id)`. Preserve released rows for retry and history. |

For `distinct` networks, enforce a unique index on `(network_key, account_id)` at write time. Keep it even for released rows: releasing occupancy does not authorize moving another site of the same frozen network onto that account. Require non-null keys, account IDs and modes. Enforce assignment mode against its parent with a composite foreign key, and prohibit changing a network's mode. New `assign` always creates `distinct` mode. The import path alone accepts `legacy` with existing frozen evidence.

This explicit exception is necessary: a historical network with two sites already on one account cannot both be recorded truthfully and satisfy unconditional uniqueness. Do not hide it with a fake network ID, omit a site, or move it. Show legacy collisions in `list`. The local leaf explicitly preserves the ten-sites/two-accounts case (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:7,17`). D1 supports enforced foreign keys, and SQLite supports unique partial indexes: [D1 foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/), [SQLite partial indexes](https://www.sqlite.org/partialindex.html).

The ranking score is:

`non-PBN sites from the current import + unreleased assignment rows across every network`

Count a reservation immediately and exactly once through deployment. There is no separate activation operation or mutable usage counter. Rank eligible accounts by this score, then full account ID for deterministic ties. Reserve all explicit pins first. Allocate the remaining sites in config order, excluding account IDs already used by that network. Explicit pins override balancing but still obey uniqueness and account eligibility.

The sheet import must define the unit as sites, not arbitrary Worker scripts, domains, or Cloudflare zones. Intake only reports that the old importer counted non-PBN websites, and calls the observation unverified (`INTAKE.md:18,23-26`). Do not add Cloudflare's total resource count to this score. It would count deployed managed sites again and miss pending assignments. A resource listing can reconcile specific resources with recorded owners, not replace reservations (`slots/forks-rebuttal-B.md:13-15`).

For the smallest import contract, accept one authoritative non-PBN count per account with provenance. Replace that count on reimport rather than incrementing it. Reject exports whose totals include managed satellite sites unless those rows can first be separated. D1 is only as current as this input. Display its observation time. No automatic Google sync is required by the brief.

## D3. Four commands, one assignment path

The names below describe the proposed interface, not existing executable commands.

| Command | Contract |
| --- | --- |
| A1. `hosting import` | Validate a sanitized account/external-count export, then atomically upsert it. Also accepts an explicit existing-network manifest for backfill, preserving bindings and source hashes. Missing export rows do not silently delete accounts or allocations. Disabling an account prevents new use but preserves history. |
| A2. `hosting assign` | Resolve the consumer/network key, validate the whole input, then reserve the complete site mapping in one transaction. Return an existing identical allocation on retry. Materially conflicting site sets, pins or bindings halt. Publish the resulting pool and complete overrides atomically before init. |
| A3. `hosting list` | Default team-wide account totals and network/site bindings, including disabled accounts, external-count dates, legacy collisions and incomplete imports. Offer network filtering and JSON output. Read D1 on demand. A failed request is an error, not an empty inventory. |
| A4. `hosting release` | Mark specified assignments released using matching retirement/cancellation evidence. Idempotent for the same binding and evidence. Does not delete history, edit frozen config, or trigger reallocation. |

Implement allocation as a single REST batch: create the network claim, insert all pinned sites, then insert each remaining site using a SQL selection over current counts, and return the mapping. Selection must occur inside these statements. Fetching counts into JavaScript and later inserting a precomputed map would retain the race.

Use ordinary constraint failures to roll back shortages and conflicts. In particular, a missing candidate must fail a required account value, not produce a successful zero-row insert. Do not use `INSERT OR IGNORE` to turn partial allocation into success. A concurrent duplicate network creation must recover by reading and comparing the committed allocation, never append a second allocation. Keep the original manifest in D1 so retry after a lost response or local write failure can recover without selecting again. A config already containing the returned bindings must also be accepted as the same request, not mistaken for new manual pins.

Ordering: validate config, binding and control root; check for an existing local ledger; for a fresh network reserve in D1; merge the complete labels into existing overrides; validate and atomically publish that candidate; let init hash that exact config and create the local ledger. Integrate the shared assign function into fresh foundation-init so unattended callers cannot accidentally take the old local-only allocator. The CLI calls the same function. Keep existing-ledger init out of allocation.

This extends the pending leaf's freeze point rather than creating a second picker. Its candidate validation and override preservation remain (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:4-7`). Init currently hashes before ledger creation and rejects existing hash drift (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:89-118,150-154`). Plan also compares the whole config hash (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:488-496`). Foundation-init is already the first blueprint phase (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:12-24`).

D1 commit and local publication cannot be one filesystem/database transaction. If publication fails, retain the reservation and retry the same network key. Do not automatically release on an ambiguous failure. Existing frozen config must never be regenerated from changed inventory. After freeze, purchase and deploy read its bindings. D1 unavailability during assignment blocks new allocation, without becoming a new dependency for every existing deployment.

## D4. Races that matter

- **R1: Same network, two writers.** The network primary key, complete transaction and request comparison prevent competing mappings. Different local checkouts must use the same stable identity. A machine path would defeat this protection.
- **R2: Different networks, simultaneous ranking.** Account reuse across networks is allowed. Both choosing from stale counts breaks the claimed least-used policy, not within-network uniqueness. SQL selection and reservation in one transaction removes the stale-selection gap. D1 processes queries serially per database: [D1 limits](https://developers.cloudflare.com/d1/platform/limits/).
- **R3: Retries and partial local writes.** A timeout can follow a successful commit. Read the stored claim on retry. Never allocate twice, decrement twice, or equate missing local receipt with missing remote resources. The existing transport retries some responses (`.claude/skills/_shared/libraries/cf-transport/index.ts:103-108`).
- **R4: Import racing allocation.** Transactional import makes each assignment use either the previous or the new baseline. Reject older source revisions replacing newer ones, or require an explicit correction. A baseline later changing does not rebalance already frozen networks.
- **R5: Release racing deployment.** Release is only safe after the owning workflow is stopped and resources are retired. Missing deploy logs alone do not establish this. Current cancel-pending checks only for such logs (`.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:905-912`). Keep uncertain reservations counted. A stronger automatic cancel/deploy fence would be additional work, not something this ledger alone supplies.

A list result becoming old immediately after it is fetched is harmless when shown as an observation. A changed least-used ordering after a network has frozen is also harmless. Neither licenses a later picker to change the binding. Current frozen-allocation policy explicitly forbids silent rewrites (`issues/chart/satellite-plan-fit/forks/replan.md:11-12`).

## D5. Backfill and release

Import existing network config plus local ledger/receipts from an explicit team-provided set. Preserve full IDs, site IDs, config hashes and actual account mappings. Match imported networks to their stable team key. Identical imports are idempotent, contradictory receipts halt for reconciliation. Do not scan one developer's `~/Work` and label that complete team coverage. That scan was only the reported local workaround (`INTAKE.md:25`).

Legacy collisions remain visible under `legacy` mode and contribute every unreleased site to usage. Unlabelled legacy sites are unresolved, not zero usage and not proof of a selected account. Do not invent their history using today's ranking. Until their existing execution path establishes bindings, mark coverage incomplete and keep the affected pool ineligible for fresh balanced allocation. Preserve the legacy path needed to finish them. Backfill must not change config or cause a hash rewrite (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:7,17`).

Release individual site occupancy after verified Worker deletion or equivalent actual removal, carrying the account/resource identity and evidence reference. The existing Worker connector executes DELETE and records success (`.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:44-73`). Pages archival unbinds, suspends hooks and renames the project. It does not delete it, so keep it counted (`.claude/skills/admin-satellite-network-decommission/data/cf-pages-archive-contract.json:3-13`). Never release an entire network just because its ledger says `archived`: teardown aggregates distinct hosting outcomes (`.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:862-882`).

Wire the same release function to confirmed teardown outcomes. A D1 outage after successful remote deletion leaves a retryable recorded release pending, not a reason to resurrect the resource. An abandoned, never-deployed reservation can be released by an explicit cancellation with no running writer and reconciled absence of resources. Do not introduce TTL expiration. Rows stay as tombstones, and ordinary assign cannot resurrect a released network.

## D6. Code to remove, and compatibility to retain

Once the shared assignment path lands, it owns fresh-network selection. Retain the local leaf's validation and atomic publication, but remove its independent fresh-account selection loop from the normal path. Adding a D1 call while leaving two independent selectors would preserve the original class of disagreement.

For fully bound networks, purchase approval can directly resolve recorded labels instead of constructing and mutating a simulated ledger. That simulation exists because the fallback picker counts prior labels (`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:87-112`). Share one frozen-binding resolver between approval and deploy.

Retain legacy round-robin and its purchase simulation for existing unlabelled networks until migration proves no callers need them. The picker currently prioritizes ledger labels and config overrides before its least-count fallback (`.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:31-61`). Do not delete compatibility merely because all new networks are frozen. Keep account-drift and purchase/deploy agreement checks (`index.ts:45-47`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:150-163`).

Keep credential resolution outside D1. Store environment variable names only, and use the existing secret reader/redaction (`.claude/skills/_shared/libraries/secret-env/index.ts:35-54`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts:5-13`). The ledger read credential is separate from individual hosting-account deploy credentials. This work does not need the old shared-env symlink or a replacement secret distribution system.

## Inputs and proof before handoff

- **Q1: D1 owner and access.** Account ID, database ID after creation, named owner, reader/writer membership, and token environment variable names through the team's existing secret channel. Confirm account-level administrative write access is acceptable. If it is not, choose the Worker boundary in D1 instead of disguising a broad token as command-only access.
- **Q2: Initial data.** Sanitized sheet export and column meaning, full account IDs, labels, credential variable names, non-PBN counts with date/provenance, plus an explicit inventory of existing networks and their frozen evidence. No token values in the export. Confirm the stable consumer identity used across teammates' checkouts.
- **Q3: Coverage and maintenance.** Name the owner who updates external usage and resolves incomplete legacy mappings. Agree what counts as one external site and how cancellation proves no writer remains. These determine whether totals can honestly be called team-wide.

Proof requirements below are proposed acceptance checks, not executed results:

- **P1: Exact REST atomicity.** On a disposable live D1, use the real client and intended batch shape. Insert one valid assignment followed by a deliberate unique/foreign-key failure. Read from another client and prove neither the network claim nor the first assignment remains. Prove shortage on the last site rolls back the whole allocation. Record request shape, redacted response and resulting rows.
- **P2: Concurrency and retry.** Two independent clients assign the same network, then different networks against skewed counts. Verify identical retry results, per-network uniqueness and ranking from committed counts. Lose the response after commit and fail local publication, then recover without another allocation. Plant an incomplete candidate and a changed request to prove both halt.
- **P3: Real producer-to-reader.** Shared assign into actual init, then real purchase resolver and deploy account preparation. All must name the same full IDs and retain unrelated overrides. A second init preserves config bytes/hash. Keep the existing legacy ten-sites/two-accounts regression. These readers are the local leaf's required proof too (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:14-18`).
- **P4: Import and accounting.** Reimport the same export without increasing totals. Record legacy duplicates truthfully, reject conflicting identities, expose incomplete coverage, and show external occupancy plus pending assignments exactly once before and after deployment. Changed external counts must not alter frozen mappings.
- **P5: Release and failure.** Real teardown evidence drives release of a disposable Worker allocation exactly once. Pages rename, failed removal, cooldown, abort and ambiguous cancel retain occupancy. Retry a failed D1 release after remote deletion. Keep resource identity in the proof, not just an `archived` status.
- **P6: Team access and operational fit.** A second teammate's read-only token runs list and fails a write. The writer performs an idempotent assignment without exposing hosting tokens. Exercise auth failure, quota/rate failure and malformed/failed inner results. Measure the representative batch against D1's 100-bound-parameter, 100 KB statement and 30-second query limits. Do not split one network allocation across independently committed chunks to evade limits. Record rows read/written and storage rather than promise a free bill: [limits](https://developers.cloudflare.com/d1/platform/limits/), [pricing](https://developers.cloudflare.com/d1/platform/pricing/).

The next leaf should deliver this shared allocation lifecycle and its four commands together. It should not reopen the settled freeze contract or grow into a hosting-resource inventory service. Outstanding inputs affect provisioning and trustworthy initial counts, not the recommendation to use D1 with the existing REST transport.
