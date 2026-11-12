# Merged notes, purchase-command (A, 2026-11-12)

Sources: purchase-command-{A,B,C,D}.md. Tags name the slots that wrote the line.

## Q1 Reply contract

- 1a Live shape only; one parser per reply; unknown shape halts with one code naming endpoint and keys seen, never `[]` (A,B,C,D). Cost strings through `Number()`; not finite or not above zero gives unpriced and halts (A,B,C,D); costs handled in integer cents for cap sums (A,C); quoted currency must equal the approval currency or halt (B,C). Workflow: one parser for POST reply and status GET (D,C); POST reply read first, poll only when not completed (A,C,D); `succeeded` only success (A,B,C,D); `pending`, `in_progress`, `blocked` wait with a bounded poll (A,B,C,D); unknown state waits (C,D) vs halts as a contract error (B); poll exhaustion halts `CF_REGISTRATION_PENDING`, never registered (A,B,C,D); `action_required` halts at first sight with `context.action` (A,B,C,D); `failed` halts with provider error (A,B,C,D).
- 1b Accept old and live shapes: rejected (A,B,C,D).
- Evidence: Cloudflare Registrar API page 2026-09-16 and OpenAPI (A,B,C,D); recorded domain-check `raw_result.domains[]` ankle site-1/site-4 (B,C,D); full envelope `{"result":{"domains":[...]},"success":true}` in cosmediclasermd run log 2026-11-07-site-1.md (B,D); `state: succeeded`, `completed: true` fields in cosmediclasermd purchase logs (B,C,D).
- Pitfall: unrecorded shapes (no-workflow, failed, action_required, POST 201/202 body) (B,C,D). Removed by the rule that any shape not recorded only ever halts, plus a free status GET on an owned and an unowned name before handoff (C,D).

## Q2 Scope and dispatch

- 2a One script in dev-cf-domain-purchase taking the existing handoff shape (B,D) or an input JSON (A,C); may touch only sites in the gate's `purchase_approval` that are not ready (A,C,D), narrowed by optional `site_ids` and an id outside the approval halts before any call (A,C,D); blueprint dispatches once per network, sites run one after another in one process (A,B,C,D); phase id `per-site-domain-purchase` stays (D); `runRendererPurchase` and its deps object go (D).
- 2b `site_ids` required, the network handoff lists every selected site (B). Rejected by A,C,D: the worker would compute the pending list by hand, the step being removed; the approval already is the named list the operator saw (D, `resolve-gate.ts` prints `site_id=name@account`).
- 2c Per-site fan-out: rejected (A,B,C,D).
- Pitfalls: the worker passing the skill's `outputs.log_path` as the run log (C); every needed token resolved before the first call so site 7 cannot stop after 6 purchases (D); the blueprint-produced handoff is what the proof runs, not a hand fixture (B).

## Q3 Spend caps across runs

- 3a The site purchase log is the one spend record; written with `status: registering` and the fresh quoted cost before the POST (A,B,C,D; the status and `approval.registration_cost` already exist in `purchase-log.schema.json`). Prior spend = sum over the approval's sites' logs whose status is not `failed` (A,D), keyed by site, per account and network (C).
- Lock: one network lock for the run (A,B) vs none because the blueprint dispatches once and a hand-run second process can overshoot by one site's price at most (C,D).
- Reapproval: prior commitments carry through a new gate approval (B).
- 3b Spend field in the approval or ledger: rejected (A,B,C,D). 3c invocation-local: rejected (A,B,C,D).

## Q4 Restart

- 4a Registration-status read first for every pending new-mode site; `succeeded` -> records and zone step, no POST; waiting -> poll; `action_required`/`failed` -> halt; only a recorded no-workflow reply proceeds to domain-check, log `registering`, POST (A,B,C,D). No second POST in one run; after 202 or a network error only status reads (C,D). A rerun after a recorded `failed` workflow takes the normal path when the log already records that same workflow (D). `lookupExisting` and `registrationRequestWithLookupRetry` go (C,D).
- Pitfall: API error read as no workflow (B). Removed by parsing the no-workflow reply as its own recorded shape.

## Q5 Records and steps after purchase

- 5a The command reaches `domain_ready` (A,B,C,D): purchase log `registering` -> `registered` -> `domain_ready`; ledger `domain.status: purchased` and `current_state: domain_ready` through `updateNetworkLedger` (C,D); zone step reuses `adoptExistingZone` read-only after `succeeded`, never creates a zone (A,C,D) vs runs the documented explicit-create path when absent (B). Zone missing or inactive halts with the purchase recorded; a rerun resumes at the zone step (A,C,D).
- Index: rebuilt from the purchase logs on disk each run (D) vs merged under lock (B) vs `writeTerminalPurchaseState` (C). No code reads the index (D).
- Holds check: keep via registration resource (C) vs no documented hold field, define the signal first (B).
- Resolver: the NS check uses the system resolver and a local negative cache halted site-2 for 3 minutes (D). That is #608, owned by chart deploy-lane.
- `cf-zone-resolve.md` auto/explicit branches, `resolveZoneBranch` and the `blocked_pending_smoke_test` decision go (D,C).

## Q6 Legacy 0.3.0 lane

- 6a Delete the legacy purchase lane, the leaf re-checks first and falls back to keep if a 0.3.0 ledger with an unbought name is found; a 0.3.0 ledger reaching the command halts naming the contract (A,C,D). Reasons: shares the broken parser so it has never worked against the live API (D); writes no purchase log or ledger change (D); 0.3.0 networks take only shutdown per runbook (D); the 0.3.0 ledger schema forbids `purchase_approval` (D).
- 6b Merge execution onto the command with a legacy approval adapter (B). Reason: absence of committed 0.3.0 ledgers is not proof of no users.
- Census: one ledger found on GitHub (cosmediclasermd, 0.4.0, all bought) (B,C,D); none local (B,C,D).

## Open questions raised

- Sandbox (`/registrar-sandbox/`): documented no charges, no real domains, no DNS zones, full contact data required (B, Cloudflare sandbox page); needs its own write permission (B,D); shape-only value (C).
- `auto_renew: true` sent today; keep (C,D).
- Default registrant contact and 1-year term in the POST body (C).
- Price drift after approval: the 0.4.0 gate records caps, not price (C).
- Decommission's `PurchaseLog` type disagrees with the schema (D): another chart.

## Slots differ

- `site_ids` required (B) vs optional (A,C,D).
- Network lock (A,B) vs none (C,D).
- Unknown workflow state: wait (C,D) vs halt (B).
- Zone create when absent (B) vs never (A,C,D).
- Index rebuild (D) vs merge (B).
- Legacy delete (A,C,D) vs merge with adapter (B).
