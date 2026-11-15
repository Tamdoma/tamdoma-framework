# Decline stop

## Question

Q1. When a fresh Cloudflare registration ends `failed` (the #628 case: `billing_auth_failed`, "Failed to charge your payment method"), which failures stop the remaining sites of the run?
- 1a Any fresh workflow `failed` stops the run: remaining sites `not_run`, no further domain-check or POST. No Cloudflare code list. (A,D)
- 1b Only `error.code === "billing_auth_failed"` stops the run. (B)
- 1c No stop; reports only.

Q2. Does the stop survive a rerun?
- 2a Only the run that sees the failure stops. The stale `failed` log stays site-scoped as today (lock Q4), so the rerun continues the other sites and each run sends at most one declined charge. Not a change to what blocks. (D, A)
- 2b A failed billing log holds every run of the network, targeted runs included, until superseded. A further change to what blocks. (B, as the option for a network hold)

### Carries

- Signposts 4a (forks/signposts.md Taken): every change to what blocks is the operator's decision and goes to the needs sheet. 1a and 1b are such changes (A,B,C,D). Recorded as N4 late item 2026-11-13 (purchase-decline-stop) in the original signposts, issues/chart/form-delivery/forks/signposts.md `## Needs`.
- domain-lane purchase-command Taken Q2 (site halts continue), Q4 and C2 (a failed workflow halts until reviewed and superseded; no second POST without an operator step).

## Findings

- Opening map: [merged](../slots/map-merged.md) Forks 1 and 2, Points where slots differ.
- Q2 depends on Q1: with 1c it is moot.
- A's direction for the operator's row: 1a. Reason: Cloudflare publishes no enum for workflow error codes and `billing_auth_failed` is documented nowhere (A,B,C,D); a wrong stop costs one rerun, a wrong continue sends more declines to a card the issuer is already watching (D). Signpost 1a ranks money paths above run time. Against: a registry rejection on one name pauses purchasable names until the rerun (B).
- A's direction for Q2: 2a, once Q1 is answered. Reason: it keeps the one-decline-per-run bound without a new record or a new refusal (signpost 3a, fewer parts); 2b adds a network-wide refusal nobody asked for.
- Fork exchange 2026-11-14 (HEAD 5ea2048d4a): [A](../slots/decline-forks-A.md), [B](../slots/decline-forks-B.md), [C](../slots/decline-forks-C.md), [D](../slots/decline-forks-D.md), [merged](../slots/decline-forks-merged.md), rebuttals [B](../slots/decline-forks-rebuttal-B.md), [C](../slots/decline-forks-rebuttal-C.md), [D](../slots/decline-forks-rebuttal-D.md). Q2 2a (A,B,C,D). Mechanism: S1 (D; B changed to it at rebuttal; A adopts), S2 (C, standing), S3 (A, withdrawn). Fact check: `cloudflareErrorToHaltCode`'s only caller is `adoptExistingZone`, which `purchase-domains.ts` does not call, so the loop has exactly two throwers of `CF_REGISTRATION_REJECTED` (A,D).
- Rebuttal corrections adopted: the bound is at most one newly observed workflow `failed` per run, not one declined charge, since an unconfirmed POST keeps C2 (B F1); the stale branch and the catch build the failed outcome through one function so the record cannot drift (C).

## Taken

A's picks under full autopilot, 2026-11-14 (operator D1 "yes any failure", 2026-11-14T08:38:23Z, settles Q1: any fresh workflow `failed` stops the run). Not operator words.

- Q1: settled by the operator's D1 answer, verbatim "D1 yes any failure".
- Q2: 2a. Only the run that first reads a workflow `failed` stops; the stale `failed` log stays site-scoped (lock Q4) and the rerun continues the other sites. "Fresh" is any `failed` read through `settleOutcome`, after this run's POST or on reconcile of an earlier run's `registering` log. Reason: D1's own words ("the rerun after you review continues them"), signposts 3a and 4a (no new record, no unasked change to what blocks). Rejected 2b: a further change to what blocks with no operator answer, blocking targeted runs and other cards. Cost: a rerun before the card is fixed can meet another decline; at most one newly observed workflow `failed` per run.
- Mechanism (decision 2a in the printed round): `CF_REGISTRATION_REJECTED` joins `RUN_SCOPED_HALTS`; the stale-log branch in `runPurchase` builds the same halt and records it as a failed site outcome without throwing, then continues; the catch block's two outcome pushes and the stale branch build the failed outcome through one function. Membership in `RUN_SCOPED_HALTS` stays the one rule for what stops a run. Reason: fewest parts, keeps lock Q4's code name, and per-network.md section Halts copies the same list (D). Rejected S2, a `fresh_failure` context flag (C, standing dissent: keeps the catch as the only builder of outcomes; answered by the shared function): a second rule the set and docs cannot express. Rejected S3, a new stale code `PURCHASE_LOG_FAILED`: renames the code lock Q4 fixes.
- Binding avoidance: done-criteria pin (1) a fresh `failed` on site-1 with sites 2 and 3 pending gives no further domain-check or POST, sites 2 and 3 `not_run`, the run ends `CF_REGISTRATION_REJECTED`, entered both after a POST and by reconcile; (2) a stale `failed` site-1 with site-2 pending: the rerun domain-checks and POSTs site-2 and ends `NETWORK_INCOMPLETE`.
- `action_required`: not in the stop (A,B,C,D); recorded in Off route.

Drawing (decision 2a):

```text
settleOutcome: failed -> throw CF_REGISTRATION_REJECTED
                         (in RUN_SCOPED_HALTS) -> rest not_run, stop
stale failed log      -> record failed outcome (shared fn), continue
```
