# Fork purchase-command, blind notes, slot D

Read 2026-11-12 at HEAD 1ade05db39. `S` = `.claude/skills/dev-cf-domain-purchase`. No Cloudflare call, no `.env` read, nothing written to consumer repos. Evidence codes:
- E1 tier 1, Cloudflare OpenAPI, https://github.com/cloudflare/api-schemas `openapi.yaml`, Registrar and `/registrar-sandbox/` paths, read 2026-11-12.
- E2 tier 1, https://developers.cloudflare.com/registrar/registrar-api/ (page updated 2026-09-16), read 2026-11-12.
- E3 tier 2, recorded real replies: `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` `seo/satellite-network/ankle-foot-elk-grove-il-2026-11/site-{1,4}/08-domain/purchase_log.dry-run-availability.json` (`raw_result.domains[]`, string cost `"11.17"`, taken entry has `reason: domain_unavailable` and no `pricing` key), read 2026-11-12.
- E4 tier 2, real purchase records and run logs: `MDConsultingNY/cosmediclasermd` `seo/satellite-network/annarbor-medspa-2026-q4/site-2/08-domain/purchase_log.json`, `.spec/workspaces/seo/logs/development/dev-cf-domain-purchase/2026-11-07-site-2.md` and `-site-1-r2.md`, read 2026-11-12.
- E5 tier 2, code at HEAD, paths given inline.

## Q1 Reply contract

Pick: one parser per reply, live shape only, and a reply that does not match halts `CF_REPLY_UNREADABLE` with the endpoint and the keys seen.
- Domain-check: `result.domains[]`. Cost through `Number()`. A cost that is not finite and above zero means unpriced, which halts through the existing unpriced path (core `:621-623`). `reason` and `pricing` are optional keys (E3).
- Workflow status: one parser for the POST reply and the status GET, because both return the same object (`state`, `completed`, `context`, `links`, `error`) (E1). The POST body is read, so a 201 with `succeeded` needs no extra GET.
- Bought: `succeeded` only. `context.registration` gives `expires_at` and `auto_renew` with no further call (E1).
- Waiting: `pending`, `in_progress`, `blocked`. E1 says `blocked` waits on a third party and to keep polling with a longer interval, not forever. An unrecognized state also waits. When the poll budget ends the site halts `CF_REGISTRATION_PENDING` with the last raw state. Never success.
- Stopped: `action_required` halts at first sight with `context.action` (E1: it never resolves alone, do not re-submit). `failed` halts `CF_REGISTRATION_REJECTED` with `error.code` and `error.message`.
- Status GET with no workflow (E1 example "No workflow found") means nothing was started.
Cost: the next API change halts every purchase until the parser is updated. Two new halt codes plus the unreadable code.

Rejected:
- Accept old and live shapes (the consumer patch). No live account returns the old shape, and it keeps the silent defaults.
- Keep `blocked` as stopped (HEAD `purchase-approval.ts:303`, contradicts E1) or timeout as success (`:308`, records an unproven purchase as bought).

Pitfalls:
- The POST body and the no-workflow reply are not recorded anywhere. Removed by one free status GET on a domain bought 2026-11-07 and one on an unowned name (N2). The POST body proof stays docs-only (E1) unless the sandbox is used, see open question 1.
- E3 lacks the outer envelope. The cosmediclasermd run log `2026-11-07-site-1.md:43` has it (`{"result":{"domains":[...]},"success":true}`). Use both, anonymized per N6.

## Q2 Scope and dispatch

Pick: one script `S/scripts/purchase-domains.ts <handoff.json>`, same calling shape as `dev-cf-pages-deploy/scripts/run-network.ts`. Inputs `network_config_path`, `ledger_path`, `network_root`, optional `site_ids`, and `outputs.log_path`. It may touch only sites listed in the ledger's `purchase_approval.sites`. `site_ids` narrows that list, and an id outside the approval halts before any call. Without `site_ids` it handles every approved site that is not ready. The blueprint phase dispatches once. Sites run one after another in one process. A site halt is recorded and the next site runs. A failed record write stops the run. Any site left unready ends the run `NETWORK_INCOMPLETE`, non-zero.
Reason: the approval is the list the operator saw at the gate (`resolve-gate.ts:205` prints `site_id=name@account`), so "named sites" already has one record. One process makes the spend total and the order trivial. Ten forked model sessions to run one deterministic command add cost and ten chances to improvise.
Cost: the phase id `per-site-domain-purchase` stays (in-flight networks reference it) while it now runs one network dispatch. `runRendererPurchase` and its deps object go.

Rejected:
- Per-site fan-out with a one-site script. Works, but keeps ten sessions and makes Q3 a concurrency problem.
- `site_ids` required (a worker then computes the pending list by hand before every network run) or a network-only script (no way to repair one site).

Pitfalls:
- A worker passing no `site_ids` on a repair. Bounded by the approval and the ready-skip, so it buys nothing the gate did not approve.
- Token missing for site 7 of 10 after 6 were bought. Removed by resolving every needed token before the first call (same function the early check uses).

## Q3 Spend caps across runs

Pick: the purchase log is the spend record. Before the POST the command writes `08-domain/purchase_log.json` with `status: registering` and `approval.registration_cost` from the fresh domain-check. Prior spend is the sum of that cost over the purchase logs of the approval's sites whose status is not `failed`, per account and for the network. The cap check for a site uses prior spend plus its fresh price.
Reason: no new field and no new file. `registering` is already in the schema enum and `approval.registration_cost` already exists (`S/data/purchase-log.schema.json`). A POST that may have committed is counted, because its log exists before the call. `approved_by` takes the gate handoff id from the ledger approval.
Cost: one more write per site. The log validator must accept `registering` for the pre-POST write.

Rejected:
- Spend total in the ledger. A second record of a fact the purchase log holds, plus a ledger schema change.
- Seed only from finished logs. A crash after the POST leaves that purchase uncounted, and a reconciled site has no price to record, because the status reply carries none (E1).
- Leave it (renderer-purchase-lane Off route). On the route used today every run starts at zero, so the caps do nothing.

Pitfalls:
- Two invocations at once both read before either writes. Removed for the blueprint by the single dispatch. For a hand-run second process the worst case is one site's price over the cap. I would not add a lock for that.
- A `registering` log from a POST that never left the machine counts forever. Removed by Q4: the status read says no workflow, and the command then rewrites or continues that same log.
- Deploy reading a `registering` log. Safe: deploy needs `propagation_check.all_resolved === true` (`dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:37-45`), which that log lacks.

## Q4 Restart after a paid call

Pick: live state first. For every pending new-mode site the command reads registration-status before anything else.
- `succeeded`: no POST. Continue at the record and zone steps.
- waiting states: poll, then the Q1 rules.
- `action_required`: halt.
- no workflow: domain-check, caps, log `registering`, POST.
- `failed`, first sight: write the log with `status: failed` and the error, halt. `failed` again on a rerun where the log already records that same workflow (`created_at`): take the normal path. The operator's rerun is the review E1 asks for.
After a POST the command never sends a second POST in the same run. A 202 or a network error is followed by status reads only (E2: do not retry after 202).
Reason: the registrar is the authority, and no local marker can be skipped by a crash. It also removes the "own domain reported taken" halt.
Cost: one free GET per pending site per run. `lookupExisting` and `registrationRequestWithLookupRetry` go.

Rejected:
- Registrations list lookup (HEAD). Cursor-paged (E1), a second reply shape, and it only runs after a network error, not on a rerun.
- Local idempotency file only. good-vibe-medical workers wrote `idempotency.json` by hand. A crash between the POST and the file write defeats it.
- No reconcile. A rerun says "taken" about its own domain (tier 3, mdcny-website `issues/open/domain-handoff-contract.md:19-20`, unverified).

Pitfalls:
- A stale failed workflow blocking a later legitimate buy. Removed by the recorded-failure rule above.
- No way forward from `CF_REGISTRATION_PENDING`. Removed: rerun, the status read resumes the poll.

## Q5 Records and steps after purchase

Pick: the command writes all of it, in this order: purchase log (`registering`, then `registered` with the status reply, then `domain_ready` with zone and propagation), then the ledger in one `updateNetworkLedger` call (`domain.status: purchased` and `current_state: domain_ready`). The purchase index is rebuilt from the purchase logs on disk at the end of each run, never merged.
It also owns zone and activation for a new domain, read-only, by calling the existing `adoptExistingZone` after `succeeded`. It never creates a zone.
Reason: deploy refuses a site without `propagation_check.all_resolved`, ledger `purchased` and state `domain_ready` (preflight `:37-45`, `:139-141`, `run-network.ts:50-54`). If the command stops at registration, the worker hand-writes those again. In the 2026-11-07 runs Cloudflare created the zone with the registration, it was `active` on first read within seconds, and workers verified it with `adoptExistingZone` (E4). The code exists and the explicit-create branch was never needed.
Cost: `cf-zone-resolve.md` auto and explicit branches, `resolveZoneBranch` and the `blocked_pending_smoke_test` entry go. Zone not there or not active yet halts, log stays `registered`, and a rerun resumes at the zone step with no POST.

Rejected:
- Zone and activation in prose (lane-contract 1b reason). That reason was "no code and no smoke test". Ten real purchases later both exist (E4).
- Command creates a zone when absent. No evidence it is ever needed, and it is a mutation.
- Keep merging the index. `writePurchaseIndex` replaces the list it is given, so a one-site run drops the others unless the caller merges (E4 `site-1-r2.md:66`). No code reads the index. Only decommission prose names it (`admin-satellite-network-decommission/subroutines/prep/load-purchase-records.md:33`).

Pitfalls:
- The NS check uses the system resolver (`_shared/libraries/cf-transport/transport.ts:23`, `node:dns`). Site-2 halted `CF_ZONE_DELEGATION_MISMATCH` for 3 minutes on a local negative cache while public resolvers were right (E4 `site-2.md:56`). Removed by resolving through public DNS-over-HTTPS (a free read, already recorded with no needs row).
- Crash between log and ledger. `siteDomainReady` treats `purchased` as ready while deploy needs `domain_ready`. Removed by writing both ledger fields in one locked update and by readiness meaning the state, not the status.
- Locks, payment method, registrant contact and agreement stay operator confirmations. The first paid call is the only proof (E1).

## Q6 Legacy 0.3.0 lane

Pick: delete (`legacy-purchase-approval.ts`, `register-legacy-domain.ts`, its schema, the legacy branch of `per-network.md`, tests `:433-641`).
Reason:
- It shares `checkAvailabilityRequest`, so against the live API it has read every name as unavailable for as long as the 0.4.0 lane has. No report mentions it, so nobody has run it.
- It writes no purchase log and no ledger change, so a legacy purchase could not reach deploy without hand work.
- Approve, audit, republish and content generation refuse 0.3.0, and the runbook says those networks take only shutdown (`runbook.md:118`).
- No 0.3.0 ledger with an unbought name was found: the one ledger on GitHub is 0.4.0 with all 10 bought, and no network ledger exists under the local MDConsultingNY clones on this machine. Ledgers are gitignored elsewhere, so this is absence of evidence, not proof.
Path for a 0.3.0 network that still needs a name: buy it in the dashboard, or rebuild the network on 0.4.0 (signpost 6a).
Cost: a network in that state loses the scripted path. The operator can veto with one sentence.

Rejected:
- Keep. It would need the Q1, Q3 and Q4 fixes twice, or stay broken.
- Merge onto the command. The 0.3.0 ledger schema forbids `purchase_approval` (`ledger.schema.json:231`), so the command would need a second approval source and a contract branch.

## Questions the fork does not ask

1. Sandbox as proof: E1 lists `/registrar-sandbox/` mirrors of check, register and status. Their register description omits the "billable operation" paragraph and the payment-method prerequisite that the real path has, but nothing states they are free or which token they take. If the operator confirms no charge, the POST body, 202 and failed shapes could be recorded without a purchase. Until then treat as unproven and do not call it.
2. `auto_renew: true` is sent today (`purchase-approval.ts:287`). E1 calls it an explicit opt-in to future charges that the spend caps do not cover. Is that the operator's standing choice? Keep as is unless they say otherwise.
3. Does the gate show prices? The approval records caps and no price. With the early check the prices exist before the gate. Out of this fork, belongs to early-check.
4. Decommission's `PurchaseLog` type expects `purchase_id` and top-level `zone_id` (`teardown-core.ts:61-69`), which the purchase-log schema forbids. Not this chart, but it reads the record this command will own. Seed it.

Most important: Q3 and Q5 change the earlier lane-contract answers. Write the purchase log before the POST so caps and restart use one record, and let the command finish through `domain_ready`, because real runs show the zone step is a read that existing code already does.
