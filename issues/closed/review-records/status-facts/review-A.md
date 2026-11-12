# Review A: status-facts

Base: `1ade05db39` (AKROGON_BASE after implement refresh). Reviewed head: `1575e01ca` (5 leaf commits: tests `1613af9e71`, U1 `8377b4f1df`, U2 `f4aa27f5cf`, U3 `296d53a452`, U4 `47ab45f968`, plus unused-import cleanup `1575e01ca`).

## Verification evidence

- `akrogon run-check --name status-facts-fixtures-final -- bun run test:cast-satellite-status-report` → exit 0, 66/66 PASS (`implementation/check-status-facts-fixtures-final-1794488020785-1891428.log`); rerun on `1575e01ca` after the import cleanup also all green.
- `akrogon run-check --name status-facts-network-plan-impl2 -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` → exit 0, 108 pass (`implementation/check-status-facts-network-plan-impl2-1794487511094-1589955.log`).
- `akrogon run-check --name status-facts-render-sites-impl -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` → exit 0, 20 pass (`implementation/check-status-facts-render-sites-impl-1794487572844-1601221.log`).
- `akrogon verify` → `verify leaf 47ab45f968: green` (`implementation/check-cheap-1794488051919-1893088.log`); head `1575e01ca` differs only by a deleted type-only import, no runtime effect.
- Spot typecheck of the touched graph: 14 errors on this head, identical 14 on base — zero new.

## Judgments against plan/design

- Covering-entry rule matches design 2a verbatim (null `completed` covers; null `failed` covers no site; ledger `halt_reason` first, else failed covering `error`). Producer entries match corr2/corr3 shapes (network-plan per covered site with own deliverables and run hash; network-build per target with shared hashes and report path; failed branch one entry; devSource none; empty covered set writes none).
- `plannedPurchaseSites` is the single derivation used by approval write, staleness check and STATUS (3a); deploy read goes through `deploy-log.schema.json` + `DeployLog`; pick-halt boundary matches by code list only; unlisted errors propagate (verified by UNLISTED_ACCOUNT_ERROR_PROPAGATES).
- Account-cell precedence (pick-halt code → member pair → deployed `label (account_id)` → ledger label → override label → "no purchase planned") is documented as a 2026-11-12 implementation note in plan.md: the design named the field set but left the member-with-stale-log tie open; the fixture pins the chosen order.
- Exclusions held: no ledger field, no timestamp comparison, no simulated pick for non-members, no `_shared` move, no other phase_log readers touched, no `package.json` change.
- Docs updated per the plan's checklist; `AREA.md` files unaffected (none name the changed files, verified by grep); blueprint/runbook claims remain true.
- Test-Change trailers: three on the planning commit `1613af9e71` + one per later test-file change (`f4aa27f5cf`, `47ab45f968`), each citing the producer change or the real assigned-account output (`acct-b`, verified by tracing `assignedHostingAccounts` on the fixture objects: site-3's ledger cf-a label raises cf-a's count so both members take cf-b).
- Report completeness: base/head, commands with commits and logs, refresh record, limitations. No grant-covered launches exist (all proofs are local); count audit finds nothing to count.

## Findings

Nits:

- N1: `plannedPurchaseSites` calls `accounts.get(site.site_id)` twice per site. Cosmetic; no consequence.
- N2: In `SiteState`, `domain_name` (ledger record) and `planned_domain` (derivation) are identical by construction for every member. The duplicate field exists so the table can show the purchase plan for sites whose ledger row disagrees; non-blocking.
- N3: An empty `appendPlanEntries` call on a no-target run still takes the ledger lock and rewrites identical bytes. Pre-existing shape, unchanged risk.

Fixes: none found.

## Verdict

`ready`
