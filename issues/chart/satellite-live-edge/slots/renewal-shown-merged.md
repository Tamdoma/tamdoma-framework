# Merged notes: renewal-shown (#852)

## Q1. Where the shown renewal comes from, and what stops a higher one

- (a) gate runs `checkEarlyDomains`, prints registration and renewal per domain before resolving, records renewal in `purchase_approval.sites[]`, purchase refuses above it. (A,B) Reason: live quote is the one home (1a), one function for init, gate, purchase (3a), price rise halts as stale approval and re-approval re-quotes (B). Cost: gate needs account tokens and env files on its launch line (B C1), a Cloudflare outage refuses approval (A,B), new field on `PurchaseApprovalSite` and `ledger.schema.json` `$defs/purchase_approval` (B C2).
- (b) init stores quotes on `ledger.sites[].domain`, STATUS and gate show them offline, gate snapshots renewal into `purchase_approval.sites[]`, purchase refuses above it. (C) Reason: STATUS is the page the operator reads before typing `/admin-satellite-approve` with caps, so a gate print arrives after the decision (C); gate stays offline and secret-free (C). Cost: schema change on ledger, state and STATUS renderers (C), stored copy ages between init and gate with no refresh path, since `check-domains.ts` writes nothing (B), touches the most files (B).
- (c) fixed line, no figure. Rejected (A,B,C): no figure fails 7a, nothing bounds renewal.
- Missed option MO1 (B): caps bind renewal too: refuse when summed yearly renewal quotes exceed `max_network_spend` or any account's exceed `max_account_spend`, so the number the operator typed bounds every year. Related: show network and per-account yearly renewal totals (C unasked 1), a `--max-annual-renewal` flag (C missed option).
- MO2 (B): gate stays offline, purchase charges `max(registration, renewal)` against caps, fixed line only. Fails 7a.
- NQ1 (B): one static sentence on STATUS's "Await operator approval" next step ("domains auto-renew yearly, the gate prints the quote").

## Q2. What the purchase log records

- (a) `registration_response.auto_renew_requested` from the same constant the POST body sends, quoted `renewal_cost` in the log's `approval` block, `auto_renew_returned` and `expires_at` only from a reply that carries them. (A,B,C) Cost: optional `renewal_cost` on `approval` in `data/purchase-log.schema.json` and both log types (B,C), returned/expiry stay null on real runs (A,C).
- (b) GET after success. Rejected (A,B,C): new outside call needing N2, inside the billing path after money is spent (C), docs and recorded reply already disagree (A,B,C).
- Write `auto_renew_requested` when the log is first written as `registering`, before the POST, so `reconcileRegistering` keeps it (B R9, C pitfall 1).
- Also read `context.registration` from the POST reply when present (C unasked).

## Evidence

- `early-check.ts` drops `renewal_cost`, `parseDomainCheckDomains` parses it, `assertPlannedDomainRegistrable` / `RegistrableQuote` carry registration only (A,B,C).
- `resolve-gate.ts` makes no outside call and prints names, accounts, caps after the caps check then resolves (A,B,C). `admin-satellite-approve/SKILL.md` `## Process` step 1: the operator gives caps on the command before any print (A reading, inspected 2026-11-24).
- Cloudflare create registration: `auto_renew` defaults to `false`, `true` is "an explicit opt-in authorizing Cloudflare to charge the account's default payment method", no price field in the body, renewal price "may change over time" (A,B).
- Domain check `renewal_cost` is the current registry rate, not cached (B). Recorded `domain-check-available.json` carries it (B,C).
- Recorded `registration-status-succeeded.json`: `context` holds only `domain_name`. Docs example shows `context.registration.{auto_renew, expires_at}` (A,B,C).
- `teardown-core.ts` `PurchaseLog` reads top-level `auto_renew_returned` and `purchase_id`, not the live log shape (A,B,C).

## Pitfalls and what removes them

- Figure reads as fixed price: gate line says "today's registry quote" (B R1).
- Print and resolve in one command: print before `resolveCheckpointGate`, and the purchase bound holds even if nobody reads the print (A,B).
- Approval recorded before the change has no renewal: a `new` site with no recorded renewal halts as stale, no skip branch (B R3, C pitfall 2).
- Gate launched without env files reports `missing_token` everywhere: env-file launch line plus add `resolve-gate.ts` to the launch-line test in `check-domains.test.ts` (B R5).
- `--from-recorded-intent` path: caps check stays before any quote read, so it halts `PURCHASE_CAPS_MISSING` with no outside call (B R6, C unasked 2).
- Float compare and currency: compare cents, check currency (B,C).
- Halt name: reuse `PURCHASE_APPROVAL_STALE` (B).
- Missing or bad `renewal_cost` in a reply: `assertPlannedDomainRegistrable` rejects the name (B C3, C pitfall 1).
- Existing-mode sites carry no quote (C pitfall 5).
- Gill's raw replies may hold `context.registration` (B R8 probe). A reading: the gill network folder is not committed and no local clone exists, so the probe cannot run. Returned/expiry readers are written only for a recorded reply shape.

## Where slots differ

- Q1: (a) A,B against (b) C. The point at issue: which surface is "at approval", the gate command or STATUS before it.
- MO1 (B) is not in A's or C's notes.
