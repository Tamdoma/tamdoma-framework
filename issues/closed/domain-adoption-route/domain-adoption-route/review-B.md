# Review B: domain-adoption-route

Base `3f9dc807d`, reviewed head `f967633eb`. Debate off (`debate: "no"`), so no position artifacts exist — expected.

## Criteria check

1. Routing: `per-site.md` branches on effective `domain.mode` before the registration pipeline; `per-network.md` step 4 carries the same branch and steps 5/7 are qualified `new`-mode only. `deferred` skips with no artifacts. Met.
2. `adoptExistingZone` verifies presence in the assigned account (`GET /zones?account.id=&name=`), `status === "active"`, and NS set equality (normalized case + trailing dots); three named halt codes; no availability/approval/spend/registration anywhere on the path. Met.
3. `buildAdoptionPurchaseLog` emits `slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check`; `writeSiteDomain` writes `{mode: "existing", name, status: "configured"}`; `writeSiteState` advances to `domain_ready`. Met.
4. Fixtures cover adopt/absent/not-active/mismatch plus unresolvable-NS; `writeSiteDomain` write + unknown-site cases in `site-state.test.ts`. Met.

## Verification evidence

- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — 37/37 PASS (worker run; B confirmed via suite).
- `bun run hooks:selftest` — 1340 pass, 0 fail.
- `bun run hooks:parity` — 13 pass. `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings, unrelated).
- Tests stub only the fetch/DNS boundaries, not the unit under test — acceptable.

## Findings

- N1 (Nit): `adoptExistingZone` hardcodes `{maxRetries: 2, initialBackoffSeconds: 2}` while the network config carries `cf_api_max_retries`/`cf_api_initial_backoff_seconds`; the signature takes no options and the subroutine doc cannot pass them. Cosmetic consistency gap.
- N2 (Nit): `per-network` step 3 still runs full `validation/preflight` (Registrar enrollment, ToS, payment method) for every assigned account. Non-billable readiness is genuinely required for the zones GET, but registrar/billing confirmations are unneeded when a network is adoption-only. Plan didn't scope preflight changes; no criterion violated.
- N3 (Nit): a 4xx zone-lookup failure maps through `cloudflareErrorToHaltCode` to `CF_REGISTRATION_REJECTED` — a registration-flavored code on the adoption path. Context carries endpoint/purpose, so diagnosis is preserved.

## Verdict

nits
