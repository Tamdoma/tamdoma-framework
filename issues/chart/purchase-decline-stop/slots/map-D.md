# Opening map, slot D: purchase-decline-stop

HEAD 048383df93, read 2026-11-13. `S` = `.claude/skills/dev-cf-domain-purchase`.

## Findings

- F1. A `failed` workflow writes the log `failed` and throws `CF_REGISTRATION_REJECTED` with `Reason: <error.message>` in the text and `error_code` in context only (S/scripts/purchase-domains.ts:158-170). That code is not in `RUN_SCOPED_HALTS` (:309-322), so the loop records the site and continues to the next POST (:476-477).
- F2. `RUN_SCOPED_HALTS` is keyed by halt code (:468). The fresh failure (:169) and the stale failed log on a rerun (:365-367) throw the same code. Any stop that treats them differently needs a second signal: a new halt code, or a condition beside the set.
- F3. The stale-log halt carries no cause: no `error_code`, no reason, no step (:366). The cause survives only inside `registration_response.attempts[].raw_reply` in the log. On a rerun a billing decline and a registry rejection read the same.
- F4. `NETWORK_INCOMPLETE` text and `site_halts` list `site: CODE` only (:493-494). The full context does reach the log body through `site_outcomes` (:544-556). So `error_code` is on disk but not in any line a reader sees first.
- F5. Readers: the route worker, told that halts are "recorded in `outputs.log_path` through log facts" (S/subroutines/phases/per-network.md, section Halts). The blueprint phase has `checkpoint: false` and no halt handling of its own (.claude/workspaces/seo/blueprints/satellite-network-v2.md:81-84). The operator gets what the worker relays from `summary` and `site_outcomes`. I did not trace an orchestrator reader beyond the log file.
- F6. No test exercises `result.error`. The one failed-workflow test puts `code` in `context` with `error: null` (S/test/purchase-domains.test.ts:51-54, :577). The `error_code` path is untested today.
- F7. A non-2xx POST reply never fails a site. It is stored as an attempt, then the status poll runs, and it ends `CF_REGISTRATION_PENDING` with the log `registering` and counted in spend (:449-463, lock C2). `classifyCloudflareError` tags `billing-failure` by substring `billing` or `payment` in the body (S/libraries/domain-purchase-core.ts:219-227), and the command never reads that tag.
- F8. One site maps to one account (`accountFor`, :341). The incident had 5 sites on 5 accounts, with declines on two accounts 4 minutes apart (INTAKE.md, Observation). Nothing in config or code records which card an account bills.
- F9. Doc drift already present: `PURCHASE_CAPS_MISSING` is in the set (:321) and missing from per-network.md section Halts. per-site.md step 3 says a failed log supersedes "only when a newer log exists", which the command does not do (:365-367).

## Outside sources

- Cloudflare, Troubleshoot failed payments (updated 2026-05-29, read 2026-11-13): "each domain is charged as a separate transaction", "Your credit card company may flag these charges as fraud", "Cloudflare's payment system does not know why a payment was declined". Causes listed include incomplete 3D Secure and bank rate limiting of Cloudflare payments. After a fix, allow up to 24 hours. Automatic retries are described for renewals only. https://developers.cloudflare.com/billing/troubleshoot/troubleshoot-failed-payments/
- Cloudflare, Registrar API page (updated 2026-09-16, read 2026-11-13): on `failed`, "inspect `error.code` and `error.message` before retrying". No error code is listed. One `domain_name` per registration call. The account's default payment method is charged, and a billing profile cannot be set through the API. https://developers.cloudflare.com/registrar/registrar-api/
- `billing_auth_failed` is documented nowhere I found (2 searches, the Registrar page, the registration-status reference page, which rendered without its schema). Its only source is the fragment quoted in #628. Whether `auth` means bank authorization or 3DS authentication is unknown.
- Retry practice, trade sources and not a named practitioner (read 2026-11-13): immediate retries after a soft decline fail again, wait 24 to 72 hours, and card networks cap repeat attempts (Mastercard fees past 10 attempts on one card in 24 hours). https://solidgate.com/blog/how-to-manage-card-declines-and-recover-lost-revenue/ and https://ordwaylabs.com/blog/failed-payment-retries-strategies/. No named practitioner on Cloudflare bulk registration found in 3 searches.
- Not found: whether one card across several Cloudflare accounts is treated as one merchant stream by the issuer, and whether a declined attempt leaves an authorization hold.

## Forks

### K1. What stops the run after a failed workflow

All three options change what blocks (sites 2 to N are attempted today), so each is the operator's decision under 4a.

- O1. Only `error.code === "billing_auth_failed"`. Later risk: the string is undocumented and seen once. A second billing code (expired card, insufficient funds) passes through and sends N declines to a flagged card.
- O2. Any fresh `failed` workflow stops the run. No code list. It matches the lock "failed requires user review before retry". Later risk: a non-billing rejection on one name holds the other sites for one rerun. That case is narrow, since domain-check passes just before each POST (:397-407).
- O3. A code family (`billing_*`). It guesses a naming rule nobody documented.

Recommendation: O2. A wrong stop costs one rerun. A wrong continue costs more declines on a card the bank is already watching.

### K2. What a rerun does after the stop

- O1. Only the run that observes the failure stops. A stale failed log stays site-scoped as today (lock Q4), so the rerun skips past it and tries the remaining sites. Each run sends at most one declined charge. Not a new block.
- O2. A failed log with a billing cause blocks every run until superseded. A block change. It needs the cause read from the log (F3), and one hand step stands between the operator and every other site.
- O3. A handoff input that confirms the card is cleared. A new input and a new refusal. A block change.

Recommendation: O1. The rerun is the operator's signal, and the bound of one decline per run holds without a new record. Constraint: F2.

### K3. What the messages carry

None of these changes what blocks.

- O1. Add `error.code` to the fresh site message and to `site_halts` (`site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`), plus the `not_run` site ids in the run halt text.
- O2. O1, and the stale-log halt (:366) reads code and message back from the log's last attempt and names the step: review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun.
- O3. O2, and a billing-specific sentence (bank call, 24-hour wait).

Recommendation: O2. O3 states a cause Cloudflare itself says it does not know. Relay code and message verbatim. Later risk for O1 alone: the cause is lost on the second run, which is when the operator acts.

### K4. A decline that arrives as a non-2xx POST reply (F7)

- O1. Leave it. Lock C2 stands, and no reply shows Cloudflare declining this way.
- O2. Stop the run on a POST reply tagged `billing-failure`. A block change resting on a substring match and no evidence.

Recommendation: O1, named as unproven in the leaf.

## Practitioner questions

- Q1. Is one card the default payment method on every pool account? If not, a run-wide stop is broader than needed, at the cost of one rerun.
- Q2. Does the operator warn the bank before a run of N charges of about USD 11? The separate charges cannot be removed: one name per call, one transaction per domain. The stop bounds the damage, it does not prevent the flag.
- Q3. How long after the bank clears the card is a retry safe? Cloudflare says up to 24 hours after a payment fix.
- Q4. Does an incomplete 3DS challenge surface as `failed` or as `action_required`? A bank call does not fix a 3DS failure.
- Q5. Does a declined attempt leave a hold on the card?
- Q6. Auto-renew is on (`auto_renew: true`, :447). The same card meets N renewals a year later, outside this command.

## Pitfalls over the lifetime

- R1. A code-keyed stop (K1 O1) goes stale silently when Cloudflare renames or adds codes.
- R2. Making the stale failed log run-scoped (K2 O2) can lock a network behind one name that will never register.
- R3. The `site_id` route still lets a worker buy sites one by one, minutes apart, which recreates the #628 pattern. Nothing blocks it.
- R4. Four texts describe halts: per-network.md section Halts, per-site.md step 3, quickref.md section Resume, and the `RUN_SCOPED_HALTS` comment. They already disagree (F9). The leaf must change them together.
- R5. A test that only checks the halt code would pass with the cause still missing. Assert on `site_outcomes` and message content, and that no POST follows the failure (F6).
- R6. The failed log is excluded from spend. A message must not say "nothing was charged" beyond what the `failed` state proves.

## Proofs

- External operations a leaf needs: none. No Registrar call and no grant.
- Needed reply: a `failed` registration-status envelope with `result.error.code` and `result.error.message`. Nothing on this machine records one. `S/test/fixtures/recorded/` holds two domain-check replies and the succeeded status only, and a search of `~/Work/personal/MDConsultingNY` found no failed reply. It stays a hand-written negative input under lock C6, shaped from the recorded succeeded envelope plus the #628 fragment, and labelled quoted, not recorded.
- If the ethos-training-academy repo holds the raw status reply in its logs, copying it in anonymized (N6) would upgrade the proof. It is not cloned here.

## Split

One leaf. The stop and the messages change the same catch block, the same halt and the same tests. The stop criteria wait on the operator's answer to K1 and are cuttable. K3 O2 can ship alone if the answer is no.
