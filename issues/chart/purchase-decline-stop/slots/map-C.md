# Opening map, slot C: purchase-decline-stop

HEAD 048383df93. Sources read 2026-11-13. Process text cited by section, code by path:line.

## Territory (verified at HEAD)

- One run per network is live: blueprint phase `per-site-domain-purchase` is `route: default` (.claude/workspaces/seo/blueprints/satellite-network-v2.md, section Domain Artifacts). Sites run sequentially in `runPurchase`; a site halt is recorded and the next site runs unless its code is in `RUN_SCOPED_HALTS` (.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:309, :468-479). `CF_REGISTRATION_REJECTED` is not in that set, so after a billing decline on site 1 the run still POSTs sites 2 to 5.
- A workflow `failed` reply writes the log `failed` and throws `CF_REGISTRATION_REJECTED`. `error_code` is in the halt context only (purchase-domains.ts:170). It reaches `site_outcomes[].context` in the log-path body, but the site message carries only `error.message`, and the `NETWORK_INCOMPLETE` aggregate carries only `site: CODE` pairs (purchase-domains.ts:493-494). The rerun halt from an existing `failed` log carries no `error_code` at all, only `_purchase_run_id` (purchase-domains.ts:370-372).
- Who reads the halt: no code parses `NETWORK_INCOMPLETE`. The reader is the route agent, which reads `outputs.log_path` and then each site's `current_state` and live log (subroutines/phases/per-network.md sections Halts and Route order), and the operator through that agent's report. The full failed envelope is already retained in the purchase log under `registration_response.attempts[].raw_reply`, so any message fix is about the summary surface, not about saving data.
- A decline can only be seen as a workflow `failed` today. A non-2xx registration POST is stored as an attempt and the poll proceeds (purchase-domains.ts:449-463). `classifyCloudflareError` can tag a body `billing-failure` and `CF_HOSTING_ACCOUNT_BILLING_FAILURE` exists (libraries/domain-purchase-core.ts:96, :219, :229-231), but the purchase loop never maps POST or domain-check failures through it. `parseRegistrationStatus` reads `result.error.{code,message}` and allows both to be null (domain-purchase-core.ts:653).
- Resume after `failed` is already locked (domain-lane purchase-command section Taken, Q4 and correction C2): the `failed` log halts every run until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`, matching Cloudflare's "failed requires user review before retry". The standing rule: never a second POST for a site without an operator step between. kit/quickref.md section Resume states this in one line and names no billing-specific step.
- Test gap: the one workflow-failed test passes `{code: 'registrar-rejected'}` into `context`, not `result.error` (test/purchase-domains.test.ts:51-54, :578), so the `error_code` path is unproven even as a hand-written negative input.

## Outside evidence

- Practitioner tier, the operator (INTAKE.md, #628): one card declined on two different accounts minutes apart, described as a recurring bank fraud-flag pattern on repeated small charges. Sites 3 to 5 were held back by hand. This is the only evidence that the card is shared across the network's accounts.
- Primary docs (Cloudflare Registrar docs, llms-full.txt, page updated 2026-09-16, read 2026-11-13): each account needs its own billing profile with a valid default payment method, it cannot be set up or read through the API, and "the account's default payment method is charged automatically". On `failed`: "inspect `error.code` and `error.message` before retrying", "Require user review before retrying", and the agent best practice is to "avoid silent loops that continue charging ahead without user review".
- Primary schema (cloudflare/api-schemas OpenAPI, read 2026-11-13): the registrar workflow error is `{code: string, message: string}` with no enum; the only example is `registry_rejected`. `billing_auth_failed` appears nowhere in the schema or the Registrar docs. A billing-reason enum exists on a different Cloudflare billing surface (`payment_declined`, `issuer_declined`, `insufficient_funds`, `expired_card`, `no_default_card`, and more) but nothing ties that namespace to workflow `error.code`.
- Primary docs (Cloudflare Billing, read 2026-11-13): an account may add an additional payment method that Cloudflare auto-retries when the primary fails. The text read does not state whether that retry covers Registrar registration charges.
- Own knowledge tier (the searches above found no issuer guidance): repeated authorization attempts after a decline can escalate an issuer fraud hold from a soft decline to a card block that needs cardholder contact to clear. Each extra POST in the run is one more authorization attempt against the same default method.

## Forks

`Blocks:` marks signpost 4a (section Taken, note 4a): a change to what stops or proceeds is the operator's decision and belongs on the needs sheet.

### F1. Does a decline stop the run, and how much of it?

- O1. A billing-coded workflow `failed` becomes run-scoped: record the site, mark the rest `not_run`, stop. Reuses the existing run-scoped machinery (purchase-domains.ts:468-478). Blocks: yes, sites that today get attempted no longer do. Later: if the code list in F2 misses a future Cloudflare code, the run silently keeps charging, and the stop looks safer than it is.
- O2. Any workflow `failed` becomes run-scoped, no keying. Blocks: yes, wider than O1. Matches Cloudflare's user-review rule for every `failed`, and the failed site already halts every later run until superseded, so the added cost is one rerun of the remaining sites. Later: one site's registry rejection (a bad name, a TLD rule) delays unrelated purchases, and names can be taken while the operator is away. Mitigated only partly because domain-check and caps re-run before every POST.
- O3. Stop only the remaining sites on the same account. Blocks: yes, for those sites. Later: wrong in the reported case, where one card sits on several accounts and the code cannot read any account's billing profile to learn that. It invites false safety exactly where the harm happened.
- O4. No stop, messages only (F3). Blocks: no. Later: keeps spending authorization attempts against a flagged card, which can turn a clearable hold into a card replacement, and the same card also carries `auto_renew: true` renewals for domains already bought (purchase-domains.ts:449).

### F2. If keyed (F1 O1), what counts as billing?

- O1. Exact set, starting with `billing_auth_failed` from #628. Blocks: yes, as part of F1. Breaks by omission as Cloudflare adds codes, since the schema publishes no enum.
- O2. Substring match on the code (`billing`, `payment`, `card`, `declin`), the same style `classifyCloudflareError` uses on bodies (domain-purchase-core.ts:219-227). Blocks: yes. Catches more, but a coincidental substring stops a run for a non-money cause.
- O3. No keying, which is F1 O2. Blocks: yes.
- All keyed options miss a `failed` reply whose `error.code` is null, which the parser permits. A keyed stop therefore needs F3 regardless, so the miss is visible in the report.

### F3. Where must `error_code` appear?

- O1. In the site message text and in the `NETWORK_INCOMPLETE` `site_halts` string, next to the halt code. Blocks: no, reporting only. Later: the route agent and the operator see the cause in the summary instead of digging the purchase log, which is the #628 contributing defect.
- O2. O1 plus the rerun-from-`failed`-log halt (purchase-domains.ts:370-372), which today cannot name the code without reading it back from `attempts[].raw_reply` or storing it when `failed` is written. Blocks: no. Storing it in the log may touch the purchase-log schema; reading it back adds a parse of a retained attempt. The leaf picks one.
- O3. Leave as is. Blocks: no. The code stays in `site_outcomes[].context` and the log attempts, where the summarizing report already missed it once.

### F4. Does a POST-level (HTTP) billing failure count as the same signal?

- O1. No. Key any stop only on the workflow `failed` shape, the one #628 recorded. A POST 4xx with a billing body and no workflow would surface as `CF_REGISTRATION_PENDING` after poll exhaustion, log kept `registering`, which is already the safe never-rebill outcome. Blocks: no addition beyond F1. Later: if Cloudflare ever declines at POST level, the run still attempts later sites, but each is guarded by its own `registering` log.
- O2. Also stop when `classifyCloudflareError` tags the POST reply `billing-failure`. Blocks: yes. No recorded reply proves this shape exists, and the classifier is a substring match on an error body. Building a stop on it is a documented guess, against signpost 5a's recorded-reply standard for outside behavior.

### F5. What does the retry after a cleared card need, beyond the existing supersede step?

- O1. Route and quickref text naming the billing case: check the billing profile on every affected account in the dashboard, clear the issuer hold, supersede each `failed` log, rerun. Blocks: no, instructions for an existing operator step. Later: prevents the common miss where the issuer is cleared but one account's default method is still the blocked card, since billing profiles are per account and set only in the dashboard.
- O2. Auto-supersede a billing-coded `failed` log on rerun. Blocks: yes, and it breaks the Q4 lock that a `failed` workflow waits for user review. Later: an unattended rerun re-charges a card nobody cleared. Not recommended.
- O3. Nothing. Blocks: no. The generic `failed` step already exists; the operator works out the billing part each time.

## Questions a bulk-registration practitioner asks first

- Q1. Is it one physical card on every pool account, or a card per account? This decides F1 O1/O2 against O3, and only the operator knows. The code cannot read it.
- Q2. After the first decline, does this issuer need a call before any later charge passes? If yes, every continued attempt is pure harm and F1 O4 is out.
- Q3. Does Cloudflare's additional-payment-method auto-retry cover Registrar charges on these accounts, and is a second method configured? If yes, a decline that still surfaces as `failed` means both methods failed, which strengthens the stop.
- Q4. Is a partial network (some domains bought, some not) acceptable to the deploy phase, or is all-or-nothing required? The blueprint already ends the phase incomplete unless every site is ready, so this is about operator tolerance, not a code gate.
- Q5. Are the charges themselves the trigger regardless of spacing? The API registers one domain per POST (purchase-domains.ts:449), so one run is still N charges back to back. Nothing in this chart changes that; if the issuer flags count per hour, even a perfect stop only limits the damage to one decline per run.

## Proofs a leaf needs

- External operations: none new. Any stop is local logic over `error.code` already parsed at domain-purchase-core.ts:653. No live Cloudflare call, no paid proof.
- Recorded replies on this machine prove only the succeeded workflow and domain-check shapes (test/fixtures/recorded/README.md). No failed workflow envelope is recorded in this repo, and a search of the local consumer clones found no `billing_auth_failed` record and no ethos network purchase logs. The `billing_auth_failed` envelope exists only as the quoted poll reply in INTAKE.md.
- Proof shape available today: a hand-written negative fixture built from the INTAKE quote plus the OpenAPI workflow-error shape, labelled documented, the same pattern domain-lane correction C6 used for negative replies. It can only drive a halt, never a success, so it does not breach the recorded-reply rule for success shapes. If slot A wants a recorded consumer reply instead, the source is the ethos consumer repo named in INTAKE.md, which is not on this machine.
- Test work: fix the failed-workflow stub to put the code at `result.error` (test/purchase-domains.test.ts:51-54), then assert per F1 pick: no registration POST for later sites after a billing `failed`, `not_run` outcomes present, and `error_code` in the site message and aggregate.

## Split call and the one operator decision

One leaf. The stop and the message change sit in the same two places, `settleOutcome` and the run loop's halt handling, and share one stub fixture. Two leaves would edit the same loop in sequence for no gain. Keep the criteria separable inside the leaf: the message criteria (F3) and the retry text (F5 O1) change no blocking behavior and can ship on any answer, while the stop criteria (F1, F2) wait on the operator.

The decision that is the operator's under signpost 4a: whether a billing decline (F1 O1, keyed per F2) or any workflow failure (F1 O2) stops the run, or neither (F1 O4). Everything else in this chart follows from that answer and needs no new proof, no live call, and no second leaf.
