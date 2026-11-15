# Merged fork notes: decline-stop Q2, decline-report Q1 and Q2

HEAD 5ea2048d4a, 2026-11-14. Blind notes: [A](decline-forks-A.md), [B](decline-forks-B.md), [C](decline-forks-C.md), [D](decline-forks-D.md). Tags name the slots whose own notes hold the line.

## decline-stop Q2: does the stop survive a rerun?

- 2a, only the run that first sees a `failed` workflow stops; the stale `failed` log stays site-scoped (lock Q4), the rerun continues the other sites (A,B,C,D). Reason: D1's own words say "the rerun after you review continues them" (B,D); no new record or refusal (A). Cost: a rerun started before the card is fixed sends one more decline, on the next pending site, and each needs an operator-started run (A,B,C,D).
- 2b, network hold until superseded: rejected (A,B,C,D). A further change to what blocks with no operator answer; blocks targeted runs and purchasable names on other accounts (A,C,D).
- "Fresh" covers both ways a run first reads `failed`: the poll after this run's POST and the reconcile of an earlier run's `registering` log; both go through `settleOutcome`, the only writer of log `failed` (A,B,C,D).

### How the code tells fresh from stale (slots differ)

- S1: add `CF_REGISTRATION_REJECTED` to `RUN_SCOPED_HALTS`; the stale-log branch in `runPurchase` stops throwing and instead pushes the same `code`, `message`, `context` to `siteOutcomes` and continues, which is what the catch block does with it today. Then every throw of the code inside the loop comes from `settleOutcome`. One set entry; no new code, flag or field (D). Cost: the rule "only `settleOutcome` throws this code in the loop" is implicit, pinned by two tests (D).
- S2: `fresh_failure: true` in the `settleOutcome` halt's context, and the catch treats the halt as run-scoped when `RUN_SCOPED_HALTS.has(code) || context.fresh_failure === true` (B,C). Rejected by D: two parts, loosely typed context.
- S3: the stale branch throws a new site-scoped code `PURCHASE_LOG_FAILED`, the fresh code joins `RUN_SCOPED_HALTS` (A). Rejected by C,D: renames the code lock Q4 and the route docs name, adds a `HALT_CODES` entry and another doc copy.
- Rejected by all who raised them: freshness from `error_code` presence (B,C: the stale halt gains the code under decline-report 1a), from run id (B: reconcile reuses the original id), re-reading the log in the catch (D).
- Fact check (A, after the notes): `cloudflareErrorToHaltCode` also returns `CF_REGISTRATION_REJECTED`, but its only caller is `adoptExistingZone` in `domain-purchase-core.ts`, which `purchase-domains.ts` does not call (D's claim, confirmed). So today the code has exactly two throwers in the loop (A,D).

### `action_required`

- Not in the stop (A,B,C,D): D1 says a workflow that ends `failed`; `action_required` keeps the log `registering` and has its own code. Adding it is a further change to what blocks (4a).
- D: Cloudflare's Registrar API page (fetched 2026-11-14) groups the two ("Stop polling on `action_required` and `failed`, and avoid silent loops that continue charging ahead without user review"), which is the case for asking the operator later. C: it may hit every site sharing one registrant contact.

### Pitfalls

- A stale `failed` site stopping the rerun (2b shipped by accident). Removed by a test: site-1 stale `failed`, site-2 pending, the rerun domain-checks and POSTs site-2 and ends `NETWORK_INCOMPLETE` (B,C,D).
- A fresh failure not stopping. Removed by a test: site-1 fresh `failed` with sites 2 and 3 pending, zero further domain-check or POST, sites 2 and 3 `not_run`, the run ends `CF_REGISTRATION_REJECTED` (D); the reconcile entry (a `registering` log reading `failed`) proven the same way (B,C).
- A stopped run ends with the site's own code, not `NETWORK_INCOMPLETE`, so a reader keyed on `NETWORK_INCOMPLETE` misses it. Removed by asserting the managed CLI log body for a stopped run and updating per-network.md section Halts, which lists workflow failures as site-scoped (C,D).
- `not_run` sites with a `registering` log are not reconciled in the stopped run; the rerun reconciles them (D).

## decline-report Q1: what do the halt texts carry?

- 1a (A,B,C,D). Reason: the stale halt is the text the operator reads right before deciding to rerun, and today it has no cause and no step (A,B,C,D). Under D1 a fresh failure never reaches `site_halts`, so after the change `site_halts` holds only stale-log entries (D). Cost: one read-back.
- 1b rejected (A,B,C,D): improves the text seen once and leaves the rerun text causeless.
- Read-back: the last attempt in `registration_response.attempts` whose `raw_reply` parses through the existing `parseRegistrationStatus` to `failed` (lock Q1, one parser per reply); no new log field (A,B,C,D).
- Shape: fresh message carries the halt code, Cloudflare's `error.code` and `error.message` verbatim (A,B,C,D); `site_halts` entry `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`, the code only, from `context.error_code` (A,B,C,D; D: message stays out of the one-line joined string); stale message carries code, message and the step: review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun (A,B,C,D). No bank advice; Cloudflare's billing page says it does not know why a payment was declined (A,D).
- The stopped run's text names the `not_run` sites (A; C and D asked it as an open question, D would add the count).

### Pitfalls

- Empty or null `error.code` prints `()`. Removed by printing the bracket only for a non-empty string, tested with the `error: null` shape (C,D).
- A failed log with no readable failed attempt (old or hand-made logs, today's C4 fixture). Removed by a "cause not recorded in this log" clause, no guess, no status GET; the step is still named (A,B,D).
- The only failed test reply has `error: null` with the code in `context`, so the `result.error` path is untested. Removed by a hand-written negative reply built from the recorded succeeded envelope plus the #628 fragment, labelled quoted (A,B,C,D).
- Exact sentences pinned by tests break on wording. Removed by asserting the code, message and step target appear (A).
- Doc copies: per-site.md step 3 describes a supersede the command does not do; per-network.md section Halts lacks `PURCHASE_CAPS_MISSING` and lists workflow failures as site-scoped. Updated in the same leaf (A,B,C,D); D adds one Halts line saying a declined charge is reported as `CF_REGISTRATION_REJECTED` with Cloudflare's code, since #628 reported `CF_HOSTING_ACCOUNT_BILLING_FAILURE` from the old path.

## decline-report Q2: billing-tagged non-2xx POST reply

- 2a, no; it stays on the C2 pending path, named unproven in the leaf (A,B,C,D). Reason: lock C2 says a non-2xx reply never proves non-charge; `classifyCloudflareError` tags any body containing "billing" or "payment", at any status, and is shared through `cfApiRequest` (B,C,D); no recorded reply has this shape (signpost 5a) (A,B,C,D). The poll still runs after a non-2xx POST, so if the workflow reads `failed` the D1 stop fires (B,C,D). Cost: a POST-level decline with no workflow ends pending and the run goes on to the next site (A,B,C,D).
- 2b rejected (A,B,C,D): a substring classifier in a money path; writing off an unconfirmed registration could lead to a second POST and a double charge after a hand supersede (C).
- Pitfall: the distinction is unproven. Removed by a test: a billing-tagged non-2xx POST followed by a waiting poll stays `CF_REGISTRATION_PENDING`, and the same POST followed by workflow `failed` stops the run (B). The attempt record keeps the raw non-2xx reply, so a first real case leaves the recording that would reopen this (C,D).

## Open questions

- Should a fresh `action_required` also stop the remaining sites (C,D)? Outside D1; a further change to what blocks.
- Should a `CF_REGISTRATION_PENDING` after this run's own POST stop later POSTs (C)? Outside D1; a further change to what blocks.
- Can an anonymized real failed status envelope be had from the ethos consumer (B)? It would upgrade the fixture; not needed for the choice.

## Points where slots differ

- Fresh against stale: S1 (D) against S2 (B,C) against S3 (A).
