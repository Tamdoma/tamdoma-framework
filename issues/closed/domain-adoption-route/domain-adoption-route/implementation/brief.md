# Implementation brief: domain-adoption-route

## 1. Goal

Add the adoption route to dev-cf-domain-purchase per plan.md D1-D10: sites declaring `domain.mode: "existing"` verify their operator-owned zone and emit the same downstream artifacts as registration, with no availability check, approval, spend gate, or registration call.

## 2. Acceptance criteria

1. `phases/per-site.md` and `phases/per-network.md` route `domain.mode: "existing"` sites (site `domain` merged with `per_site_overrides[].overrides.domain`) to `prep/adopt-existing-zone`; `deferred` skips domain work; `new` is unchanged.
2. Adoption verifies the zone exists in the site's assigned account (`cf_account_id`/`cf_api_token_env` on the ledger site row), is `active`, and public NS resolution equals the zone's `name_servers`; failures halt `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH`. No spend gate.
3. Adoption writes `purchase_log.json` (`slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check`), updates `purchase-index.json`, writes the ledger `domain` record `{mode: "existing", name, status: "configured"}` via new `writeSiteDomain`, and advances the site via `writeSiteState` to `domain_ready`.
4. Fixtures: active zone adopts; absent zone halts (covers both "other account" and "missing" — one code, per plan); non-active zone halts; NS mismatch halts; `writeSiteDomain` writes and refuses unknown sites.

## 3. Read-first

- `issues/open/domain-adoption-route/domain-adoption-route/plan.md` (registered checkout) — decisions, interfaces, checklist.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `ZoneRecord`, `parseZonesList`, `cfApiRequestWithRetry`, `TerminalPurchaseLog`, `writeTerminalPurchaseState`, `HALT_CODES`.
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` — `zone.branch` enum, `propagation_check`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState`, writer conventions.
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — `pass`, `expectHalt`, `response` helpers.
- `.claude/hooks/tests/site-state.test.ts` — `createTempProjectRoot`, `writeFixture` harness.
- This skill folder's `ponytail.md`.

## 4. Units

- brief-1: core library + schema enum + `writeSiteDomain` + fixtures (checklist 1-3, 9-10).
- brief-2: `prep/adopt-existing-zone.md` + phase routing + SKILL.md/quickref (checklist 4-8).

## 5. Do-not

- No changes to `check-availability.md` or the availability prefilter (intake constraint).
- No spend gate, approval prompt, or registration call on the adoption path.
- No `live → built` edge, no republish work, no `phase-input-map.json` filename fix (plan D10, open limitation).
- Schema `domain.status` stays `"configured"` per plan D5 — flagged for review, do not invent a new enum value.

## 6. Verification

- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` exits 0.
- `bun test ./.claude/hooks/tests/site-state.test.ts` (`./` prefix required).
- `bun run hooks:parity && bun run contracts:verify`, then `bun run hooks:selftest` as the full suite.
