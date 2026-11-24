# A notes: renewal-shown

## Q1 pick: (a) the gate quotes live through `checkEarlyDomains` and records the renewal; purchase refuses above it

- Reason: the price's one home is Cloudflare's live quote (signpost 1a). `checkEarlyDomains` already reads `pricing.renewal_cost` (`domain-purchase-core.ts` `parseDomainCheckDomains`) and drops it (`early-check.ts` keeps only `registration_cost` in `VerifiedName`). Reusing it at the gate gives one function for init, gate and purchase (3a). The approval record is not a copy: it is what the operator approved, and purchase compares the live quote to it.
- Cost: one free read-only domain-check per account at approval; a Cloudflare outage refuses approval until it answers (purchase would fail anyway). The gate needs the account tokens, which init and purchase already read through `readSecret`.
- Rejected (b): stores a quote at init, days or weeks before the gate; a second stored copy that goes stale and needs the same purchase-time compare anyway. Rejected (c): shows no figure, so the operator still does not see the yearly amount (fails 7a and #852's expected behavior).

## Q2 pick: (a) requested literal plus quoted renewal; returned and expiry only when a reply carries them

- Reason: the recorded real `registration-status` reply (`test/fixtures/recorded/registration-status-succeeded.json`, ankle-foot 2026-11-11) has `context: {domain_name}` only, though Cloudflare's docs example shows `context.registration.auto_renew` and `expires_at`. A documented `GET /accounts/{id}/registrar/registrations/{domain}` returns both (developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/get, read 2026-11-24), but no recorded reply exists and N2 is pending, so it cannot be proven at charting (Take rule cuts it).
- Cost: `auto_renew_returned` stays null on real runs until the GET is proven. The requested value and the shown renewal are what the operator needs at approval and decommission.

## Evidence

- better-than-training: `purchase-domains.ts` POST body `{domain_name, auto_renew: true}`; Cloudflare create docs "auto_renew ... Defaults to `false` if omitted" (registrations/methods/create, 2026-11-24). So the framework turns on a charge Cloudflare leaves off by default.
- better-than-training: `resolve-gate.ts` prints names, accounts and caps only; `purchase-approval.ts` `PurchaseApproval` has no price field; `per-network.md` step 2 re-quotes before each POST.
- better-than-training: PATCH `/registrar/registrations/{domain}` updates `auto_renew` only (registrations/methods/edit); the overview says "Renewals are not yet available through the API" (registrar-api, 2026-11-24): docs conflict, unproven.

## Pitfalls

- The figure prints in the same run that records approval. Removed by: the gate prints the quotes and the yearly total before resolving, and the approval skill's Process shows that line; the operator re-runs approval if they object (approval is reversible until purchase).
- Live renewal above approved at purchase: removed by the purchase-time comparison refusing that site with a named halt and zero spend.
- Decommission consumer drift: `teardown-core.ts` `PurchaseLog` reads top-level `auto_renew_returned` and `purchase_id`, not `registration_response.auto_renew_returned` and `_purchase_run_id`, so its renewal warning stays "unknown". Not needed for this destination: recorded only.

## Questions the fork does not ask

- Should the gate also refuse when the yearly renewal total exceeds the network cap? No source supplies that bound; the operator's caps are first-year spend. Not asked.
