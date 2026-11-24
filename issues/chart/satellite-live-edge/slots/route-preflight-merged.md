# Merged notes: route-preflight (#853)

## Q1. What the purchase route's preflight runs

- (a) `runPurchase` runs `checkEarlyDomains` over the sites that will POST before the loop, halts run-scoped with zero spend, and deletes `validation/preflight.md`, its catalog row, checklist line and the three `operator_confirmation_required` entries. (A,B,C) Reason: a missing token or taken name on site 7 surfaces today after sites 1 to 6 bill (A,B,C), it reuses the function init and `check-domains.ts` share (A,B,C), the confirmations prove nothing about a charge (A,B,C). Cost: one batched domain-check per account per run, a declined card still shows only at the first POST, where `CF_REGISTRATION_REJECTED` stops at 0 spent (A,B,C).
- (b) wire `preflight.md`. Rejected (A,B,C): per-account operator stops, contradicts "This skill never asks the operator" (C), no detection gained.
- (c) (a) plus billing read. Rejected (A,B,C). B corrects a premise: `kit/quickref.md` and `.claude/docs/secret-env-operator-setup.md` tell the operator to mint tokens with Billing Read, and `GET /accounts/{id}/payment-methods` accepts Billing Read. Still rejected: does not catch a bank decline, needs N2, real scopes differ by pool (B).
- Missed option (C): one-time per-account onboarding check when the account joins the hosting ledger.

## Q2. Whether the preflight quote replaces the per-site domain-check

- (b) preflight quotes serve the caps and the log, per-site call removed. (A,C) Reason: same read twice seconds apart (A,C), a second call inside the post-spend loop adds a mid-run outage point after sites already billed (C), the POST has no price field so no check closes the window fully, and a race on availability fails the workflow with 0 spent (C). Cost: quote ages across the run, docs prose (`SKILL.md` checklist, `per-network.md` step 2) must change (C).
- (a) keep the per-site re-check. (B) Reason: Cloudflare says twice to check immediately before registering, the run polls up to 5 x 15 s per site (`POLL_ATTEMPTS`, `POLL_BACKOFF_MS`) so the last POST can be minutes after preflight, the two checks guard different things and both use `assertPlannedDomainRegistrable` (B). Cost: N reads stay (B).
- Missed option (C): max-age fallback, re-check only past a freshness window.

## Evidence

- `purchase-domains.ts` resolves the token and posts a domain-check inside the site loop. `SecretHalt` is not in `RUN_SCOPED_HALTS` (A,B,C).
- `checkEarlyDomains` reads all tokens before any call and batches 20 names per account (A,B,C).
- No `.ts` reads `data/empirical-verification-decisions.json`. Its schema requires the three keys (C). `connectors/cf-zone-resolve.md` says "read at startup" (B,C).
- Cloudflare: payment method, default registrant and agreement are dashboard-only (A,B,C). "Always check availability immediately before registration" (B,C).
- Recorded `registration-status-succeeded.json` settled in about 10 s (C).

## Pitfalls and what removes them

- Rerun reads own registered names as taken: work set excludes sites holding a live log (A,B,C). C refines: sites with a `planned` or `approved` log still POST, so the exclusion keys on log status, not existence. B: those sites stay guarded by the per-site check under Q2 (a).
- Existing-mode sites need no token here: pass only pending `new` sites (C).
- `--site-id` repair preflights only that site (C).
- Empty work set makes no call: preflight sits after the `workSet.length === 0` return (B).
- Deleting three JSON keys breaks the schema: delete the whole decisions file pair and the `cf-zone-resolve.md` line, since nothing reads it (B MO1, C pitfall 1).
- `preflight_notes` is declared and never written: delete it from both log types (B MO2).
- Halt name: reuse `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE`, used today only by `preflight.md` (B).
- Whole-run cap check before site 1: sum prior spend plus all quotes before the loop (B MO3, C pitfall 6). Do it in one place (B).
- Other prose promising pre-purchase verification (`SKILL.md` Step 1, `kit/quickref.md`): each sentence names the code step or goes (B R5).
- Keep `sumPriorSpend` and `assertPurchaseWithinCaps` before every POST (C).

## Open questions

- Should the `CF_REGISTRATION_REJECTED` message name the billing dashboard page (B NQ2)?
- Two human-only conditions missing from `kit/quickref.md` (default registrant, verified email) (B NQ1).
- Split 401/403 from 5xx in `EarlyCheckProblem` (C).

## Where slots differ

- Q2: (b) A,C against (a) B.
