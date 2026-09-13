# Implementation report: domain-adoption-route

Commit `f967633eb` on branch `domain-adoption-route` (base `3f9dc807d`).

Changed files and reasons:
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `HALT_CODES` += `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH`; `PropagationRecord`, `ResolveNs`, `resolveNsDefault` (node:dns/promises); `adoptExistingZone` (account-scoped zone lookup → not-found/not-active halts → case-insensitive trailing-dot-stripped NS set comparison → mismatch halt; resolver throw also yields mismatch); `buildAdoptionPurchaseLog` (`slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`); `TerminalPurchaseLog` gained the optional fields the schema already permits.
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` — `zone.branch` enum → `["auto", "explicit", "adopted"]`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteDomain` + `SiteDomainRecord`; sets `site.domain`, stamps `last_updated_at`/`updated_at`, throws `HALT: SATELLITE_SITE_NOT_FOUND`.
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md` (new) — verify-only adoption spec: effective `domain` block resolution, ledger account read, `adoptExistingZone`, success path (`buildAdoptionPurchaseLog` + `writeTerminalPurchaseState`, `writeSiteDomain` `{mode:"existing", status:"configured"}`, `writeSiteState` → `domain_ready`), failure path via shared halt utility, explicit no availability/approval/spend/registration, idempotent re-run.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` — `domain.mode` routing before the registration pipeline; startup-state rules scoped to registration.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — per-site mode branch in step 4; steps 5 and 7 qualified `new`-mode only.
- `.claude/skills/dev-cf-domain-purchase/SKILL.md` — `prep/adopt-existing-zone` table row + checklist line.
- `.claude/skills/dev-cf-domain-purchase/kit/quickref.md` — Modes note (existing adopts, deferred skips); Resume note on re-verification overwrite.
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — 5 adoption cases + 3 codes in the HALT_CODES assertion.
- `.claude/hooks/tests/site-state.test.ts` — `FixtureSite.domain` + 2 `writeSiteDomain` tests.

Tests run:
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — 37/37 PASS, exit 0. End-to-end artifact: `.temp/dev-cf-domain-purchase/site-adopted/08-domain/purchase_log.json` (`slug_type: "operator-supplied"`, `zone.branch: "adopted"`, `propagation_check.all_resolved: true`) plus `.temp/dev-cf-domain-purchase/09-network/purchase-index.json`.
- `bun test ./.claude/hooks/tests/site-state.test.ts` — 11 pass, 0 fail.
- `bun run hooks:selftest` — 1340 pass, 0 fail (full suite).
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (warnings are pre-existing `test-audit-backlink-portfolio` `outputs_written` malformations, unrelated).
- Red/green: fixtures red on `Export named 'adoptExistingZone' not found`, site-state red on `writeSiteDomain` not found; green after implementation.

Known limitations:
- `domain.status: "configured"` is the least-wrong enum value (plan D5, flagged for review); nothing consumes the field.
- An account-scoped zone list cannot distinguish "zone in another account" from "zone missing"; both halt `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT` (plan open limitation).
- A `resolveNs` throw records the attempt in halt context, not a propagation record — the `Result` error path carries no propagation object.
- `bun run hooks:typecheck` cannot run in this worktree (`tsc` not installed; `bunx tsc` resolves an incompatible version); type correctness is exercised by the bun test runs.
- `phase-input-map.json` still lists `08-domain/domain-purchase.json` while deploy reads `purchase_log.json` — pre-existing mismatch, plan D10 exclusion.

Unverified criteria: none.
