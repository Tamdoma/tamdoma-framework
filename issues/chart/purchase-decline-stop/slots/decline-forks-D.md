# Fork notes D: purchase-decline-stop

Blind notes, slot D, 2026-11-14, HEAD 5ea2048d4a. Code read: `purchase-domains.ts` functions `pollRegistration`, `settleOutcome`, `reconcileRegistering`, `runPurchase` (the `RUN_SCOPED_HALTS` set, stale `failed` branch, catch block, `NETWORK_INCOMPLETE` aggregate), `domain-purchase-core.ts` (`DomainPurchaseHalt`, `classifyCloudflareError`, `cloudflareErrorToHaltCode`, `ParsedRegistrationStatus`), tests C4 and F10, per-network.md section Halts.

## decline-stop Q2. Does the stop survive a rerun?

**Pick: 2a.** D1's own text already answers it: "the rerun after you review continues them, and the declined site still waits for its failed log to be moved aside by hand, as today". 2a is that sentence. Cost: a rerun started before the card is fixed sends one more declined charge (the next pending site) and leaves one more failed log. Each such charge needs an operator-started run, so it is never a silent loop.

**Rejected: 2b.** It contradicts the settled D1 words and lock Q4 (stale `failed` is a site halt). Under "any failure" it also lets one registry rejection on one name hold four purchasable names and every targeted run until a hand move. It is a further change to what blocks, so it needs a new operator answer (signpost 4a).

### Fresh against stale: fewest parts

Facts: `CF_REGISTRATION_REJECTED` has exactly two throwers in the script, the `failed` branch of `settleOutcome` and the stale-log branch in `runPurchase`. `cloudflareErrorToHaltCode` also returns that code, but its only caller is the adoption zone lookup in the core, outside this loop. `settleOutcome` is the only writer of log `failed` (lock Q4).

**Pick S1: no second signal.** Add `CF_REGISTRATION_REJECTED` to `RUN_SCOPED_HALTS`. The stale-log branch stops throwing: it builds the same halt, pushes its `code`, `message` and `context` to `siteOutcomes`, and `continue`s. That is what the catch block does with it today, so stale behavior is unchanged. Every remaining throw of the code inside the loop then comes from `settleOutcome`, which is the definition of fresh: this run read the `failed` reply and wrote the log. Parts added: one set entry. No new code, flag, class or field.

"Fresh" includes the reconcile path. A `registering` log from an earlier run that reads `failed` now is news to this run, and the next site's POST would hit the same card. It stops the run too. Test C4 "workflow failed writes failed" already exercises this path with one site.

Rejected:
- S2, a `fresh: true` context field checked in the catch block: two parts (field plus a second condition), and context values are loosely typed.
- S3, a new halt code for the stale log: breaks lock Q4's wording, adds a `HALT_CODES` entry and more doc copies that already drift.
- S4, re-read the log in the catch block and compare status: an extra file read to recover what the throw site already knows.

Cost of S1: the rule "only `settleOutcome` throws this code in the loop" is implicit. Two tests pin it: (1) site-1 stale `failed` log plus site-2 pending gives site-2 a domain-check and POST, run ends `NETWORK_INCOMPLETE`; (2) site-1 fresh `failed` plus sites 2 and 3 pending gives zero further domain-check or POST calls, sites 2 and 3 `not_run`, run ends `CF_REGISTRATION_REJECTED`.

### `action_required`

**Not in the stop.** The resolved D1 words are "any fresh registration workflow `failed`". `action_required` is a different state: the log stays `registering`, nothing is written `failed`, and it has its own code. Nothing recorded ties it to the card. Adding it is a further change to what blocks, so it is the operator's call (see question below). Cloudflare's doc does group the two ("Stop polling on `action_required` and `failed`, and avoid silent loops that continue charging ahead without user review"), which is the case for asking.

**Evidence**
- Operator, D1 answer, 2026-11-14T08:38:23Z, door t3k (brief, section Settled).
- Better-than-training: live code at HEAD 5ea2048d4a, read 2026-11-14; lock Q4 and C2 in domain-lane `purchase-command.md` section Taken.
- Better-than-training: Cloudflare Registrar API page, https://developers.cloudflare.com/registrar/registrar-api/, fetched 2026-11-14. Five states, no `error.code` list, no `context.action` values, the "avoid silent loops" sentence quoted above.
- Model-knowledge: issuers escalate holds on repeated attempts after a decline (map-merged, section Outside evidence, vendor sources).

**Pitfalls**
- P1. A later throw of `CF_REGISTRATION_REJECTED` added inside the loop becomes run-scoped unnoticed. Removed by the two tests above.
- P2. The stopped run now ends with the site's own code, not `NETWORK_INCOMPLETE`. Any reader keyed on `NETWORK_INCOMPLETE` misses it. Removed by one test on the managed CLI log body (F11 shape) for a stopped run, and by updating per-network.md section Halts, which still lists "workflow failures" as site-scoped.
- P3. `not_run` sites with a `registering` log are not reconciled in the stopped run. Harmless: the rerun reconciles them. No change needed.
- P4. A hurried rerun produces one failed log per rerun. Removed by the stale halt text naming the review step (decline-report Q1).

**Question not asked:** Operator: should a fresh `action_required` (for example a registrant contact check) also stop the remaining sites? Default if unanswered: no, as today.

## decline-report Q1. What do the halt texts carry?

**Pick: 1a.** Under D1 a fresh failure stops the run with its own code, so it never reaches the `NETWORK_INCOMPLETE` aggregate. The only `CF_REGISTRATION_REJECTED` entries `site_halts` can hold after this change are stale-log ones. 1b would therefore improve a string that a fresh failure never appears in, and leave the rerun text ("failed and the log was not superseded") with no cause and no next step, which is the text the operator reads right before deciding to rerun. Cost: one read-back in the stale branch plus one fixture.

Shape:
- Fresh message: halt code, then Cloudflare's `error.code` in brackets, then `error.message` as today.
- Stale message: the last attempt in `registration_response.attempts` with `reply_state: "failed"`, its `raw_reply` passed through the existing `parseRegistrationStatus` (one parser per reply, lock Q1), code and message relayed verbatim, then the step: review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun.
- `site_halts`: code only in brackets, for example `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`, read from `context.error_code`. The message stays out of this one-line `; `-joined string.

**Rejected: 1b.** Reason above.

**Evidence**
- Better-than-training: catch block and aggregate at HEAD 5ea2048d4a. The run-scoped branch throws before the aggregate is built.
- Better-than-training: `pollRegistration` stores `raw_reply` and `reply_state` on every status attempt, so the cause is in the log already.
- Better-than-training: test helper `statusWith` sets `error: null` and puts the code in `context`, so the `result.error` path has no test (map-merged, section Agreed facts).
- Practitioner: #628 fragment `"error":{"code":"billing_auth_failed","message":"Failed to charge your payment method"}` (INTAKE, 2026-11-13). Unverified intake, the only real failed reply known.
- Better-than-training: Cloudflare billing page says Cloudflare does not know why a payment was declined (map-merged, updated 2026-05-29). Supports relaying verbatim with no bank advice.

**Pitfalls**
- P5. `error.code` is `string | null`. A null prints `()` or `(null)`. Removed by printing the bracket only when the code is a non-empty string, with a test for the null case.
- P6. A failed log with no readable failed attempt (hand-made, or the current C4 fixture, which has no attempts). Removed by a plain "cause not recorded in this log" clause. No guess, no status GET.
- P7. Fixture drift from the real shape. Removed by building the negative reply from the recorded succeeded envelope plus the #628 fragment, labelled quoted, as domain-lane did.
- P8. Doc copies. per-site.md step 3 describes a supersede the command does not do. The leaf fixes that sentence with the same step text, one wording in one place, referenced from the other.

**Question not asked:** Should the stopped-run message also say how many sites were left `not_run`? `site_outcomes` holds it, the one-line summary does not. I would add the count, since it changes no blocking behavior.

## decline-report Q2. Non-2xx POST reply tagged billing

**Pick: 2a.** Three reasons. Lock C2 says a non-2xx reply never proves non-charge, so the log stays `registering` and counted. `classifyCloudflareError` tags by substring ("billing" or "payment" anywhere in the body, any status), which would stop a run on an unrelated 5xx page that mentions payment. No recorded reply shows this shape, and signpost 5a asks for recorded real replies on outside behavior. The proven path still covers the likely case: after a non-2xx POST the status poll runs, and if the workflow reads `failed`, the D1 stop fires. Cost: if Cloudflare ever rejects a charge at POST with no workflow, the site ends `CF_REGISTRATION_PENDING` and the run goes on to POST the next site.

**Rejected: 2b.** It is a further change to what blocks with no evidence behind it, it needs a new operator answer, and it either reuses a substring classifier in a money path or changes a classifier other callers share.

**Evidence**
- Better-than-training: `classifyCloudflareError` body at HEAD 5ea2048d4a. Its only use is inside `cfApiRequest`. The purchase loop stores `response_error` on the attempt and reads no `kind`.
- Better-than-training: lock C2, domain-lane `purchase-command.md` section Taken.
- Better-than-training: Cloudflare Registrar API page, fetched 2026-11-14: no payment error codes, no POST-level decline shape documented.

**Pitfalls**
- P9. The unproven shape stays invisible. Removed by the leaf naming it unproven and by the attempt record already keeping the raw non-2xx reply. The first real case gives the recording that would justify 2b.
- P10. A reader assumes `CF_HOSTING_ACCOUNT_BILLING_FAILURE` (the code #628 reported from the old path) still exists in this flow. Removed by one line in per-network.md section Halts saying the purchase command reports a declined charge as `CF_REGISTRATION_REJECTED` with Cloudflare's code.

**Question not asked:** None.
