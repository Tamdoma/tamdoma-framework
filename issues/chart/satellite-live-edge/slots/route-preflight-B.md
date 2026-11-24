# Blind notes, slot B: route-preflight

Code read at origin/main 09f2d80419. Cloudflare pages read 2026-11-24. No Cloudflare API call made, no `.env` read.

System view. The stock here is obligations with no executor: a catalog row, a checklist line and a 37-line subroutine that no route names and no script calls. Each one gives false assurance and produces reports like #853. Wiring the text adds a flow of operator confirmations to every run, one set per account, which does not predict a decline and trains rubber-stamping. The sensor that reads payment state truthfully already exists: the first registration POST, which fails with zero spend and stops the run (#628).

## Q1. What "the purchase route runs its own preflight" runs

### 1. Pick: (a), code with no operator stop, and delete the prose preflight

Before the purchase loop, `runPurchase` runs `checkEarlyDomains` over the sites that will POST in this run and halts run-scoped with zero spend on any problem. `validation/preflight.md`, its catalog row, the checklist line and the three `operator_confirmation_required` entries go.

Reason:

- A1. It checks a property no per-site check can: all-or-nothing before any spend. Today a missing token for account 7 or a name taken since init shows up after sites 1 to 6 are bought. `earlyCheckProblemLines` says there is no supported rename on an existing ledger, so a partly bought network is the expensive outcome.
- A2. It is one call to a function that init and the manual check already share. No second definition.
- A3. The confirmations in `preflight.md` prove nothing an API or the POST does not. #853 says so itself.
- A4. The human-only conditions already have one home: `kit/quickref.md`, "Each hosting account needs these real-world conditions" (enroll, accept terms, default payment method, privacy defaults, token scopes). Deleting `preflight.md` leaves that list as the single statement.

Cost: one more domain-check call per account per run. A decline still appears only at the first POST.

Smallest shape I would defend:

- Reuse `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` as the halt. It is in the halt-code list in `domain-purchase-core.ts` and in `test/run-fixtures.ts`, and only `preflight.md` uses it. The new step is exactly what the name says, so no new code name is added and no dead one is left.
- Thrown before the loop, it needs no entry in `RUN_SCOPED_HALTS`. Every site reports `not_run`.
- Use the one `liveLogSiteIds` derivation now in `check-domains.ts` `runCheckDomains`, moved to the library.

### 2. Rejected

- (b) Wire `preflight.md` as written. It adds an operator stop per account to every network, which the standing design forbids ("a per-item operator stop never stands in for a check"). The confirmation does not prove a charge succeeds. It also revives the `operator_confirmation_required` and browser-automation branches, more moving parts for no detection.
- (c) (a) plus a billing read. Correction to the fork's premise: `kit/quickref.md` and `.claude/docs/secret-env-operator-setup.md` (`## Satellite Network Registrar Tokens`) both tell the operator to mint tokens with "Registrar Edit, Account Read, Billing Read, Zone Edit, and DNS Edit", so the scope may be held, and `GET /accounts/{account_id}/payment-methods` accepts `Billing Read` (E6). I still reject it. It detects "no default method" and "expired card" but not a bank decline, which is what gill's `billing_auth_failed: Failed to charge your payment method` may have been. The first POST already catches all three with zero spend. It is a new outside operation whose proof needs N2, and real token scopes differ from the quickref list (#855 lists a different set on everis).

### 3. Evidence

- E1. better-than-training, inspected code, 2026-11-24. `subroutines/phases/per-network.md` (`## The purchase command`) never names preflight. `scripts/purchase-domains.ts` `runPurchase` goes from the approval check into the per-site loop.
- E2. better-than-training, inspected code. Readers of `data/empirical-verification-decisions.json`: `validation/preflight.md` and `connectors/cf-zone-resolve.md` ("Read ... at startup"). No `.ts` file reads it. `preflight_notes` is declared on both log types and in the schema, and nothing writes it.
- E3. better-than-training, inspected code. `settleOutcome` throws `CF_REGISTRATION_REJECTED` with Cloudflare's error code on a failed workflow. The code is in `RUN_SCOPED_HALTS`, so the run stops and the rest report `not_run`.
- E4. better-than-training, primary doc. Registrar API overview, https://developers.cloudflare.com/api/resources/registrar/ : "the account must have a billing profile with a valid, current default payment method" "This cannot be set up via API". "If no default exists and no contact is provided, the request fails." "Dashboard settings currently provide the only way to manage address book entries."
- E5. better-than-training, primary doc. Create Registration, https://developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/create/ : "Use `POST /domain-check` immediately before calling this endpoint to confirm real-time availability and pricing." "All successful domain registrations are non-refundable".
- E6. better-than-training, primary doc. List payment methods, https://developers.cloudflare.com/api/resources/accounts/subresources/payment_methods/methods/list : accepted permissions `Billing Write`, `Billing Read`. Items carry `default` and `expiration_date`.
- E7. operator intake, unverified. #853: r1 on 2026-11-19 stopped on site 1 with 0 USD spent, r2 on 2026-11-23 registered all 10. No log lists `validation/preflight`.

### 4. Pitfalls

- R1. Reruns read the network's own registered names as `domain_unavailable` and lock a half-finished run. Removed by a part of the option: the work set excludes every site that has a live `purchase_log.json`, which is what `checkEarlyDomains` already does with `liveLogSiteIds`. Done-criterion: a rerun after one `registered` site and one `failed` site passes the preflight in the existing purchase-command test.
- R2. A site with a pre-POST `planned` or `approved` log is skipped by the preflight but still POSTs. The per-site check before its POST still guards it (Q2a), so nothing is unguarded.
- R3. A fully ready surface must still make no call and need no approval. Removed by a part of the option: `checkEarlyDomains` returns `ok` with no call when the work set is empty. Place the preflight after the existing `workSet.length === 0` return.
- R4. Deleting three entries from the decisions JSON breaks its schema if the schema requires them. Removed by a probe before handoff: validate the edited file against `empirical-verification-decisions.schema.json`. See MO1.
- R5. Other prose still promises a pre-purchase verification: `SKILL.md` Step 1 ("Verify ... per-account settings exist before mutation") and `kit/quickref.md` ("must be ready before the purchase pass, but the agent should verify"). Removed by a done-criterion: each sentence either names the code step or goes.
- R6. Token present is not token valid. A revoked token surfaces as `could_not_verify` from the domain-check, which the preflight already reports per name. Nothing to add.
- R7. Test redundancy. `checkEarlyDomains` is already covered in `test/check-domains.test.ts` (taken name, live-log skip, missing token, unreadable reply). The purchase test needs one case: a preflight problem means no POST and no log written.

### 5. Questions and options the fork misses

- MO1. Delete the whole decisions file, not three entries. After the cut it holds `auto_zone_branch: blocked_pending_smoke_test`, one documented endpoint path and a note that it is "documentation-shaped only". No script reads it (E2), and `cf-zone-resolve` is served by `scripts/domain-ready.ts` now. If `cf-zone-resolve.md`'s "read at startup" line drives nothing, the file, its schema and that line go together.
- MO2. Delete `preflight_notes` from both log types. Nothing writes it (E2) and #853 found it in none of 10 logs. Keep the schema property only if an older recorded log carries it.
- MO3. Let the preflight also sum the verified quotes against the caps, using `sumPriorSpend` and `assertPurchaseWithinCaps` as the loop does. It turns "caps cannot buy the plan" from a mid-run `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` with some domains bought into a zero-spend halt. If renewal-shown MO1 puts this check at the gate, do it in one place only, and the preflight is the later and safer one.
- NQ1. Two human-only conditions in Cloudflare's docs are missing from the quickref list: a default address-book registrant ("If no default exists and no contact is provided, the request fails") and a verified account email. One line each in `kit/quickref.md` keeps one home for the list.
- NQ2. Should the `CF_REGISTRATION_REJECTED` message name the page that fixes a billing failure, `https://dash.cloudflare.com/{account_id}/billing/payment-info` (from E4)? It costs one string and shortens the #853 retry loop.

## Q2. Whether the preflight quote replaces the per-site check

### 1. Pick: (a), the per-site re-check stays

Reason: the registration POST has no price field, so the domain-check right before it is the only guard on what gets charged. Cloudflare says twice to check immediately before registering (E5 and E8). A run polls up to 5 times at 15 seconds per site (`POLL_ATTEMPTS`, `POLL_BACKOFF_MS`), so a batch quote taken at the start is minutes old by the last POST and older as networks grow. The two checks guard different things: the preflight guards the whole set before any spend, the per-site check guards the charge at POST time. Both use `assertPlannedDomainRegistrable`, so there is one definition.

Cost: N calls stay. They are reads.

### 2. Rejected

- (b) The preflight quote serves the caps. It saves N minus 1 read calls. It widens the gap between quote and charge on a non-refundable purchase, and the gap grows with network size. It also removes the availability re-check Cloudflare asks for.

### 3. Evidence

- E8. better-than-training, primary doc. Domain check, https://developers.cloudflare.com/api/resources/registrar/methods/check : "Always check availability immediately before registration as domain status can change rapidly." "Results are not cached; each request queries the registry". "Maximum 20 domains per request".
- E9. better-than-training, inspected code. `runPurchase` comment "Immediately before the POST: the live domain-check shape decides, then the caps step". `SKILL.md` checklist: "Availability is re-checked immediately before every registration POST."

### 4. Pitfalls

- R8. Two checks drift apart if one gains a rule the other lacks. Removed by a part of the option: both call `assertPlannedDomainRegistrable`, and the renewal comparison from renewal-shown Q1 lives in the per-site path only, where the POST is.
- R9. The preflight passing gives false comfort that the run will finish. It does not. The per-site halts stay as they are and the route text should say the preflight is a zero-spend early stop, not a guarantee.

### 5. Questions and options the fork misses

- None beyond MO3 above.
