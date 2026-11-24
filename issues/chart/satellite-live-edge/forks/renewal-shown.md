# Renewal shown and logged (#852)

## Question

Q1. Where does the yearly renewal figure the operator sees at approval come from, and what stops the purchase from committing a renewal above what was shown?

- (a) The gate (`admin-satellite-approve/scripts/resolve-gate.ts`) runs the existing read-only `checkEarlyDomains` (`dev-cf-domain-purchase/libraries/early-check.ts`) for the pending `new` sites, prints registration and renewal cost per domain beside the caps, and records each site's quoted renewal cost in `purchase_approval.sites[]`. The purchase command refuses a site whose live quote's renewal is above the recorded one.
- (b) Init's early check (which already receives `renewal_cost` and drops it) writes both quotes onto the ledger's planned domain; STATUS and the gate print them from the ledger; purchase compares the live quote to the stored one.
- (c) No figure at the gate: the gate prints one fixed line that every domain auto-renews yearly at Cloudflare's renewal price, and the purchase log records the live `renewal_cost` after the fact.

Q2. What does the purchase log record about renewal, given that the recorded `registration-status` reply carries neither `auto_renew` nor `expires_at` (`test/fixtures/recorded/registration-status-succeeded.json`)?

- (a) `registration_response.auto_renew_requested` (the literal the POST sends) and the quoted `renewal_cost` in the approval block; `auto_renew_returned` and `expires_at` filled only from a reply that carries them, else null (the schema already allows null). No new call.
- (b) As (a), plus one GET of the registration after success to read `auto_renew` and `expires_at`. A new outside operation: its proof needs N2 (Cloudflare read), pending.

### Carries

- Signpost 7a (forks/signposts.md): a step never makes a commitment the operator did not see; the approval shows yearly renewal cost and logs record the renewal requested and returned; `auto_renew` stays on (7b, off by default, was not taken); charting proofs are read-only calls and recorded responses only.
- Signpost 1a: one home per fact, derived copies by script. Signpost 3a: one executable definition every side imports. Signpost 8a: new walks only, no migration; gill's 10 live renewals are recorded only.
- Needs row N2 pending: proofs needing a Cloudflare read are cut to recorded responses at handoff.
- Related: forks/edge-redirects.md, forks/route-preflight.md.

## Findings

Merged notes with slot tags: ../slots/renewal-shown-merged.md. Blind notes: ../slots/renewal-shown-{A,B,C}.md. Rebuttals: ../slots/renewal-shown-rebuttal-{B,C}.md.

- better-than-training, inspected 2026-11-24: `admin-satellite-approve/scripts/resolve-gate.ts` checks caps, prints, then resolves; `SKILL.md` `## Process` puts caps on the launch line, so today any print arrives after the operator chose caps (C, confirmed B). Changed Q1: the quote read moves before the caps halt (B rebuttal D2).
- better-than-training: `early-check.ts` drops `renewal_cost` that `parseDomainCheckDomains` parses; `RegistrableQuote` carries registration only (A,B,C).
- better-than-training, developers.cloudflare.com registrations create (read 2026-11-24): `auto_renew` defaults to false, true is an explicit opt-in to charge the default payment method, no price field, renewal price may change (A,B).
- better-than-training: `arch-plan-satellite-network/scripts/init.ts` runs `checkEarlyDomains` on the fresh-ledger path only, so a quote stored at init is never rewritten (B rebuttal D1). Rejects Q1 (b).
- better-than-training: recorded `registration-status-succeeded.json` context holds only `domain_name`; no recorded POST reply (`test/fixtures/recorded/README.md`) (A,B,C). Returned and expiry readers are cut.
- better-than-training: `teardown-core.ts` declares `auto_renew_returned` and reads nothing from it; the decommission warning comes from an env-named connector (B rebuttal D5). Out of this destination, recorded only.
- Probe not runnable: gill raw replies (B R8). No network folder is committed or cloned on this host (A, 2026-11-24).

## Taken

A's pick under full autopilot, 2026-11-24: Q1 (a) as corrected, Q2 (a) as corrected. Decided by signposts 7a (the operator sees the figure before deciding) and 1a (no stored copy).

Q1 shape: when a pending `new` site exists, `resolve-gate.ts` runs `checkEarlyDomains` before the caps check and prints per domain the registration and yearly renewal quote, the network and per-account totals of each, and one line that every domain is registered with auto-renew on and the figure is today's registry quote. A run without caps then halts `PURCHASE_CAPS_MISSING` with the figures on screen; a run with caps prints the same and records approval as today. `purchase_approval` gains no field. At purchase, the run-start preflight (route-preflight Q1) also requires the yearly renewal total of the run's sites to fit `max_network_spend` and each account's to fit `max_account_spend` (B MO1); the caps bind every year. `RegistrableQuote` carries `renewal_cost` and `assertPlannedDomainRegistrable` rejects a `new` name with no finite positive renewal. Compare in cents and check currency.

Binding avoidance mechanisms: gate line says "today's registry quote"; the gate launch line loads the env files and `resolve-gate.ts` joins the launch-line test in `check-domains.test.ts`; an early-check problem halts the gate printing `earlyCheckProblemLines`; existing-mode-only approvals make no quote read; tests inject the early check (no Cloudflare in tests).

Q2 shape: `registration_response.auto_renew_requested` comes from the one constant the POST body sends and is written with the first `registering` log, before the POST, and kept through `settleOutcome` and `reconcileRegistering`; the log's `approval` block gains optional `renewal_cost` from the per-site quote (schema and both log types). `auto_renew_returned` and `expires_at` are not written: cut to Off route, #852 stays open for them and for decommission's warning.

Rejected: Q1 (b) stored copy with no refresh path (init quotes fresh ledgers only); Q1 (c) no figure (fails 7a); B MO2 offline cap-only (no figure); C `--max-annual-renewal` (a third typed number); Q2 (b) GET after spend (needs N2, post-spend failure); POST-reply `context.registration` reader (no recorded shape).

Standing dissent: C holds Q1 (b), showing figures on STATUS and keeping the gate offline and secret-free (../slots/renewal-shown-rebuttal-C.md 1 and 2). C would write `null` for returned and expiry (rebuttal 3); A follows B D3 (absent, not null).

### Corrections after the final-shape check (2026-11-24, ../slots/renewal-shown-final-check-{B,C}.md), A's, superseding the shape paragraphs above where they differ

1. (B X1, C 2) `auto_renew_requested` is written wherever `registration_response` is built, through one small builder used by the four `registration_response` literals in `purchase-domains.ts`; the pre-POST `registering` log carries no `registration_response` (schema requires `terminal_status`). C's schema change is not taken.
2. (B X2) `approveSatelliteGate` gains a `deps` parameter with `earlyCheck`, as `init.ts` has; in scope: `hooks/tests/resolve-gate.test.ts`, `hooks/tests/manual-gate-entry.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, `workflow/scripts/test-satellite-network-blueprint.ts`, `skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`.
3. (B X3, C 6) `admin-satellite-approve/SKILL.md` `## Process` step 1 becomes a full `bun` launch line with the three `--env-file` flags and the path `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`; the launch-line test entry is `admin-satellite-approve/scripts/resolve-gate.ts` (not `scripts/resolve-gate.ts`, which would match the reject skill).
4. (B X4) `## Process` says: when a pending site is `new`, run without caps, show the printed figures, ask the operator for caps, run again with them.
5. (B X5, C 4) One exported totals function in `dev-cf-domain-purchase/libraries/` builds a registration matrix and a yearly renewal matrix and passes each to the existing `enforceSpendCaps` (dollar values, as that helper compares today; "compare in cents" is dropped). A failure keeps `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, with "yearly renewal" in the renewal message. The gate calls it on the full pending set before `resolveCheckpointGate` and refuses; the purchase preflight calls it on the run's set (route-preflight).
6. (B route X3, C 3) The renewal bound is checked on the full pending set at the gate and on the run's pending sites at purchase; already-registered sites are not re-summed at purchase (they were inside the gate's total). The registration bound keeps prior spend as today.
7. (C 1) `approveSatelliteGateFromIntent` halts `PURCHASE_CAPS_MISSING` before any quote read when the cycle has a pending `new` site, using the existing pending-site helper, so intent approval makes no outside call.
8. (B G1, C 7) `VerifiedName` carries the numeric registration and renewal values from `RegistrableQuote`.
9. (B G3, C 5) One exported live-log-set function in `libraries/early-check.ts`, used by `check-domains.ts`, the gate and the purchase preflight; init keeps its empty set (fresh ledger).
10. (B G4) The gate and purchase print problems with `earlyCheckProblemLines(..., 'manual')`.

The added gate refusal and intent halt are peer-proposed fixes; the leaf-review exchange is their focused check.

#### Corrections after the leaf review (2026-11-24, A, autopilot)

- L1 (B R2): the totals function sums integer cents and divides by 100 once before building each matrix, so a cap equal to the printed total passes; `enforceSpendCaps` stays unchanged. This replaces correction 5's "compare in cents is dropped".
- L2 (B R1): the gate's registration total includes `sumPriorSpend` over all ledger site ids, printed as its own line; both callers pass the same input shape.
- L3 (C 2, B R4): the intent halt sits after the intent function's own envelope checks and before it calls `approveSatelliteGate`; its detail names the normal run, and `## Intent Approval` says so (B R5). The intent function takes the same `deps` (B R6).
- L4 (C 3): supplied but invalid caps halt `PURCHASE_CAPS_MISSING` before any quote read; an early-check problem halts `EARLY_CHECK_FAILED` with no totals printed (B G1, C 5).
- L5 (B R11): `## Process` says run without caps, and on `PURCHASE_CAPS_MISSING` show the figures, ask for caps and run again.
- L6 (B G4, G3, R7): missing renewal rejects as `renewal_unpriced`; `VerifiedName`'s numbers replace its `price` string; per-account keys are `account_id` from `assignedHostingAccounts`.

## Charting proofs

- P1 2026-11-24, recorded response, free. Operation: `POST /accounts/{account_id}/registrar/domain-check` (existing; now also called from the approval gate and the purchase preflight through `checkEarlyDomains`). Command: none run at charting (signpost 7a, N2 pending); read of `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/domain-check-available.json` and its README row. Identity: a satellite hosting-pool account token (anonymized), the identity the leaf uses. Source: `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` site-1 dry-run availability `raw_result`, recorded 2026-11-07/2026-11-11. Result: reply carries `pricing.currency: "USD"`, `registration_cost: "11.17"`, `renewal_cost: "11.17"` as strings. Cleanup: none. Limits: does not show a reply with renewal above registration, a non-USD reply, a missing `renewal_cost`, or any change to the endpoint after 2026-11-11; the negative shapes stay hand-written in tests per the README.
