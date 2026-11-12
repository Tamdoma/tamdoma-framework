---
parent_skill: dev-cf-domain-purchase
---

# Check Availability

Check each planned domain name through Cloudflare Registrar `POST /accounts/{account_id}/registrar/domain-check` with `{domains: [name]}`.

Read the reply as the live shape: `result.domains[]` entries carrying `name`, `registrable`, `tier`, optional `reason`, and `pricing {registration_cost, renewal_cost, currency}` as strings (`parseDomainCheckDomains` in `libraries/domain-purchase-core.ts`). An envelope without `result.domains[]` halts `CF_REPLY_UNREADABLE`.

Evaluate the entry for the planned name through `assertPlannedDomainRegistrable`: only `registrable: true` at the recorded `tier: "standard"` with a finite positive `registration_cost` in the expected currency is purchasable. Every other outcome halts `PLANNED_DOMAIN_UNAVAILABLE` or `CF_BILLING_CURRENCY_MISMATCH`; no alternative name is ever substituted.
