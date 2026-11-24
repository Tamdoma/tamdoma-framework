# Blind notes, slot B: renewal-shown

Code read at origin/main 09f2d80419. Cloudflare pages read 2026-11-24. No Cloudflare API call made, no `.env` read.

System view. The stock is yearly renewal commitments: domains registered with auto-renew on. The inflow is the registration POST in `purchase-domains.ts` (`runPurchase`), which sends the literal `auto_renew: true`. The framework has no outflow: `admin-satellite-network-decommission/subroutines/connectors/retire-domain.md` forbids changing auto-renew. The operator's information about this stock is zero today. The gate prints names, accounts and caps only, and STATUS shows no price at all. Cloudflare's API defaults `auto_renew` to `false` and calls `true` "an explicit opt-in authorizing Cloudflare to charge the account's default payment method" (E4). So the framework makes an opt-in for the operator that the operator never sees.

## Q1. Where the renewal figure comes from, and what stops a higher renewal

### 1. Pick: (a), the gate reads live quotes

The gate runs `checkEarlyDomains` when a pending `new` site exists (the same condition as `capsRequired` in `approveSatelliteGate`). It prints registration and renewal per domain, both totals, and one line saying every domain is registered with auto-renew on and that the renewal figure is today's registry quote. It records each new site's quoted renewal in `purchase_approval.sites[]`. The purchase command compares the live renewal quote from its existing per-site domain-check to the recorded one and halts above it.

Reason:

- A1. One home for "what the operator was shown": the approval record. No stored copy on the ledger that can go stale.
- A2. The comparison costs no new call. `purchase-domains.ts` already holds the live quote before each POST, and `parseDomainCheckDomains` already parses `renewal_cost`. `assertPlannedDomainRegistrable` drops it when it builds `RegistrableQuote`.
- A3. It has a refresh path that already exists. A price rise halts as a stale approval and the operator re-approves at the gate, which re-quotes.
- A4. It moves a whole-set check (tokens present, names registrable, currency) to the moment the operator is present and no money is committed.

Cost:

- C1. The gate gains a Cloudflare dependency and needs the account tokens. Its launch line in `admin-satellite-approve/SKILL.md` (`## Process`) must load the env files the purchase command loads. Today the gate reads local files only.
- C2. One new field on `PurchaseApprovalSite` and in `ledger.schema.json` `$defs/purchase_approval` (which is `additionalProperties: false`).
- C3. `VerifiedName` and `RegistrableQuote` each carry renewal. Parse it once in `assertPlannedDomainRegistrable`, so a `new` domain with no finite positive renewal quote is not registrable.

Smallest shape I would defend:

- Reuse the halt code `PURCHASE_APPROVAL_STALE` for "live renewal above recorded". It is already run-scoped and its fix is already "re-approve". No new code name.
- Compare in cents, as `registration_cost_cents` does.
- Move the `liveLogSiteIds` derivation out of `check-domains.ts` (`runCheckDomains`) into the library so the gate, the manual check and the purchase preflight (route-preflight Q1) import one definition.

### 2. Rejected

- (b) Init stores quotes on the ledger. It puts the figure on STATUS, which is the page the operator reads before approving. That is its real strength. It fails on three points. It stores a Cloudflare fact as a second copy that ages for the whole walk between init and gate. It touches the most files (init, ledger types and schema, STATUS renderers, gate, purchase). It has no refresh path: when the registry price rises, purchase refuses every run and nothing rewrites the stored quote, because `check-domains.ts` writes nothing. A refresh would need a new write path to the ledger.
- (c) Fixed line, no figure. Least code. It does not meet signpost 7a ("the approval shows yearly renewal cost") and nothing stops a renewal above what was shown. It also misses the real risk class: TLDs with a cheap first year and a higher renewal pass the registration caps and commit a larger yearly charge.

### 3. Evidence

- E1. better-than-training, inspected code, 2026-11-24. `admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate`: no outside call, prints `purchase approval: site=name@account caps ...` after the caps check and immediately resolves the gate.
- E2. better-than-training, inspected code. `dev-cf-domain-purchase/libraries/early-check.ts` `checkEarlyDomains`: `verified.push` keeps `pricing.registration_cost` and drops `renewal_cost`. `arch-plan-satellite-network/scripts/init.ts` uses only `early.ok` and `early.problems`.
- E3. better-than-training, inspected code. `cast-satellite-status-report/scripts/gather-network-state.ts` has no price, cost or spend field. The operator types caps without the system showing any quote.
- E4. better-than-training, primary doc. Create Registration, https://developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/create/ : "Enable or disable automatic renewal. Defaults to `false` if omitted." "Setting it to `true` is an explicit opt-in authorizing Cloudflare to charge the account's default payment method" "up to 30 days before domain expiry". "Renewal pricing may change over time based on registry pricing." The body has no price or maximum-price field.
- E5. better-than-training, primary doc. Domain check, https://developers.cloudflare.com/api/resources/registrar/methods/check : `renewal_cost` is "Per-year renewal cost for this domain." "The values reflect the current registry rate, which can change over time." "Results are not cached; each request queries the registry".
- E6. better-than-training, recorded response. `dev-cf-domain-purchase/test/fixtures/recorded/domain-check-available.json` carries `pricing.renewal_cost` on a live reply (recorded 2026-11-07/11).
- E7. operator intake, unverified. #852: 10 of 10 registrations sent `auto_renew: true`, approval holds no renewal field.

### 4. Pitfalls

- R1. The printed figure reads as a fixed price. Cloudflare says renewal price can change (E4). Removed by a part of the option: the gate line says "today's registry quote".
- R2. Print-and-resolve in one command is weak "seeing". The operator types caps before any quote appears. Removed by a part of the option: the gate prints the table before `resolveCheckpointGate`, and the bound in the purchase command holds even if nobody reads the print. See MO1 for a stronger form.
- R3. An approval recorded before this change has no renewal on its sites. Removed by a done-criterion: a `new` site whose recorded renewal is absent halts as stale. No "skip when missing" branch, which would leave in-flight networks unguarded without saying so.
- R4. The gate now fails when Cloudflare is down or a token is missing. This is correct (the purchase would fail too), but the halt must print `earlyCheckProblemLines` so the operator sees the cause. Removed by a done-criterion.
- R5. The gate launched without env files reports `missing_token` for every account. Removed by a part of the option (C1) and by a check that already exists: `dev-cf-domain-purchase/test/check-domains.test.ts`, "every markdown launch line of the seven token readers carries the env-file launch rule". Add `resolve-gate.ts` to that list so its launch lines are held to the same rule.
- R6. `--from-recorded-intent` takes no caps and calls `approveSatelliteGate` without them. Order matters: the caps check must stay before the quote read so that path still halts `PURCHASE_CAPS_MISSING` with no outside call. Removed by a done-criterion.
- R7. Flaky test risk: none if the gate test injects the early check the way `init.ts` does (`deps.earlyCheck`). No test should reach Cloudflare.

### 5. Questions and options the fork misses

- NQ1. Which page does the operator read before typing the caps? If it is STATUS, a gate print arrives after the decision. One static sentence in STATUS's "Await operator approval" next-step text ("domains auto-renew yearly, the gate prints the quote") tells them before, with no figure and no stored copy.
- MO1. Make the caps bind renewal too. The gate has the quotes, so it can refuse to resolve when the summed registration quotes or the summed yearly renewal quotes exceed `max_network_spend`, or any account's exceed `max_account_spend`. Then the number the operator typed is a ceiling on every year, and an approval whose caps cannot buy the plan fails at the gate with zero spend instead of mid-run with `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` after some domains are bought.
- MO2. If the gate must stay offline, the fallback is cap-only: purchase charges `max(registration, renewal)` against the existing caps and the gate prints one fixed line. No figure is shown, so it does not meet 7a, but it bounds renewal with no new field and no new call.
- NQ2. Who closes the stock? The edit endpoint now exists: `PATCH /accounts/{account_id}/registrar/registrations/{domain_name}` with `{"auto_renew": false}`, "This endpoint currently supports updating `auto_renew` only" (https://developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/edit/). Decommission's `let_expire` mode records a decision and leaves renewal on. Out of this fork's scope, but it is the missing outflow.

## Q2. What the purchase log records about renewal

### 1. Pick: (a), no new call

`registration_response.auto_renew_requested` is written from the same constant the POST body sends, so the log cannot disagree with the request. The quoted `renewal_cost` goes in the log's `approval` block next to `registration_cost`. `auto_renew_returned` and `expires_at` are filled only from a reply that carries them.

Reason: the commitment is made by the request, and the request is the one thing the log does not record today. `attempts[]` keeps every raw reply but never the body sent.

Cost: one property added to the `approval` object in `data/purchase-log.schema.json` (it is `additionalProperties: false`), and the same on both log types in `domain-purchase-core.ts`.

### 2. Rejected

- (b) One GET of the registration after success. It is a new outside operation whose proof needs N2. Its value is small: Cloudflare's docs say the succeeded workflow status already embeds the registration resource (E9), and decommission needs the live setting at decommission time, not a copy that is a year old by then.

### 3. Evidence

- E8. better-than-training, recorded response. `test/fixtures/recorded/registration-status-succeeded.json` (recorded 2026-11-11): `context` holds only `domain_name`. `links.resource` points at the registration.
- E9. better-than-training, primary doc. Registration status, https://developers.cloudflare.com/api/resources/registrar/subresources/registration_status/methods/get : "For registrations, `context.registration` contains the resulting registration resource." The succeeded example shows `auto_renew` and `expires_at` inside it. E8 and E9 disagree.
- E10. better-than-training, primary doc. Get Registration, https://developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/get/ : returns `auto_renew` and `expires_at`. The page lists no token permission.
- E11. better-than-training, inspected code. `settleOutcome` in `purchase-domains.ts` writes `registration_response` with `terminal_status` and `attempts` only. The schema already declares `auto_renew_requested`, `auto_renew_returned` and `expires_at`.
- E12. better-than-training, inspected code. `admin-satellite-network-decommission/scripts/teardown-core.ts` `interface PurchaseLog` reads `auto_renew_returned` at the top level of the log, with `purchase_id` and `zone_id`. The live log puts it under `registration_response` and has no `purchase_id`.

### 4. Pitfalls

- R8. E8 and E9 disagree, so the "returned" reader may never fire, or the fixture may be out of date. Removed by a probe before handoff that needs no Cloudflare call: read `registration_response.attempts[].raw_reply` in gill's 10 purchase logs of 2026-11-23 for `context.registration`. If present, record one as a fixture and fill both fields from it. If absent, do not write a reader for a field no reply carries. The two fields stay absent and #852's "returned" half is stated as cut.
- R9. A `registering` log reconciled on a later run (`reconcileRegistering`) must still record `auto_renew_requested`. Removed by a part of the option: write it when the log is first written as `registering`, before the POST, where `approval` is written today.
- R10. Logs written before this change lack the field. Under signpost 8a they stay as they are. Removed by a done-criterion: the field is optional in the schema and no reader treats absence as `false`.
- R11. Redundant test risk. One assertion on the written log in the existing purchase-command test covers it. No new suite.

### 5. Questions and options the fork misses

- NQ3. Decommission reads a different shape (E12). Recording `registration_response.auto_renew_requested` does not reach `retire-domain`'s warning unless that reader imports the live log type. #852 says the gap "also affects decommissioning". Which leaf makes the two sides share one definition (signpost 3a), and should the warning key on `auto_renew_requested` when `returned` is absent?
- NQ4. `expires_at` tells the operator when the first renewal charge arrives (about 30 days before it, per https://developers.cloudflare.com/registrar/account-options/renew-domains/). If the operator wants that date, the gate line can say "first renewal charge about 11 months after purchase" with no call.
