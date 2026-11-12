# Fork notes, purchase-command, slot A (2026-11-12)

## Q1 Reply contract

- Pick: live shape only. domain-check reads `result.domains[]`; cost strings go through `Number()`; a cost not finite or not above zero gives `pricing: null`, which halts through the existing unpriced path. Cap sums run in integer cents so `10 x 11.17` cannot drift past a cap at the boundary. A reply missing `result.domains` or a workflow reply without `state` halts with one new code naming endpoint and the keys seen, never `[]`. States per lane-contract Q3: `succeeded` only success; `failed` -> `CF_REGISTRATION_REJECTED`; `action_required` -> `CF_REGISTRATION_ACTION_REQUIRED`; `in_progress`, `pending`, `blocked` keep polling; exhaustion -> halt `CF_REGISTRATION_PENDING`, never `registered`. The POST's own reply is read first (201 completed carries the state; 202 polls). Cost: the next API change halts every purchase until the parser follows, which is the signal 7a wants.
- Rejected: both shapes (consumer patch) keeps a branch no live account sends and keeps the silent defaults.
- Evidence: Cloudflare Registrar API page, updated 2026-09-16, read 2026-11-12 (tier 3): string prices, states, "do not retry after 202". Recorded replies: ankle-and-foot site-1/site-4 dry-run logs (map-B E1, E2).
- Pitfall: a parser fixed alone lets string prices through as numbers only if `Number` is used; removed by the null-on-bad-price rule plus a recorded-reply test.

## Q2 Scope and dispatch

- Pick: one script `scripts/purchase-domains.ts <input-json>` with input `{config_path, ledger_path, network_root, log_path, site_ids?}`. It touches only sites named in the gate's `purchase_approval` that are still pending, narrowed to `site_ids` when given. The blueprint phase dispatches it once per network, as `network-deploy` runs `run-network.ts`; the phase route becomes the one command (`per-site` route text points at the same script with `site_ids`). The replays already run this phase as one network session (`run-satellite-update-replay.ts`, `runSessionPhase` for per-site-domain-purchase).
- Rejected: per-site fan-out of N dispatches (N model sessions for one deterministic command, and N concurrent writers to one ledger); a network-only script (no repair of one site).
- Pitfall: #613's harm (a per-site worker buys everything) disappears because no per-site dispatch is the normal path and the script never touches a site outside the approval.

## Q3 Caps across runs

- Pick: the purchase log is the one spend record. Before each POST the script writes the site's purchase log with `status: registering` and the quoted cost (the status already exists in `purchase-log.schema.json`); after success it moves to `registered`/`domain_ready`. Prior spend = sum over purchase logs under the current approval's `gate_handoff_id` with status `registering`, `registered`, `zone_ready` or `domain_ready`. One network lock file (exclusive create under the network control root) for the run stops two invocations racing the sum.
- Rejected: caps per invocation (today, bills past caps); a new spend field on the approval record (second record for a fact the log holds).
- Cost: a crash after the POST and before the log write cannot happen because the log is written before the POST; a failed POST leaves a `registering` log that counts until the reconcile read clears it to `failed`.

## Q4 Restart after a paid call

- Pick: before any POST, read registration-status for each pending new-mode site (free GET). `succeeded` -> record as bought with the logged cost, no POST; in-progress states -> poll; `failed`/`action_required` -> halt; no workflow -> normal domain-check and POST. Same as lane-contract Q3.
- Rejected: registrations list lookup (paginated, proves presence not success).

## Q5 Records and steps after purchase

- Pick: the script writes the purchase log, purchase index and ledger domain state, and reaches `domain_ready` for a new domain by reusing `adoptExistingZone` (same-account zone read plus nameserver check) after registration. Deploy only accepts `domain_ready` (`run-network.ts` DEPLOYABLE_STATES), so without this every run still ends in a hand step. A zone not yet active halts that site with its purchase recorded; the rerun skips the POST and retries only the zone step.
- Rejected: zone and activation in prose (lane-contract 1b) keeps the hand step every real run did.
- Evidence needed: a real zones-list reply for a registrar-created zone (free GET under N2).

## Q6 Legacy 0.3.0 lane

- Pick: delete if no consumer 0.3.0 ledger has a planned, unbought new-mode domain. 0.3.0 ledgers carry no update cycles, so they cannot add sites; the satellite README calls them frozen. If one is pending, keep it untouched and record it.
- Evidence needed: a read of consumer ledgers.

## Questions the fork does not ask

- Should the gate show the early-check prices beside the caps? (early-check fork.)
