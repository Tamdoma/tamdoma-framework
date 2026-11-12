# Opening map merged, domain-lane (A, 2026-11-12)

Sources: map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots that wrote the line.

## Verified at HEAD 1ade05db39

- All four reports still true (A,B,C,D). #506 and #508 closed 2026-11-05 with no code change (B,C,D); chart renderer-purchase-lane had settled the lane contract on 2026-11-01 and was dropped by the operator ("we're not testing that for now") while waiting on a proof token (D; A read its CHART.md and forks/lane-contract.md Taken).
- `runRendererPurchase` has no production caller and writes nothing for a new site: no purchase log, index, ledger `domain.status` or `domain_ready` (A,B,C,D). `writeTerminalPurchaseState` is called only by tests; workers call it by hand (D).
- Money defects the reports do not name: a string price becomes `0` and passes every cap (D; B "zero cost"); spend caps count only the current invocation, so ten per-site runs never enforce `max_network_spend` / `max_account_spend` (B,C,D); poll timeout returns `ok:true` and is recorded `registered` (A,B,C,D); `blocked` is treated as terminal although the docs say it waits on a third party (B,C).
- `buildOperatorReadinessReport` is called only by tests and reads `token_env`, a field the pool entry does not have (`api_token_env`) (D; A,C saw it is test-only).
- Planned names and assigned accounts both exist at the end of foundation-init (`init.ts` writes `domain.name` from `preferred_name`) and the init command already runs with `--env-file=<framework>/.env` (A,C,D). `network-plan.ts` bakes `siteBaseUrl` into `02-schema/schema.json` (B,C,D).
- The only fixture is docs-shaped and unused; test stubs invent the same old shape (B,C,D).

## Mechanism

The 0.4.0 lane is a library plus prose with no command, so each worker assembles the billable sequence, the record writes and the spend total by hand; its reply shapes come from one guess shared by code, fixture and stub, with success-shaped defaults that turn a shape change into a wrong business answer; and the cheap prerequisite checks live only inside the last phase although their inputs exist after phase 1 (A,B,C,D).

## Forks (merged)

- purchase-command: what the one checked-in command owns and how the blueprint calls it.
  - Reply contract: live shape only, unknown shape halts loudly (A,B,C,D). Carries lane-contract Q2/Q3 (D, A).
  - Scope: one command taking named sites; network run = same per-site function over a list (A,B,C,D). Blueprint: one network dispatch (C,D-K5 pick, A) vs per-site fan-out (B wants named-site selection required and network orchestration explicit; open).
  - Caps across runs: seed from recorded purchase logs (C,D) vs serialize accounting with durable spend (B); renderer-purchase-lane left it Off route.
  - Restart after an accepted POST: read registration-status before any POST (B,D; lane-contract Q3 reconcile).
  - Zone and activation for new domains inside the command (B) vs prose (lane-contract 1b rejected because auto_zone_branch is blocked_pending_smoke_test).
  - Legacy 0.3.0 lane: keep (B,C) vs delete if no 0.3.0 ledger has an unbought planned domain (A,D).
- early-check: where and how tokens and names are checked early.
  - Place: end of foundation-init (A,B,C) vs a new phase right after it (D, because init runs only on the fresh path) vs plan re-entry too (B).
  - Account: each name under its own assigned token, batched up to 20 per call (C) — proves token scope too.
  - Stop or report: stopping is N4 (all).
  - Cleanup: readiness prose and dry-run prose replaced by the command (C,D); dead core helpers (D G3).

## Evidence for proofs

- Domain-check, registrable and taken, string price `11.17`: recorded `raw_result.domains[]` in MDConsultingNY/ankle-and-foot-surgery-llc `seo/satellite-network/ankle-foot-elk-grove-il-2026-11/site-{1,4}/08-domain/purchase_log.dry-run-availability.json` at dde45289f9 (B); CosMedic run log `2026-11-07-site-1.md` (D). Outer envelope missing.
- Registration status: only derived fields `state: succeeded`, `completed: true` in CosMedic purchase logs (B,D). A raw reply needs a free GET under N2 on a domain bought 2026-11-07 (D).
- Registration POST body: not recorded (D). Cloudflare OpenAPI defines `/registrar-sandbox/` mirrors of domain-check, registrations and registration-status (C; A confirmed paths in cloudflare/api-schemas openapi.yaml 2026-11-12); billing and token use of the sandbox are not documented.
- Docs (Cloudflare Registrar API page, updated 2026-09-16, read by A, B, C, D): domain-check up to 20 names, run right before registering; 202 means in progress, do not retry, poll status; states in_progress, succeeded, failed, action_required, blocked; prices are strings.

## Slots differ

- Blueprint dispatch shape (B vs C,D,A).
- Cap accounting mechanism (B serialize vs C,D seed from logs).
- Legacy lane (B,C keep; A,D delete if unused).
- Early-check place (init vs new phase vs plus plan re-entry).
- Zone/activation in code (B) vs prose.
