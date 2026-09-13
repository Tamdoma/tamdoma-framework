# Plan: domain-adoption-route

Debate off (`debate: "no"`); synthesized directly from brief + locked design. Dependency `state-authority` is merged: `writeSiteState`, `lib/site-state.ts`, and the `domain_ready` deploy gate all exist in this tree.

Brief/design conflict, resolved per contract (design wins, noted for review): the brief says `domain: {mode: existing, name}`; the config schema's existing field is `domain: {mode, preferred_name}` (`satellite-network-config.schema.json` `$defs.site` and `$defs.site_override.overrides.domain`). The plan uses `preferred_name`; no config-schema change is needed because `mode: "existing"` is already declared.

## Decisions

- **D1 — Mode routing lives in both phase routes.** `phases/per-site.md` and `phases/per-network.md` resolve each site's effective `domain` block (site `domain` merged with `per_site_overrides[].overrides.domain`) and branch on `mode`: `existing` routes to `prep/adopt-existing-zone`; `deferred` skips domain work for that site (no artifacts, no state write); `new` runs the unchanged pipeline. The brief names only `per-site`, but `per-network` iterates the same sites — without the same branch a mixed network still fails, so both routes get it.
- **D2 — Adoption is verify-only zone resolution, never zone creation.** New subroutine `subroutines/prep/adopt-existing-zone.md`: list zones on the site's assigned account (ledger site row `cf_account_id` + `cf_api_token_env`) through the shared `cfApiRequestWithRetry` wrapper, match `zone.name === preferred_name`. No match → halt `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`. `status !== "active"` → halt `CF_ZONE_NOT_ACTIVE`. Then resolve public `NS <name>` and require the returned set to equal the zone's `name_servers` → else halt `CF_ZONE_DELEGATION_MISMATCH`. No availability check, no approval matrix, no spend gate, no registration call.
- **D3 — Core library gains the adoption primitives.** In `libraries/domain-purchase-core.ts`: `adoptExistingZone(fetcher, token, account_id, domain, resolveNs)` returning `Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>`; `resolveNs` is injectable, with an exported `node:dns/promises`-backed default for production; `buildAdoptionPurchaseLog(...)` composing the `TerminalPurchaseLog`; three new `HALT_CODES` entries (`CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH`).
- **D4 — `zone.branch` gains `"adopted"`.** `purchase-log.schema.json` enum becomes `["auto", "explicit", "adopted"]`. `"explicit"` would claim the route created the zone; adoption verified an existing one. No consumer reads `branch` (checked deploy + status-report surfaces).
- **D5 — Ledger domain record via new `writeSiteDomain`.** `satellite-ledger.ts` gains `writeSiteDomain(networkId, siteId, domain: { mode, name, status })`: sets `site.domain`, stamps `last_updated_at`/`updated_at`, throws `HALT: SATELLITE_SITE_NOT_FOUND` on unknown site (file convention). Adoption writes `{ mode: "existing", name: <preferred_name>, status: "configured" }`. `configured` over `purchased`: the framework performed no purchase; nothing consumes the field today (status report reads `domain.name` only). Flagged for review.
- **D6 — State advance through `writeSiteState`.** After artifacts persist, adoption calls `writeSiteState(networkId, siteId, "domain_ready")`. Edges `planned|audited|approved|halted → domain_ready` already exist; the wrapper's `recordPhaseCompletion` self-write no-ops.
- **D7 — Adoption is idempotent and overwrites non-final logs.** An existing-mode site with a stale non-final `08-domain/purchase_log.json` re-verifies and `writeTerminalPurchaseState` atomically replaces it; `08-domain.failed.*/` handling is unchanged.
- **D8 — Fixtures in `test/run-fixtures.ts` + `site-state.test.ts`.** (a) active zone adopts: ok result, terminal log validates with `slug_type: "operator-supplied"`, `zone.branch: "adopted"`, `propagation_check.all_resolved: true`; (b) zone absent from the account's list → `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT` (one code covers both brief cases — an account-scoped zone list cannot distinguish "in another account" from "does not exist", and the operator remediation is identical); (c) `status: "pending"` → `CF_ZONE_NOT_ACTIVE`; (d) NS mismatch → `CF_ZONE_DELEGATION_MISMATCH`; (e) `writeSiteDomain` writes the record and halts on unknown site; (f) the existing HALT_CODES assertion gains the three new codes.
- **D9 — Doc surfaces.** `SKILL.md`: subroutine-table row for `prep/adopt-existing-zone` plus one validation-checklist line. `kit/quickref.md`: modes/resume note that `domain.mode: existing` adopts without approval or spend. `check-availability.md` is unchanged — routing keeps owned names out of the prefilter (intake constraint: never relax the prefilter).
- **D10 — Exclusions.** No registration-path changes; no spend/approval prompt on adoption; no `deferred` ledger record beyond the skip; no fix for the pre-existing `phase-input-map.json` `08-domain/domain-purchase.json` vs `purchase_log.json` name mismatch (noted for review, not this leaf).

## Open limitation

`domain.status: "configured"` is the least-wrong enum value — the ledger schema has no "adopted"/"verified" status and nothing consumes the field. Separately, an account-scoped zone list cannot distinguish "zone exists in another account" from "zone does not exist"; both halt `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT` with the same operator remediation.

## Read-first

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `ZoneRecord`, `parseZonesList`, `cfApiRequestWithRetry`, `TerminalPurchaseLog`, `writeTerminalPurchaseState`, `HALT_CODES`, `DomainPurchaseHalt`.
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` — `slug_type` enum (:26), `zone.branch` enum, `propagation_check` shape.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/{per-site,per-network}.md` — routing insertion points.
- `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/{cf-zone-list,cf-zone-resolve}.md` — zone inventory + resolution conventions.
- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/{verify-activation,post-purchase}.md` — propagation record + terminal validation the adoption path reuses.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `$defs.site.domain` (:970), `$defs.site_override.overrides.domain` (:1133), `infra.cf_hosting_pool` (:496).
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `$defs.domain_state` (:376), `site_ledger` `cf_account_id`/`cf_api_token_env` (:246-257).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState` (:125), `SiteLedger`, writer conventions.
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` — transition table.
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — fixture harness patterns (`pass`, `expectHalt`, `response`, `availability`).
- `.claude/hooks/tests/site-state.test.ts` — ledger-writer test harness (`createTempProjectRoot`, `writeFixture`).
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — `readDomainPurchaseLog` consumes `propagation_check.all_resolved` (:37).

## Interfaces

```ts
// libraries/domain-purchase-core.ts
export interface PropagationRecord {
  all_resolved: boolean;
  min_ttl_seconds: number | null;
  max_ttl_seconds: number | null;
  attempts: Array<Record<string, unknown>>;
}
export type ResolveNs = (domain: string) => Promise<string[]>;
export const resolveNsDefault: ResolveNs; // node:dns/promises resolveNs
export function adoptExistingZone(
  fetcher: FetchLike, token: string, account_id: string, domain: string,
  resolveNs?: ResolveNs
): Promise<Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>>;
export function buildAdoptionPurchaseLog(input: {
  purchase_run_id: string; network_id: string; site_id: string; domain: string;
  account_id: string; account_label?: string; zone: ZoneRecord;
  propagation: PropagationRecord; phase_log: TerminalPurchaseLog["phase_log"];
}): TerminalPurchaseLog; // slug_type "operator-supplied", status "domain_ready", zone.branch "adopted"
// HALT_CODES += CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT | CF_ZONE_NOT_ACTIVE | CF_ZONE_DELEGATION_MISMATCH

// scripts/satellite-ledger.ts
export async function writeSiteDomain(
  networkId: string, siteId: string,
  domain: { mode: "new" | "existing" | "deferred"; name: string; status: "planned" | "purchased" | "configured" | "deferred" }
): Promise<void>;
```

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `libraries/domain-purchase-core.ts` | 3 halt codes, `PropagationRecord`, `ResolveNs`/`resolveNsDefault`, `adoptExistingZone`, `buildAdoptionPurchaseLog` | 2, 3 |
| 2 | `data/purchase-log.schema.json` | `zone.branch` enum += `"adopted"` | 3 |
| 3 | `scripts/satellite-ledger.ts` | `writeSiteDomain` | 3 |
| 4 | `subroutines/prep/adopt-existing-zone.md` (new) | Verify-only adoption spec per D2/D7 | 2, 3 |
| 5 | `subroutines/phases/per-site.md` | `domain.mode` routing: existing → adopt, deferred → skip, new → unchanged | 1 |
| 6 | `subroutines/phases/per-network.md` | Same per-site mode branch inside the site loop | 1 |
| 7 | `SKILL.md` | Subroutine-table row + validation-checklist line | 1 |
| 8 | `kit/quickref.md` | Modes/resume note for existing-mode adoption | 1 |
| 9 | `test/run-fixtures.ts` | Adoption fixtures per D8 (a)-(d), (f) | 4 |
| 10 | `.claude/hooks/tests/site-state.test.ts` | `writeSiteDomain` cases per D8 (e) | 3 |

## Acceptance criteria

1. A site with `domain.mode: "existing"` routes to adoption from both `per-site` and `per-network`; `new` and `deferred` behave per D1.
2. Adoption verifies zone presence in the assigned account, `active` status, and NS delegation; each failure halts with its named code; no spend gate, approval prompt, availability check, or registration call runs.
3. Adoption emits `purchase_log.json` (`slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check`), updates `purchase-index.json`, writes the ledger `domain` record `{mode: "existing", name, status: "configured"}`, and advances the site to `domain_ready` via `writeSiteState`.
4. Fixtures: active zone adopts; zone absent from the account halts; non-active zone halts; NS mismatch halts.

## Verification

- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — exits 0; the skill's declared self-test and the end-to-end exercise for this non-browser flow (fixture run leaves purchase log + index artifacts under `.temp/dev-cf-domain-purchase/`).
- `bun test ./.claude/hooks/tests/site-state.test.ts` — `./` prefix required (lesson: bare path is a name filter).
- `bun run hooks:parity && bun run contracts:verify` — configured `test` check.
- `bun run hooks:selftest` — picks up the `site-state.test.ts` additions.
