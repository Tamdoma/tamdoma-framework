# Review A: domain-adoption-route

Base: `3f9dc807d0169a5d8935e3ebb640a45f71e66833` (AKROGON_BASE)
Reviewed head: `f967633eb` on `domain-adoption-route`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Verification evidence

- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — 37 PASS, 0 FAIL, exit 0 (includes 5 adoption cases + 3 new HALT_CODES assertions).
- `bun test ./.claude/hooks/tests/site-state.test.ts` — 11 pass, 0 fail (includes 2 `writeSiteDomain` tests).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (warnings are pre-existing `test-audit-backlink-portfolio` malformed `outputs_written`, unrelated).
- Persisted fixture artifact `.temp/dev-cf-domain-purchase/site-adopted/08-domain/purchase_log.json` written by the run (validated by `writeTerminalPurchaseState` against the schema in-test).

## Criteria check

1. **Routing (AC1)** — `per-site.md` routes `existing` → `prep/adopt-existing-zone` and stops, `deferred` skips with no artifacts/state, `new` unchanged; startup-state rules correctly scoped to registration. `per-network.md` step 4 applies the same effective-`domain`-block branch inside the site loop; steps 5 and 7 correctly qualified `new`-mode only. PASS.
2. **Verify-only adoption (AC2)** — `adoptExistingZone` lists zones account-scoped (`/zones?account.id=…&name=…`) via `cfApiRequestWithRetry`, requires name match + `status === "active"`, then set-compares normalized (lowercase, trailing-dot-stripped) resolved NS against `zone.name_servers`. Halts: `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH` (resolver throw also maps to mismatch — correct: unverifiable delegation). No availability/approval/spend/registration on the path; subroutine doc states this explicitly. PASS.
3. **Artifacts (AC3)** — `buildAdoptionPurchaseLog` emits `slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check` (`all_resolved: true` — satisfies deploy preflight `readDomainPurchaseLog`). `writeTerminalPurchaseState` schema-validates, writes `purchase_log.json` atomically, updates `purchase-index.json` (index entry shape conforms to `purchase-index.schema.json`). `writeSiteDomain` writes `{mode:"existing", name, status:"configured"}` — `configured` is a valid `domain_state` enum value per `ledger.schema.json` (plan D5, flagged, accepted: nothing consumes the field). `writeSiteState` → `domain_ready` edges exist (`planned|audited|approved|halted`). PASS.
4. **Fixtures (AC4)** — active-zone adopt, absent-zone halt, non-active halt, NS-mismatch halt all present and passing; `writeSiteDomain` write + unknown-site halt tested. PASS.

## Contract checks

- `zone.branch` enum `["auto","explicit","adopted"]` in `purchase-log.schema.json`; no consumer reads `branch` (deploy preflight reads `domain`, `cf_assigned_hosting_account_id`, `propagation_check.all_resolved` only).
- `preferred_name` (not `name`) used as the domain input — matches config schema `$defs.site.domain` / `site_override.overrides.domain`.
- Ledger site row `cf_account_id`/`cf_api_token_env` exist in `ledger.schema.json` (:246,:254); `site.domain` accepts `domain_state|null`.
- `haltWithRename` guards `existsSync(domainDir)` — adoption halts before `08-domain/` exists are safe.
- `TerminalPurchaseLog` widened with schema-permitted optional fields; `zone`/`propagation_check`/`cf_assigned_hosting_account_label` are required by the new builder, the rest align the type with the schema.
- No AREA.md files in the diff — area check not applicable. `docs/reference-index.md` indexes at skill level only; no pointer update needed.
- `writeSiteDomain` signature adds optional `nowIso` param beyond plan — matches `writeSiteState` convention, used by tests for determinism. Consistent, not a defect.

## Findings

None. No Fix, no Nits.

## Verdict

`ready`

## Merge evidence

- Rebase onto `origin/main`: no-op — `origin/main` is at base `3f9dc807d`; head stays `f967633eb`.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test_changed` (`AKROGON_BASE=3f9dc807d`, parity + contracts) — green.
- `bun run hooks:selftest` — 1340 pass, 0 fail.
