# Implementation report: status-facts

Slot A implement pass, serial-solo (every planned wave held one unit; config `implement: subagents`).

## Refresh

- Fetched `origin`, rebased the leaf branch onto `origin/main`. Prior base `25b9ba5ad3`, new base `1ade05db39`; prior head `40cbcc69ea`, rebased head `1613af9e71` (test commit only). Clean rebase, no conflicts.
- `setup` run once: `flock … bun install --frozen-lockfile --backend=copyfile` → 825 installs checked, no changes (upstream dropped the pinned bun devDependency).
- Post-implement refresh: `origin/main` still `1ade05db39`, no rebase needed.

## Changed files and reasons

Commit `8377b4f1df` — U1 extraction:

- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` — new `plannedPurchaseSites(ledger, config)` returning `{site_id, name, mode, cf_hosting_label, account_id}[]`; `purchaseApprovalFor`/`checkPurchaseApproval` call it so STATUS renders the pairs approval records. `sitesNeedingPurchase`/`assignedHostingAccounts` parameters narrowed to the fields they read (`PurchaseLedgerView`/`PurchaseConfigView`) so a 0.5.0 config passes without the strict config assertion.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `cycles`/`lastCycle`/`affectedSites` parameters widened to `{sites, update_cycles?}` (the weak-type check needs one shared required property; NetworkLedger stays assignable).
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — notes STATUS shares the derivation.

Commit `f4aa27f5cf` — U2 network-plan producer:

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `completed` phase entry is now one per `stagedBySite` entry with that site's own staged paths (never the flat list); an empty covered set appends only name draws. `result.deliverables` removed (dead after the per-site switch).
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — corrected three expectations the plan scheduled to change with the producer (see Test-Change trailer).

Commit `296d53a452` — U3 render-sites producer:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — one `completed` `network-build` entry per target, each with the run's shared input/output hashes and the report path; `failed` branch stays one entry; `dev_source` still appends nothing.

Commit `47ab45f968` — U4 STATUS:

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — covering-entry halt rule (own id, or `site_id: null` `completed`); `halt_reason` = ledger row first, else the failed covering entry's error; one `plannedPurchaseSites` call per network inside a catch listing only `DomainPurchaseHalt`/`PURCHASE_ACCOUNT_UNASSIGNED` + `DeployHalt` {EMPTY_HOSTING_POOL, INVALID_HOSTING_LABEL, POOL_ACCOUNT_DRIFT, STICKY_REQUIRES_LABEL} (members get `CODE: message` in the account cell and warnings); deploy log validated against `dev-cf-pages-deploy/data/deploy-log.schema.json` typed as `DeployLog` (formats off — ajv would otherwise print unknown-format warnings); `deploy_summary` = `_deployment_id ?? 'dry run' on label (account)`; local `DeployArtifact`/`deploySchema` deleted. Account cell precedence: pick-halt code → `label (account_id)` for a member or a deployed site (valid log + domain ready) → ledger label → override label → "no purchase planned".
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` — `SiteState` gains `planned_domain: string | null` and `account: string`; `stateModelVersion` stays `1.0.0` (type and schema move in the same diff; state is never persisted).
- `.claude/skills/cast-satellite-status-report/data/network-state.schema.json` — `sites.items` requires and declares the two new fields.
- `.claude/skills/cast-satellite-status-report/scripts/render-site-table.ts` — `Account` column after `Domain`.
- `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts` — halt text beside the next action; a warnings `<ul>` when non-empty.
- Docs: `subroutines/prep/gather-network-state.md` (account derivation, deploy schema, pick-halt boundary, covering rule), `subroutines/mapping/render-site-table.md` (Account column), `subroutines/mapping/render-per-site-card.md` (halt text + warnings), `kit/quickref.md` (column line).
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — drift-copy module graph now links `dev-cf-domain-purchase` and `dev-cf-pages-deploy` (the copied gatherer imports them); `PRE_PURCHASE_ACCOUNT_PAIRS` asserted `acct-a` but the real round-robin assigns `acct-b` (site-3's ledger label raises cf-a's count) — wrong expectation corrected (Test-Change trailer).

## Proofs

| Check | Command | Commit | Result | Log |
|---|---|---|---|---|
| status fixtures (criteria 1,2,4,5,6,7) | `akrogon run-check --name status-facts-fixtures-final -- bun run test:cast-satellite-status-report` | 47ab45f968 | exit 0, 66/66 PASS | `implementation/check-status-facts-fixtures-final-1794488020785-1891428.log` |
| network-plan tests (criterion 3) | `akrogon run-check --name status-facts-network-plan-impl2 -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | f4aa27f5cf | exit 0, 108 pass | `implementation/check-status-facts-network-plan-impl2-1794487511094-1589955.log` |
| render-sites tests (criterion 3) | `akrogon run-check --name status-facts-render-sites-impl -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 296d53a452 | exit 0, 20 pass | `implementation/check-status-facts-render-sites-impl-1794487572844-1601221.log` |
| `akrogon verify` (checks.cheap) | `akrogon verify` | 47ab45f968 | `verify leaf 47ab45f968…: green` | `implementation/check-cheap-1794488051919-1893088.log` |

Wall times: fixtures ~30s; network-plan ~70s; render-sites e2e ~33s; `akrogon verify` cheap stage minutes (see log). One red iteration during implement: `status-facts-network-plan-impl` exit 1 on the stale `entries.length === 3` expectation, corrected as a planned-with-producer change, then green (`check-status-facts-network-plan-impl-1794487423121-1554163.log`).

## Done-criteria coverage

1. Covering-entry rule + per-site producers — LEGACY_NULL_COMPLETION_COVERS, PER_SITE_PLAN_COMPLETION_SCOPE, LEGACY_BUILD_NULL_COVERS, PER_SITE_BUILD_COMPLETION_SCOPE, NULL_FAILED_COVERS_NO_SITE pass; network-plan subset test (`a subset rerun keeps an excluded site's failure uncovered`) and render-sites `networkBuildSiteIds` assertions pass.
2. Ledger `halt_reason` shown — LEDGER_HALT_REASON_SHOWN (halted + aborted rows, no phase-log failure) passes, text visible in html.
3. Per-site/per-target completions — `a run appends one completed entry per covered site…`, no-target appends nothing, render-sites entries share run hashes + report path; failed branch one entry; dev-source none; `isPlanRecorded` unchanged (any completed entry).
4. Pre-purchase pairs — PRE_PURCHASE_ACCOUNT_PAIRS compares STATUS against `purchaseApprovalFor` + `plannedPurchaseSites` on the same objects; deferred site shows ledger label; outside site shows "no purchase planned".
5. Deploy fields via the deploy schema — DEPLOY_FIELDS_FROM_LOG, DEPLOY_DRY_RUN_SUMMARY, MALFORMED_DEPLOY_LEDGER_URL, MALFORMED_OPTIONAL_ARTIFACT pass.
6. Pick-halt boundary — EMPTY_POOL_RENDERS_CODE, INVALID_LABEL_RENDERS_CODE render codes in cells and warnings; UNLISTED_ACCOUNT_ERROR_PROPAGATES still throws.
7. Frozen 0.5.0 network — FROZEN_0_5_0_NETWORK passes with real-shape deploy logs, config hash unchanged, no failure or warning.

## Known limitations

- Typecheck spot check (`tsc --noEmit` over the five touched entry files plus dependents) shows 14 errors on this head and 14 on base `1ade05db39` — identical set, all pre-existing in unrelated files (batch-lane, network-plan update_cycles casts).
- `PurchaseApprovalSite` keeps its shape; the hosting label is derived-only for STATUS as designed.

## Round 2 (check.review fixes, base rebased to bb97317f0b)

The review pass and a rejected merge rebased the branch: leaf commits are now `31b5ef1123` (tests), `a2d52e111c` (U1), `d734151835` (U2), `886701295a` (U3), `2a1e1b2fca` (U4), `c1ece65658` (unused-import drop), plus B-slot repairs `dfe790c1cc`/`8562f25988` (B-F1: deploy format assertions enforced via ajv-formats, DEPLOY_FORMAT_REJECTION_PARITY fixture). A-slot repairs after the rejected merge:

Commit `ff9f716f82` — merge F2+F4:

- `gather-network-state.ts` — the deploy schema now resolves module-relative (three `dirname` up to `skills/`), never through `resolveInRepo`: consumer fixture processes bind `CLAUDE_PROJECT_DIR` to scratch roots without the sibling skill, and 36 cf-pages-deploy + 2 design-prep + 1 chrome-gate + 2 network-plan walk tests died on module load with `MISSING_INPUT`. The schema path is a sibling-checkout constant; the deploy step still owns its content.
- `.claude/hooks/tests/test-satellite-network-paths.ts` — gather scenario config gains `sites: []` so the purchase-set derivation has its required field (derived-root assertions unchanged).

Commit `d8314d882d` — merge F3:

- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — the multisite fixture asserts one `completed` entry per covered site (4), each listing only its own site's deliverables, each a recorded plan output (Test-Change trailer).

### Round-2 proofs

| Check | Command | Commit | Result | Log |
|---|---|---|---|---|
| merge red, cf-pages-deploy | `bun test --isolate network-deploy + redeploy-reconcile` | 8562f25988 (rejected head) | exit 1, 36 fail | `implementation/check-f-red-cfdeploy-1794490244756-2921457.log` |
| merge red, design-prep | `bun test --isolate design-prep.test.ts` | 8562f25988 | exit 1, 2 fail | `implementation/check-f-red-design-1794490265474-2922197.log` |
| merge red, chrome-gate | `bun test --isolate chrome-gate.test.ts` | 8562f25988 | exit 1, 1 fail | `implementation/check-f-red-chrome-1794490269463-2925597.log` |
| merge red, site-draws | `bun test --isolate site-draws-preview.test.ts` | 8562f25988 | exit 1, 1 fail | `implementation/check-f-red-site-draws-1794490273476-2926686.log` |
| merge red, paths | `bun .claude/hooks/tests/test-satellite-network-paths.ts` | 8562f25988 | exit 1 | `implementation/check-f-red-paths-1794490273837-2926840.log` |
| merge red, network-plan walks | `bun test --isolate network-plan.test.ts` | 8562f25988 | exit 1, 2 fail | `implementation/check-f-red-network-plan-1794490337593-2926975.log` |
| green, cf-pages-deploy | same | d8314d882 | exit 0, 36 pass | `implementation/check-f-green-cfdeploy-1794490684942-3094185.log` |
| green, design-prep | same | d8314d882 | exit 0, 62 pass | `implementation/check-f-green-design-1794490709298-3120976.log` |
| green, chrome-gate | same | d8314d882 | exit 0, 17 pass | `implementation/check-f-green-chrome-1794490714752-3131795.log` |
| green, network-plan | same | d8314d882 | exit 0, 108 pass | `implementation/check-f-green-network-plan-1794490789403-3135716.log` |
| green, site-draws | same | d8314d882 | exit 0, 14 pass | `implementation/check-f-green-site-draws-1794490792132-3157454.log` |
| green, paths | same | d8314d882 | exit 0 | `implementation/check-f-green-paths-1794490792577-3158515.log` |
| green, render-sites | `bun test --isolate run-render-sites.test.ts` | d8314d882 | exit 0, 20 pass | `implementation/check-f-green-render-sites-1794490826129-3158869.log` |
| `akrogon verify` | `akrogon verify` | d8314d882 | `verify leaf d8314d882…: green` | `implementation/check-cheap-1794490660368-3053303.log` |
