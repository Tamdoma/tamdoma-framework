# Opening map, slot A: purchase-decline-stop

HEAD 048383df93, 2026-11-13.

## Facts at HEAD

- F1 A registration workflow that ends `failed` becomes `CF_REGISTRATION_REJECTED`, site-scoped, with `error_code` in the halt context and `error.message` in the message text ("Reason: Failed to charge your payment method"): `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:158-171` (settleOutcome).
- F2 Run-scoped halts are a fixed set, `purchase-domains.ts:309-322`; every other halt records the site and the loop continues to the next site's domain-check and POST, `purchase-domains.ts:466-480`. The doc copy of the set is `subroutines/phases/per-network.md` section Halts.
- F3 The same code is thrown for a stale `failed` log on rerun, `purchase-domains.ts:369-372`. Making `CF_REGISTRATION_REJECTED` run-scoped as a whole would stop every rerun at the first site with a stale failed log, so sites after it never get bought. The fresh-POST failure needs its own code or its own branch.
- F4 `error_code` already reaches the run log: the log facts write `site_outcomes` with each halt's `context`, `purchase-domains.ts:555-566`. It is missing only from the `NETWORK_INCOMPLETE` summary (`site: CODE`), `purchase-domains.ts:490-496`, and the site message.
- F5 `CF_HOSTING_ACCOUNT_BILLING_FAILURE` exists in `HALT_CODES` (`libraries/domain-purchase-core.ts:96`) and is produced only from HTTP-level billing errors via `cloudflareErrorToHaltCode` (`domain-purchase-core.ts:229-236`), used by the zone lookup (`domain-purchase-core.ts:430`), not by the registration poll.
- F6 Retry after a failure: a `failed` log halts until superseded by hand (`kit/quickref.md` section Resume, `subroutines/phases/per-site.md` step 3). The halt message names no next step.
- F7 Blueprint runs the command once per network (`satellite-network-v2.md:81-83`, `route: default`), so the main #628 ask is delivered; the residual is only what happens after the first decline.

## Outside evidence

- better-than-training, Cloudflare Registrar API docs (developers.cloudflare.com/api/resources/registrar/subresources/registrations, searched 2026-11-13): a `failed` workflow is terminal; review `error.code` and `error.message` before retrying; do not auto-retry without user review; the payment method is set per account in the dashboard, not by API. `billing_auth_failed` is not listed in any public page found (search "billing_auth_failed" Cloudflare, none). The workflow error-code set is therefore open.
- practitioner/vendor docs (Stripe "Understanding declines", Solidgate "Retrying declined charges", Chargebee `decline_rate_limit_exceeded`, searched 2026-11-13): repeated attempts on a card after a decline raise issuer fraud scoring and can lock the card; only the cardholder can clear it with the issuer. Matches the operator's report (two declines four minutes apart on two accounts, same card).

## Forks

K1 · What stops the run after a registration fails?
- K1a (A recommends) Any fresh-POST registration workflow that ends `failed` stops the run: a new run-scoped code (or the existing `CF_HOSTING_ACCOUNT_BILLING_FAILURE` for billing-coded ones and a run-scoped fresh-failure code otherwise), remaining sites `not_run`. The stale-failed-log path stays site-scoped (F3). No list of Cloudflare codes to maintain. Cost: a rare domain-specific failure (domain-check passed seconds earlier) also pauses the other sites until rerun. Later risk: none on spend; a rerun resumes the rest.
- K1b Only a billing-coded `error.code` stops the run (exact `billing_auth_failed`, or a match on billing/payment words like `classifyCloudflareError`). Cost: depends on an undocumented code set; an unseen decline code keeps charging the card. Later risk: string list drift.
- K1c No stop; only report the code. Leaves the fraud-flag pattern the operator reported.
- Signpost 4a: K1a and K1b add a stop to the purchase lane, the same kind of change as the domain-lane N4 item ("setup stops when ... ", listed as a change to what blocks). This is the operator's decision and a needs-sheet row, not A's pick.

K2 · What does the operator see and do after the stop?
- K2a (A recommends) The halt message and the `NETWORK_INCOMPLETE` summary carry `error_code` and the next step: clear the card with the issuer, move the failed log to `08-domain/superseded-<file>.json`, rerun. Manual move stays because Cloudflare says a failed workflow needs user review (no auto-retry).
- K2b A flag that supersedes failed logs automatically on rerun. Adds a mode and contradicts the review rule.

## Proofs a leaf needs

- No full failed registration-status envelope is recorded on this machine (searched `~/Work` for `billing_auth_failed`, none). The #628 body carries the real `result.state`/`error` fragment; the ten recorded success envelopes (MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9, domain-lane C7) give the envelope shape. A hand-built negative input from those two is the same standard domain-lane used (purchase-command C1 to C7). No live call: a real decline cannot be produced free, and the sandbox charges nothing so it cannot decline.

## Split

One leaf in the framework repo: the stop, the message and the doc copy of the run-scoped list change together and are checked by one run-loop test.

## Pitfalls

- P1 Run-scoping the shared code stalls every rerun (F3): removed by a separate fresh-failure branch.
- P2 Doc and code lists of run-scoped halts drift (F2): the leaf edits both, or the doc points at the code.
- P3 Sequential order means site 1's decline still happens once per run: accepted, the operator's report needs the second charge not to happen.
