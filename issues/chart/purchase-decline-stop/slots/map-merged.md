# Opening map, merged: purchase-decline-stop

HEAD 048383df93, 2026-11-13. Blind maps: [A](map-A.md), [B](map-B.md), [C](map-C.md), [D](map-D.md). Tags name the slots whose own map holds the line.

## Agreed facts

- One run per network is live (`satellite-network-v2.md` phase per-site-domain-purchase, `route: default`); the #628 main ask is delivered (A,B,C,D).
- A fresh workflow `failed` writes the log `failed` and throws `CF_REGISTRATION_REJECTED`, site-scoped, `error_code` in context only, `error.message` in the text (`purchase-domains.ts:158-171`); the loop continues to the next site's domain-check and POST (`:309-322`, `:466-480`) (A,B,C,D).
- The stale failed log on rerun throws the same code with no cause and no next step (`:369-372`); a stop that treats the two differently needs a second signal (A,B,C,D). The cause survives only in `registration_response.attempts[].raw_reply` (B,C,D).
- `error_code` reaches `site_outcomes[].context` in the log body (`:555-566`) but not the `NETWORK_INCOMPLETE` text or `site_halts` (`:490-496`) (A,B,C,D).
- A non-2xx registration POST never fails a site: stored as an attempt, then the poll ends `CF_REGISTRATION_PENDING`, log `registering`, counted (lock C2) (B,C,D). `classifyCloudflareError` billing tagging exists but the purchase loop never uses it (A,B,C,D).
- The only failed-workflow test puts the code in `context` with `error: null` (`test/purchase-domains.test.ts:51-54`, `:577`), so the `result.error` path is untested (C,D).
- Doc copies of the halt list already drift: `PURCHASE_CAPS_MISSING` missing from per-network.md section Halts; per-site.md step 3 describes a supersede the command does not do (B,D; A P2).
- One site maps to one account; nothing records which card an account bills (B,C,D).

## Outside evidence

- Cloudflare Registrar API docs and OpenAPI `registrar-api_workflow_error` (read 2026-11-13): `failed` is terminal; inspect `error.code`/`error.message` and require user review before retrying; agents should avoid loops that keep charging without review; error `code` is a free string, example `registry_rejected`, no enum; `billing_auth_failed` documented nowhere (A,B,C,D).
- Cloudflare billing troubleshooting (updated 2026-05-29): each domain is a separate transaction; card companies may flag them as fraud; Cloudflare does not know why a payment was declined; allow up to 24 hours after a fix (B,D).
- Payment vendor guidance (Stripe, Solidgate, Chargebee, Mastercard repeat-attempt fees) and one first-hand bulk transfer report (HN 2020-07-27): repeated attempts after a decline escalate issuer holds; only the cardholder clears them (A,B,C,D). No named practitioner on Cloudflare bulk registration found (B,D).

## Forks

1. Which failure stops the remaining sites? Any fresh workflow `failed` (A,D recommend; C lists it as matching Cloudflare's review rule), exact `billing_auth_failed` (B recommends), a billing word or prefix match (offered by B,C,D, recommended by none), same-account only (C, rejected: the reported case is one card across accounts), no stop (rejected by all). Every stop option is a change to what blocks under signpost 4a, the operator's decision (A,B,C,D).
2. Does the stop survive a rerun? Only the run that sees the decline stops; the stale failed log stays site-scoped, at most one decline per run (D, A F3); a failed billing log holds the whole network, targeted runs included, until superseded (B, as the option if the operator wants a network hold). B's hold is a further change to what blocks; D's is not.
3. What do reports carry? `error_code` in the site message and `site_halts` (A,B,C,D); the stale-log halt reads code and message back from the last attempt and names the step: review, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun (B,C,D); relay Cloudflare's code and message verbatim, no invented bank advice (D); route and quickref text for the billing case, including that each account's billing profile is set only in its dashboard (C). Not a change to what blocks (A,B,C,D).
4. POST-level billing replies: leave them on the C2 pending path, named as unproven (C,D); B warns that changing the shared classifier disturbs other connectors.
5. Auto-supersede after a decline: rejected by all (breaks lock Q4 and Cloudflare's review rule).

## Proofs

No external operation and no grant: the stop and the reports are local logic over the already-parsed `result.error` (A,B,C,D). No failed envelope is recorded on this machine; the proof is a hand-written negative input from the recorded succeeded envelope plus the #628 fragment, labelled quoted, as domain-lane did for negatives (A,B,C,D). The ethos consumer repo is not cloned here; an anonymized raw reply from it would upgrade the proof (B,C,D).

## Split

One leaf in the framework repo (A,B,C,D): the stop, the reports and the doc copies change the same catch block, halts and tests. The report criteria change no blocking behavior and can ship on any answer to fork 1 (C,D).

## Points where slots differ

- Fork 1: any fresh failure (A,D) against exact code (B). B's reason: a registry rejection on one name strands purchasable names. A,D's reason: the code set is open and undocumented; a wrong stop costs one rerun, a wrong continue costs more declines on a watched card.
- Fork 2: per-run stop (D, A) against network hold (B, only if the operator wants it).
- Practitioner questions only the operator can answer: is one card the default on every pool account (B,C,D); does the issuer need a call before any later charge passes (C).
