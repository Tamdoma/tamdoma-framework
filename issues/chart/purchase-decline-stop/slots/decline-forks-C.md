# Fork notes, slot C: purchase-decline-stop

Binding: D1, operator 2026-11-14, any fresh registration workflow `failed` stops the run.

## decline-stop Q2: does the stop survive a rerun?

### Pick: 2a

Only the run that first sees the failure stops. The stale `failed` log stays site-scoped as lock Q4 has it, so the rerun blocks only that site and continues the others.

Reason: the stop exists to stop repeated charges inside one run after a decline is seen. A rerun is a new, operator-initiated action after the halt text named the problem. The declined site itself still cannot be re-POSTed until its log is moved aside by hand, so no site gets a second charge without a hand step. Each run stops at its first newly seen `failed`, so a rerun sends at most one new decline before stopping again.

Cost: if the operator reruns without fixing the cause, one more site gets declined in that run. That cost is accepted because the rerun is deliberate and the stale halt (decline-report Q1, 1a) names the cause and the review step first.

Fresh versus stale, fewest parts: put one explicit boolean on the fresh throw only. `settleOutcome` in `purchase-domains.ts` is the only place a workflow `failed` reply becomes a `failed` log and a `CF_REGISTRATION_REJECTED` halt. Add `fresh_failure: true` to that halt's context, and in `runPurchase`'s catch treat the halt as run-scoped when `RUN_SCOPED_HALTS.has(code)` or `context.fresh_failure === true`. Do not add `CF_REGISTRATION_REJECTED` to `RUN_SCOPED_HALTS`. The stale branch in `runPurchase` (log already `failed` at loop start) throws the same code without the flag and stays site-scoped. This is two small edits, no new halt code, no log schema change. It also covers both ways a failure is first seen, the poll after this run's POST and `reconcileRegistering` reading `failed` for a `registering` log, because both go through `settleOutcome`. First sight is the right line for the reconcile case too: the run just learned of a decline nobody has reviewed, so it stops once, and the next rerun continues the other sites.

`action_required` does not belong to this stop. D1's words cover a workflow that ends `failed`. `action_required` is a different state with its own halt (`CF_REGISTRATION_ACTION_REQUIRED`) and the log stays `registering`. Adding it would be another change to what blocks, which needs its own operator answer under signpost 4a.

### Rejected

2b: holds every site, targeted runs included, behind one site's failure until a hand move. Rejected because it blocks purchasable sites on other accounts for one name's registry rejection, breaks the per-site route's repair purpose, needs a scan beyond a targeted run's own site to work at all, and needs a new operator answer.

Using `error_code` presence as the fresh marker: rejected. The fresh halt has the key today and the stale one does not, but decline-report 1a adds the code to the stale halt, which deletes the difference silently.

A new halt code for the stale case: rejected. More parts than one flag, and it changes a code that lock Q4 and the route docs already name.

### Evidence

- Operator, D1 answer, 2026-11-14: any fresh failure stops, remaining sites `not_run`, rerun continues them, declined site waits for the hand move as today.
- Practitioner, domain-lane `purchase-command.md` `## Taken` Q2 and Q4, 2026-11-12: a site halt is recorded and the next site runs; a `failed` log halts that site on every run until the operator moves it aside after review.
- Better-than-training, live code read 2026-11-14: `settleOutcome` and the stale `failed` branch in `runPurchase` both throw `CF_REGISTRATION_REJECTED`; the catch marks the rest `not_run` only for codes in `RUN_SCOPED_HALTS`, which does not hold it.

### Pitfalls

- P1: adding `CF_REGISTRATION_REJECTED` to `RUN_SCOPED_HALTS` silently ships 2b. Removed by the `fresh_failure` flag plus a test where a stale `failed` site-1 does not stop site-2 being bought in the same rerun.
- P2: a rerun loop that resends without operator review gets one fresh decline per run. Removed at the route level: the halt text names review before rerun, and the command itself never retries.
- P3: leaving "fresh" undefined for the reconcile path. Removed by defining fresh as first sight through `settleOutcome` and testing the `registering` log that reads `failed` (the existing C4 workflow-failed test already enters through reconcile).

### Unasked question

Q-a: should `action_required` also stop the run? It may hit every site using the same registrant contact, but D1 does not cover it.

## decline-report Q1: what do the halt texts carry?

### Pick: 1a

Carry Cloudflare's `error.code` next to the halt code in the fresh site message and in `site_halts`, and make the stale-log halt read code and message back from the log and name the step: review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun. Relay Cloudflare's words verbatim. Add no bank advice.

Reason: the operator acts on the halt text, not the JSON context. Today the fresh message carries only the message text and `site_halts` only the halt code, and the stale halt, which is the text the operator sees on every later rerun, carries no cause and no step at all. Without the cause in the stale text, the operator has to dig `attempts[].raw_reply` out of the log before the review Cloudflare requires.

Cost: one readback path over stored attempts, reusing `parseRegistrationStatus` on `raw_reply` values and taking the last attempt that parses to `failed`. Old logs whose attempts carry no `error` still get the step text with no code shown.

### Rejected

1b: rejected. It fixes the text seen once and leaves the text seen on every rerun causeless. The saving is small and the stale halt is where the hand move is decided.

### Evidence

- Operator, #628 in INTAKE.md, 2026-11-13: the billing cause only showed up through a separate status lookup because `error.code` was dropped.
- Better-than-training, live code read 2026-11-14: fresh halt context holds `error_code`; the `NETWORK_INCOMPLETE` aggregate in `runPurchase` builds `site_halts` from site id and halt code only; the stale branch's message has no cause and no step.
- Better-than-training, map-merged outside evidence, Cloudflare Registrar docs read 2026-11-13: inspect `error.code` and `error.message`, require user review before retrying, and `code` is a free string with no enum, so the text must carry it verbatim rather than map it.

### Pitfalls

- P1: an empty `error_code` renders as `CF_REGISTRATION_REJECTED ()`. Removed by appending the parenthetical only when the code is non-empty, tested with the `error: null` shape.
- P2: the only failed test reply puts the code in `result.context` with `error: null` (`statusWith` in `purchase-domains.test.ts`), so readback from `error` is unproven today. Removed by a hand-written negative reply in the #628 fragment's shape, `result.error` holding `code` and `message`, labelled quoted.
- P3: doc copies drift again. `per-network.md` section Halts lists workflow failures as site-scoped and `per-site.md` step 3 describes a supersede the command does not do. Removed by updating both texts in the same leaf.

### Unasked question

Q-b: when the run stops fresh, the thrown halt is the site halt itself, not `NETWORK_INCOMPLETE`. Should its top-level text also say the run stopped and name the `not_run` sites, or is the code in the site message plus `site_outcomes` enough?

## decline-report Q2: does a billing-tagged non-2xx POST reply count as the stop signal?

### Pick: 2a

No. It stays on the lock C2 pending path: the attempt is stored, the poll runs, and an unconfirmed end is `CF_REGISTRATION_PENDING` with the log `registering` and counted. Name this shape unproven in the leaf.

Reason: a non-2xx POST reply does not prove no registration was created. Lock Q4 writes `failed` only from a workflow `failed` reply. If the charge was really declined, the status poll is expected to reach `failed`, and the fresh-failure stop then fires on proven state. The reply is already stored as an attempt with its classified error, so a first real case leaves recorded evidence.

Cost: if a real billing rejection at POST level never creates a workflow, each site ends pending and the run continues. That risk is unproven, no recorded reply has this shape, and it is cheaper than the failure 2b invites.

### Rejected

2b: rejected. `classifyCloudflareError` tags billing by the substrings `billing` or `payment` anywhere in the body, and it is shared by every Cloudflare call through `cfApiRequest`. Treating that tag as a proven decline would let an unconfirmed registration be written off, and after superseding, a second POST could double-charge a domain that was in fact registered. A double charge is worse than pending sites.

### Evidence

- Practitioner, domain-lane `purchase-command.md` `## Taken` Q4 and C2, 2026-11-12: `failed` is written only from a workflow `failed` reply; any other reconcile outcome halts `CF_REGISTRATION_PENDING`, log kept and counted, never a POST.
- Better-than-training, live code read 2026-11-14: the registration POST in `runPurchase` stores a non-2xx reply as an attempt and always polls; `classifyCloudflareError` in `domain-purchase-core.ts` matches substrings in the raw body.
- Better-than-training, map-merged Proofs, 2026-11-13: no failed envelope is recorded on this machine, and signpost 5a requires recorded real replies for outside behavior.

### Pitfalls

- P1: a substring hit on an unrelated body stops or fails a run. Removed by not using the classifier as a stop signal.
- P2: the unproven shape turns out real and pending sites pile up. Not fully removed; reduced because the stored attempt, including `response_error`, gives the first occurrence as evidence to reopen this fork.

### Unasked question

Q-c: should a same-run `CF_REGISTRATION_PENDING` after this run's POST stop later POSTs? An unconfirmed charge is also a reason not to send more, but it is outside D1.
