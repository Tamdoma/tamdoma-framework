# Implementation brief-1: domain-adoption-route — core library, ledger writer, fixtures

## 1. Goal

Land the code half of plan.md D3-D6, D8: adoption primitives in `domain-purchase-core.ts`, the `adopted` zone-branch enum value, `writeSiteDomain` in `satellite-ledger.ts`, and fixture/test coverage. Plan decisions: D3, D4, D5, D6, D8.

## 2. Acceptance criteria

1. `adoptExistingZone(fetcher, token, account_id, domain, resolveNs?)` returns `Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>`: zone absent from `GET /zones?account.id=<id>&name=<domain>` → `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`; `status !== "active"` → `CF_ZONE_NOT_ACTIVE`; resolved NS set ≠ zone `name_servers` → `CF_ZONE_DELEGATION_MISMATCH`; success returns the zone plus a `propagation_check`-shaped record with `all_resolved: true`.
2. `buildAdoptionPurchaseLog` composes a `TerminalPurchaseLog` with `slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, and the propagation record; it passes `validateTerminalPurchaseLog` against the schema after the enum change.
3. `HALT_CODES` gains the three new codes.
4. `purchase-log.schema.json` `zone.branch` enum becomes `["auto", "explicit", "adopted"]`.
5. `writeSiteDomain(networkId, siteId, { mode, name, status })` in `satellite-ledger.ts` sets `site.domain`, stamps `last_updated_at` and root `updated_at`, throws `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]` on unknown site (match the file's existing error convention).
6. Fixtures in `run-fixtures.ts`: active zone adopts (assert `slug_type`, `zone.branch`, `all_resolved`, and `writeTerminalPurchaseState` persists it); absent zone → `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`; `status: "pending"` → `CF_ZONE_NOT_ACTIVE`; NS mismatch → `CF_ZONE_DELEGATION_MISMATCH`; the existing HALT_CODES assertion gains the three codes.
7. `site-state.test.ts` gains `writeSiteDomain` cases: writes `{mode: "existing", name, status: "configured"}` and stamps timestamps; unknown site throws `HALT: SATELLITE_SITE_NOT_FOUND`.

## 3. Read-first list

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — copy `parseZonesList`/`cfApiRequestWithRetry`/`DomainPurchaseHalt` patterns; `TerminalPurchaseLog` interface needs optional `zone`, `propagation_check`, `cf_assigned_hosting_account_label` fields added (schema already permits them).
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` — `zone.branch` enum and `propagation_check` required shape (`all_resolved`, `attempts`; TTLs nullable).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState` (:125) is the convention to copy for `writeSiteDomain`.
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — `pass`, `expectHalt`, `response`, `reset`, `tempRoot` helpers; append cases inside `run()`.
- `.claude/hooks/tests/site-state.test.ts` — `writeFixture`/`readLedger` harness; `FixtureSite` needs a `domain` field for assertions.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`:
  - `HALT_CODES` += `'CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT'`, `'CF_ZONE_NOT_ACTIVE'`, `'CF_ZONE_DELEGATION_MISMATCH'`.
  - `export interface PropagationRecord { all_resolved: boolean; min_ttl_seconds: number | null; max_ttl_seconds: number | null; attempts: Array<Record<string, unknown>> }`.
  - `export type ResolveNs = (domain: string) => Promise<string[]>` and `export const resolveNsDefault: ResolveNs` backed by `node:dns/promises` `resolveNs`.
  - `adoptExistingZone` per criterion 1: one `cfApiRequestWithRetry` GET to `/zones?account.id=${account_id}&name=${encodeURIComponent(domain)}` with purpose `'adopt-zone-resolve'`; `parseZonesList` the payload; empty → not-found halt; `status !== 'active'` → not-active halt; `resolveNs(domain)` result compared as a set (case-insensitive, trailing dots stripped) against `zone.name_servers` → mismatch halt; success → `{ zone, propagation: { all_resolved: true, min_ttl_seconds: null, max_ttl_seconds: null, attempts: [{ resolver: 'system', nameservers: <resolved>, timestamp: <iso> }] } }`. A `resolveNs` throw records the attempt and yields the mismatch halt (unresolvable NS = not delegated).
  - `buildAdoptionPurchaseLog(input: { purchase_run_id, network_id, site_id, domain, account_id, account_label?, zone: ZoneRecord, propagation: PropagationRecord, phase_log })` → `TerminalPurchaseLog` with `slug_type: 'operator-supplied'`, `status: 'domain_ready'`, `zone: { branch: 'adopted', id, name_servers }`, `propagation_check: propagation`.
  - Extend `TerminalPurchaseLog` with the optional fields the schema already allows (`zone`, `propagation_check`, `cf_assigned_hosting_account_label`, `approval`, `registration_response`, `candidates_filtered_pre_approval`, `preflight_notes`, `slug_generation_seed`) — needed so the builder type-checks; keep them optional.
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json`: `zone.branch` enum += `"adopted"`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `writeSiteDomain` per criterion 5; domain param typed `{ mode: 'new' | 'existing' | 'deferred'; name: string; status: 'planned' | 'purchased' | 'configured' | 'deferred' }`.
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`: new `pass`/`expectHalt`-style cases per criterion 6 (use a stub `resolveNs` and stub `fetcher` returning the zones-list payload shape from `test/fixtures/empirical/docs-fixture-2026-05-09/zones-list.json`).
- `.claude/hooks/tests/site-state.test.ts`: `writeSiteDomain` cases per criterion 7.

## 5. Do-not, reasons and exceptions

- Do not touch `check-availability.md`, `per-site.md`, `per-network.md`, `SKILL.md`, `quickref.md` — brief-2 owns docs; editing them here double-lands changes.
- Do not add a spend gate, approval step, or registration call anywhere in the adoption path — the intake constraint forbids it.
- Do not relax the availability prefilter — intake constraint.
- Do not add a new `domain.status` enum value or change the ledger schema — plan D5 fixes `configured`; a schema change is out of scope.
- Do not create the zone when absent — adoption is verify-only; creation is the registration path's job.
- Do not write issue artifacts inside the worktree `issues/` tree — they belong in the registered checkout only.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: docs belong to brief-2; no spend/approval/registration on adoption; no prefilter relaxation; no schema or enum invention; verify-only; no worktree issue artifacts; mismatches come back to B.

## 6. Ordered steps

1. `run-fixtures.ts`: write the failing adoption cases first (criteria 1, 2, 6) — red evidence: `adoptExistingZone`/`buildAdoptionPurchaseLog` don't exist.
2. `domain-purchase-core.ts`: halt codes, `PropagationRecord`, `ResolveNs`/`resolveNsDefault`, `adoptExistingZone`, `buildAdoptionPurchaseLog`, `TerminalPurchaseLog` optional fields (criteria 1-3).
3. `purchase-log.schema.json`: `adopted` enum value (criterion 4) — green the builder validation case.
4. `site-state.test.ts`: failing `writeSiteDomain` cases (criterion 7) — red.
5. `satellite-ledger.ts`: `writeSiteDomain` (criterion 5) — green.
6. Run the commands in section 7 plus `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` and `bun test ./.claude/hooks/tests/site-state.test.ts`; paste results.

Advisory size: about 5 files, under 30 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833`

Derived changed tests (run and paste): `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` and `bun test ./.claude/hooks/tests/site-state.test.ts`.

## 8. Done-when, evidence and report

All criteria green with pasted command output. The fixture run leaves artifacts under `.temp/dev-cf-domain-purchase/` (purchase log + index) — name the path as the end-to-end evidence. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
