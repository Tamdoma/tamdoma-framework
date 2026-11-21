# #728 the post-registration command

## Question

1. Where do the post-registration steps run? 1a a new companion script; 1b fold them into purchase-domains.ts; 1c one script per step.
2. A registered domain has no zone in its account. 2a halt CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT, never create; 2b create it with POST /zones.
3. Activation wait. 3a one zone and NS check per run, pending sites reported and finished by a rerun; 3b a bounded poll.
4. Scope. 4a new-mode registered sites and existing-mode adoption (both named in per-network.md § Route order per newly registered site); 4b new-mode only.

### Carries

Signposts 3a, 4a, 5a, 6a; hard limit: no live mutating outside call (Cloudflare). Needs row N3 (read-only Cloudflare calls at charting) pending. Seed #728 has no decision section.

## Findings

- per-network.md § Route order per newly registered site steps 1-5 are model-run; scripts/ holds check-domains.ts and purchase-domains.ts, which stops at `domain.status: purchased` (purchase-domains.ts:19-20, 398-401) (A,B,C). The existing-mode route (prep/adopt-existing-zone.md) is the same pattern (A,B,C).
- Library: `adoptExistingZone` does GET `/zones?account.id=<id>&name=<domain>`, requires `status: active`, compares public NS to `name_servers` (domain-purchase-core.ts:426-465); `writeTerminalPurchaseState` (:549); `rebuildPurchaseIndex` (:817) (A,B,C). `writeSiteState` (satellite-ledger.ts:422-435) (B).
- No zone-create code exists anywhere; auto_zone_branch is `blocked_pending_smoke_test` (data/empirical-verification-decisions.json) (A,B,C). The reporter's run found all 10 zones active.
- No source names a poll interval, timeout or retry count (per-network.md, verify-activation.md, SKILL.md) (B). verify-activation.md promises per-attempt TTLs nothing records; the schema allows null (A,B,C).
- Pitfalls: a one-site `writeTerminalPurchaseState` call clobbers the index (B,C); dropping `approval` or `registration_response.attempts` breaks `sumPriorSpend` (domain-purchase-core.ts:741-749) (C); existing mode writes `configured`, not `purchased` (C); prose pin purchase-domains.test.ts:743-760 and env-file list check-domains.test.ts:297-331 (B,C); lock, partial network, idempotent rerun (C); log ownership between the two commands (C).
- Rebuttals: B against adoption in scope (seed names new mode; a second rule set) and against polling; C for adoption (about 20 lines, same lookup) and accepts one check per run if the docs state the rerun loop.

### Charting proofs

- P1 free, observed: `cloudflareTransport().resolveNs('cloudflare.com')` via `bun -e` at the repo root, bun 1.4.4, 2026-11-19T15:02:49Z, identity none (OS resolver), result `["ns3.cloudflare.com","ns4.cloudflare.com","ns5.cloudflare.com","ns6.cloudflare.com","ns7.cloudflare.com"]`, cleanup none (read-only). Limits: one public domain; does not show a registrar-delegated satellite domain or a mismatch.
- P2 pending N3: GET `https://api.cloudflare.com/client/v4/zones?account.id=<hosting account>&name=<one registered satellite domain>` with that account's `CF_<acct8>_API_TOKEN` from the pool entry's `api_token_env`. The 2026-10-27 zones proof (issues/closed/emdash-convert-parity/setup-doctor-truth/readiness.yaml) used TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN and a paged query without `name`, so it does not count for this identity or query.
- P2 not run 2026-11-20 (N3 approved): no identity or target on this machine. Searched /home/ivan/Work for any `cf_hosting_pool` config (none outside framework source, tests and issues); the doctor-lanna repo (/home/ivan/Work/personal/MDConsultingNY/Doctor Lanna, main d965c1ab) holds no seo/satellite-network folder; framework .env key names sit behind N4. Waits on late row N7.
- P2 inputs supplied 2026-11-20 (N7): account d810dca2f3be3a39ab994050fb6a0464, keys CF_D810DCA2_ACCOUNT_ID and CF_D810DCA2_API_TOKEN, domain uesinjectablesnotes.com. Not run: the host permission classifier refused the env-loading launch twice (signposts N7). Command for the operator, run from the Doctor Lanna repo: see satellite-ops-fixes/CHART.md wait line.
- P2 run 2026-11-20T10:30:18Z by the operator (`!` in door t1xr) from /home/ivan/Work/personal/MDConsultingNY/Doctor Lanna with `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <scratchpad>/p2-zone-check.ts`: GET /client/v4/zones?account.id=d810dca2f3be3a39ab994050fb6a0464&name=uesinjectablesnotes.com with CF_D810DCA2_API_TOKEN, bun 1.4.4. Result: token_present true, account_env_matches true, HTTP 200, success true, errors [], count 0, zones []. Cleanup: none (read-only). Limits: proves the identity authenticates and the query shape is accepted; shows no zone for that domain, so the active-zone reply and NS compare are not observed; cause unknown (domain in another account, token zone resources narrower than the account, or no zone).
- P2 target changed 2026-11-20 by the operator in door t1xr: "frankfortvascularreviews.com <- use this domain instead"; p2-zone-check.ts now queries that name; rerun pending.
- P2 observed 2026-11-20T10:57:48Z, run by the operator (`!` in door t1xr) from /home/ivan/Work/personal/MDConsultingNY/Doctor Lanna with `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <scratchpad>/p2-zone-check.ts`: GET /client/v4/zones?account.id=d810dca2f3be3a39ab994050fb6a0464&name=frankfortvascularreviews.com with CF_D810DCA2_API_TOKEN, bun 1.4.4. Result: HTTP 200, success true, errors [], count 1, zone d4d5d22348b012d1b1ad46a63e936903 frankfortvascularreviews.com status active, account d810dca2f3be3a39ab994050fb6a0464, name_servers [pat.ns.cloudflare.com, tanner.ns.cloudflare.com]. Cleanup: none (read-only). Limits: one active zone; the printed reply is a projection, so the full envelope for the leaf's recorded fixture is saved by a second read-only run (p2-zone-save.ts); does not show a pending zone or an NS mismatch, which stay hand-written negatives in the tests.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: purchase-domains.ts stays the only billing command and keeps its stop point (leaf domain-lane/purchase-command); a rerun of the finishing step never touches billing. Rejected 1b (holds the purchase lock through waits, mixes spend with waiting), 1c (leaves branching in prose).
- **2a.** Reason: POST /zones has no code and is a live mutating call the hard limits refuse to prove; the reporter's registrations all had zones. Rejected 2b (unprovable here; cut under the Take proof rule anyway).
- **3a.** Reason: no named source for a poll bound (standing-design script-check line); reruns are the route's existing recovery. per-network.md states the rerun loop and verify-activation.md matches what the script records. Rejected 3b. C accepted 3a with that condition.
- **4a.** Reason: per-network.md § Route order per newly registered site names steps 4-5 for existing sites in the same section the seed cites; adoption reuses the same lookup, so it adds no proof path; it removes the last session-script path in the skill. Rejected 4b. Standing dissent: B (scope beyond the seed's new-mode wording).

Binding mechanisms: the index is rebuilt over all sites; `approval` and `registration_response.attempts` are preserved; existing mode writes `configured`; one command owns the route's log (Open for the plan: which); the new script joins the env-file launch list; the prose pin is updated; the purchase lock is held; ready sites are skipped with no outside call.

Wait: the leaf's handoff waits on N3 (P2). Drafts are kept at slots/waiting/domain-ready-command/.

Correction 2026-11-19 from leaf review (A's picks, not operator words): the command has its own handoff and `outputs.log_path`, and the route is complete only on its DONE (B, C). A looked-up zone records `zone.branch: explicit`, and cf-zone-resolve.md drops creation from `explicit` (B); C's `auto` rejected because `auto` means the registration reply's zone. The site-state transition is checked before any outside call (C).
 Final check: the dispatched route handoff's `outputs.log_path` belongs to the finishing command, and purchase-domains.ts is launched with its own separate log path (purchase-domains.ts:547,553 writes whatever it is given) (C); the transition check is site-scoped, before that site's lookup, and a refused site is reported through `NETWORK_INCOMPLETE` while the others finish (B); the existing-mode ledger write is `writeSiteDomain` in satellite-ledger.ts (C).
