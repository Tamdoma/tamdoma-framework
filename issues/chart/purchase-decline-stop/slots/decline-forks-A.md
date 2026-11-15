# Fork notes A: decline-stop Q2, decline-report Q1 and Q2

Written before reading any peer return. HEAD 5ea2048d4a; `purchase-domains.ts` unchanged since the map (048383df93).

## decline-stop Q2

- Pick 2a. Reason: D1 answered a stop for the run that sees the failure; the stale log already halts its own site on every run (lock Q4), so a rerun cannot charge that card for that site again and sends at most one new decline (the first site it reaches). Signpost 3a and 4a: no new refusal, no new record. Cost: on a card that stays blocked, each rerun can spend one more decline on the next site.
- Rejected 2b: a network-wide hold is a further change to what blocks with no operator answer, and it also blocks a targeted `site_id` run on a different card.
- Fresh against stale, fewest parts: the stale branch (`runPurchase`, `log.status === "failed"`) stops throwing `CF_REGISTRATION_REJECTED` and throws a new site-scoped code `PURCHASE_LOG_FAILED`, matching the `PURCHASE_LOG_*` family for "the log blocks this site"; the fresh throw in `settleOutcome` keeps `CF_REGISTRATION_REJECTED` and that code joins `RUN_SCOPED_HALTS`. One code added, one set entry, no flag on the halt object and no catch-block branch. `settleOutcome` is reached both after a new POST and on reconcile of an earlier run's `registering` log; both read a workflow `failed` for the first time in this run, so both stop, which matches D1 ("a fresh Cloudflare registration ends `failed`").
- `cloudflareErrorToHaltCode` returns `CF_REGISTRATION_REJECTED` as its default for any other 4xx (`domain-purchase-core.ts`). In `purchase-domains.ts` the POST error is stored as an attempt and the reconcile non-2xx maps to `CF_REGISTRATION_PENDING` first (lock C2), so the default is not reached from the purchase loop today. Pitfall: if a future path maps a 4xx through it, it would stop the run. Removed by: the leaf's design names that only `settleOutcome` may throw the run-scoped code, and Open for the plan: confirm no other throw of `CF_REGISTRATION_REJECTED` reaches the catch block.
- `action_required`: out. D1 says "ends `failed`"; `action_required` (`CF_REGISTRATION_ACTION_REQUIRED`) is a request for a user step, not a charge result, and stopping on it is an unanswered change to what blocks (4a). Recorded only.
- Evidence: better-than-training, `purchase-domains.ts` `settleOutcome`, `runPurchase` (read 2026-11-14); test `C4: workflow failed writes failed and reruns halt until superseded` asserts the stale rerun code, so it changes with the fix (signpost 3a: a test that encodes today's behavior changes with it). Cloudflare Registrar API docs, `failed` terminal, review before retry (map, read 2026-11-13).
- Pitfalls: (1) a test of the stop that never builds a `result.error` (today's only failed fixture has `error: null`) proves nothing about the code relay. Removed by a done-criterion input carrying `error: { code: "billing_auth_failed", message: "Failed to charge your payment method" }`, the #628 fragment, labelled quoted. (2) Earlier site-scoped failures in the same run vanish from the message when the run-scoped throw replaces `NETWORK_INCOMPLETE`. Removed by: the run-scoped halt keeps `site_outcomes` (existing), and the fresh halt's text lists the `not_run` sites.
- Question not asked: none.

## decline-report Q1

- Pick 1a. Reason: the intake's second defect is exactly this (code lost from message and summary); the stale halt is what the operator reads on the rerun, so it must carry the cause and the step. Cost: one read-back of the last status attempt.
- Read-back source, fewest parts: the log already stores every status reply raw in `registration_response.attempts[].raw_reply`; the stale branch parses the last attempt with the existing workflow parser and takes `error.code` and `error.message`. No new log field (no schema change). When the last attempt holds no readable error, the text says the cause is not recorded and still names the step.
- Fresh message: `The registrar workflow for <domain> failed: <code>: <message>. Sites not run: <ids>. Step: review the cause with Cloudflare and the card issuer, move 08-domain/purchase_log.json to 08-domain/superseded-<domain>-<utc>.json, rerun.` `site_halts` entries add ` (<code>)` when the site's context has a non-empty `error_code`. No bank advice beyond Cloudflare's own text (Cloudflare billing troubleshooting: Cloudflare does not know why a payment was declined).
- Rejected 1b: leaves the rerun halt without cause or step, which is what the operator meets after the stop.
- Doc copies: per-site.md step 3 describes a supersede the command never does, and per-network.md `## Halts` lacks `PURCHASE_CAPS_MISSING` (map, B,D). Both are edited with the new code and run-scoped entry, since they would otherwise describe the stop wrong.
- Pitfalls: the message format pinned by a test as exact text would break on wording. Removed by: the criterion asserts the code, the message text and the step's target path appear, not the sentence.

## decline-report Q2

- Pick 2a. Reason: signpost 5a, documented shapes alone never count; no recorded reply shows a billing-tagged non-2xx POST. Lock C2 already keeps such replies on the pending path with no second POST, so the money risk is bounded. Cost: if Cloudflare ever declines at POST time, the run continues to the next site until the poll ends pending; recorded in the leaf as unproven.
- Rejected 2b: changes the shared classifier other connectors use (B, map), on an unrecorded shape.
- Question not asked: none.
