# A notes: route-preflight

## Q1 pick: (a) code preflight over every account before the first POST; delete the manual prose

- Reason: today `purchase-domains.ts` resolves each token inside the site loop, so a missing token or rejected name on site 7 surfaces after sites 1-6 billed. Running the existing `checkEarlyDomains` over the whole work set before the first POST stops that with zero spend, using code that already exists (init and `check-domains.ts` share it). The manual confirmations in `preflight.md` prove nothing about a charge (#853 says so) and are per-account operator stops standing in for a check (standing design); deleting them, the catalog row, the checklist line and the three `operator_confirmation_required` entries removes the second, unrun rule (map loop L9).
- Cost: one batched domain-check per account at run start. A declined card is still found only by the first POST, where the existing run-scoped `CF_REGISTRATION_REJECTED` stop leaves 0 spent.
- Rejected (b): ten operator stops per network that cannot prove a charge succeeds; adds work, removes no failure. Rejected (c): the billing profile endpoint is listed deprecated (developers.cloudflare.com deprecations page, 2023-06-06), its token permission is not documented, and N2 is pending.

## Q2 pick: (b) the preflight quote serves the cap check; the per-site domain-check call is removed

- Reason: with (a) the run quotes every name up front; a second quote per site seconds to minutes later is the same read twice. One quote per run removes a call path and keeps one availability definition (3a).
- Cost: a name taken by someone else between preflight and its POST fails at the POST (registration reply failed, site-scoped), as any race does today.

## Evidence

- better-than-training: `purchase-domains.ts` site loop (`resolveToken(account)` per site, per-site `registrar-domain-check` POST before each registration); `early-check.ts` header and Step 1 (all tokens read before any call).
- better-than-training: Cloudflare Registrar overview, "A billing profile with a valid default payment method" and "The account's default payment method is charged automatically" (registrar-api, 2026-11-24).

## Pitfalls

- Early check skips sites that already hold a live log (`liveLogSiteIds`); those never POST, so they need no quote. Done-criterion: a rerun reconciling a `registering` log makes no domain-check for it.
- Stale catalog text: removed by deleting every reference to `validation/preflight` in the skill (`SKILL.md` catalog and checklist, `per-network.md` mentions, data entries).

## Questions the fork does not ask

- none
