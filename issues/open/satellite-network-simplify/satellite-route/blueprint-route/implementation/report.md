# Implementation report: blueprint-route

Base: `4755f583eae9b5b2b8d74a17a23faad9a16b79ab`
Head: `056970acdd6886da2246c7b8431b938ffa9c5f13`
Mode: delegated, 7 sequential workers (briefs 1-6 + repair brief-7), one B-owned 1-line fix.

## Changed files and reasons

Manifest + contracts (brief-1):
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (new): 14 phases, `version: "2.0.0"`, `bindings: [network_id]`, `entry_phases: [review-prep]`, Workflow chain, Phase Contracts table. `network-build` carries no `route:` (brief-7: dev-render-satellite declares only `default`, resolving to the same `phases/run`).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: v2 expectations, absence checks, legacy-diff-empty + pin-unchanged git checks vs base.
- `.claude/workspaces/seo/satellite-network/runbook.md`: `## Satellite Network v2 Route` section.

Dispatch tests (brief-2, all new under `.claude/workspaces/seo/satellite-network/test/`):
- `v2-resume.test.ts`, `v2-close-order.test.ts`, `v2-parallel.test.ts`, `v2-bindings.test.ts`.

Purchase (brief-3):
- `dev-cf-domain-purchase/libraries/purchase-approval.ts` (new): approval type, `purchaseApprovalFor`, `checkPurchaseApproval`, renderer purchase runner, `NETWORK_INCOMPLETE` assert.
- `dev-cf-domain-purchase/libraries/domain-purchase-core.ts`: new halt codes, `plannedDomainCandidate`, `assertPlannedDomainPurchasable`.
- `dev-cf-domain-purchase/test/purchase-approval.test.ts` (new): 14 registrar-stub tests.
- `dev-cf-domain-purchase/subroutines/phases/per-network.md`: renderer vs legacy branches.
- `schemas/ledger.schema.json` + `scripts/satellite-ledger.ts`: top-level `purchase_approval` (0.4.0-only), typed ledger/config fields.
- `admin-satellite-approve/scripts/resolve-gate.ts` + SKILL.md: `--max-network-spend`/`--max-account-spend`, approval write, `PURCHASE_CAPS_MISSING`, G7 no-op path.
- `dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts`: widened params to shared shapes (behavior unchanged).
- `.claude/hooks/tests/resolve-gate.test.ts`, `satellite-network/test/ledger-schema.test.ts`: approval + schema cases.
- `satellite-network/test/run-fixture-network.ts`: gate-time hosting pool + caps, `--to-gate` mode (brief-6).

Seam (brief-4):
- `_shared/libraries/cf-transport/transport.ts` (new) + index.ts re-export: `cloudflareTransport()` lookup.
- `_shared/libraries/cf-workers-deploy/index.ts`, deploy `liveness/index.ts`, purchase core `resolveNsDefault` + `registrarPurchaseDeps`: transport defaults (explicit deps still win).
- `dev-cf-pages-deploy/test/offline-cloudflare/` (new): stub + preload generator, readers, self-test.

Deploy (brief-5):
- `dev-cf-pages-deploy/scripts/run-network.ts` (new): reconcile + config-order loop + STATUS import + terminal rule.
- `dev-cf-pages-deploy/scripts/deploy-core.ts`: extracted `runSingleSiteDeploy`, pending write, reconcile, finishing steps, hash-identical shortcut.
- `scripts/libraries/contracts.ts`, `halt-codes.ts`, `paths.ts` (`DEPLOY_PENDING_PATH`), `data/deploy-*.schema.json`, `kit/quickref.md`: new codes, pending/log shapes.
- `preflight/index.ts` (0.4.0 live+open-cycle), `post-deploy/index.ts` (prior-state reset), SKILL.md (satellite-network variant + `deploy_at_planned` optional, brief-7).
- `satellite-network/lib/site-state.ts`: `live -> deploying` edge. `_shared/libraries/build-record.ts`: `buildRecordFileHash`.
- `test/_helpers/network-fixture.ts`, `test/network-deploy.test.ts`, `test/redeploy-reconcile.test.ts` (new); `test/deploy-core.test.ts`: values enum update.

Repair (brief-7): reviewed-set additions in `blueprint-checkpoint-cadence.test.ts`, `blueprint-resolution.test.ts`, `validate-handoff-schema.test.ts`.
B-owned: 1-line expected-phase fix in `test-satellite-network-blueprint.ts` (brief-7 route change).

## Commands run with results and artifact paths

- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings).
- `bun run hooks:typecheck` → clean.
- `bun run hooks:verify` → EXIT 0 (1886 pass).
- `bun run hooks:selftest` → 1886 pass, 0 fail.
- `bun run test:satellite-network-blueprint` → 27 PASS.
- `bun run test:satellite-fixture-network` → PASS (all suites).
- `bun run test:cf-workers-deploy` → 154 pass.
- Fixture to gate: `bun test/run-fixture-network.ts --to-gate` → EXIT 0, 16/16 steps, pre-gate STATUS artifact, checkpoint `awaiting_user`, zero post-gate artifacts. Full default run also EXIT 0.
- `git diff $AKROGON_BASE -- .claude/workspaces/seo/blueprints/satellite-network.md` → empty.
- Unit suites: purchase 14/14, deploy 93 pass + 1 skip (real-CF smoke), v2 dispatch 10 pass / 290 assertions, offline self-test + transport green.
- `framework:verify:core` → EXIT 2, identical shape at base: `skills:typecheck` 22 errors all in sibling-owned `dev-render-satellite/render-page.ts` (same 22 at base), `lint` fails in untouched `.claude/hooks/infrastructure/` files (verified failing at base in a detached worktree; zero overlap with this diff). Later chain stages unreachable via that command at base too; the satellite-relevant ones were run directly above. `test:render-satellite` (12 fail + 1 error) and `test:audit-satellite-network` (missing `markdown-it` package) fail identically at base.

## Known limitations

- L1 (design): first publication killed inside `wrangler deploy` with null `uploaded_version_id` reconciles to `DEPLOY_RECONCILE_UNRESOLVED` for operator triage.
- L2: mid-write crashes inside finishing steps exercised via fabricated fixtures (kill seam fires at wrangler boundaries only).
- L3: network variant exposes no `dry_run` input (legacy inline dry-run path honored if passed through).
- L4: `SNAPSHOT_SOURCE_CHANGED` names changed input keys, not file paths.
- Preload models only the design-enumerated API surface (zones, workers scripts list/delete); registrar endpoints record unmatched.
- Fixture step table uses v1-shaped names for v2 lane work (fixture-network-leaf scope).

## Unverified criteria

None. C1-C18 all have direct evidence above; C18's repo-wide command reads as no-new-errors-in-touched-files per the red-baseline lesson (verified against base).

## Repair round 1 (check.fix)

Before: `056970acdd6886da2246c7b8431b938ffa9c5f13`
After: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`

Findings repaired (reviews A + B): A-F1 (gate writes approval for any pending planned-domain surface; caps required only with pending `new`; caps optional in schema/type), A-F2 (runbook caps wording), B-F1 (caps finite/positive validation, `PURCHASE_CAPS_MISSING`), B-F2 (reconcile/republish halts captured per site, `NETWORK_INCOMPLETE` preserved, multi-site test), B-F3 (skipped liveness not recorded; both rerun paths tested), N1 (STATUS failure logged), N2 (reconcile entries aligned to `DEPLOY_PENDING_RECONCILIATION`), N3 (shared `PurchaseApprovalSite` import), N4 (dry-run gates reconcile/ledger writes). A-N1 evaluated and recorded as limitation (no idempotency surface on the registrar POST path; lookup-retry is the existing protection). B also rewrote the caps-required schema test to caps-optional + non-positive rejection (cross-brief alignment).

Verification: deploy suite 99 pass + 1 skip, purchase + resolve-gate 38 pass, ledger-schema 9 pass, parity 17/17, contracts ok, typecheck clean, hooks:verify EXIT 0, blueprint 27 PASS, fixture PASS.
