# Review A: consumer-path-and-docs

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `58ceb867b` on `consumer-path-and-docs`
Debate: off (`debate: "no"`); no `positions-A.md`/`rebuttal-A.md` expected or present.
AREA.md files in diff: none.

## Verification evidence (rerun on reviewed head, all exit 0)

- `bun .claude/hooks/tests/test-satellite-network-paths.ts` → `satellite network paths: ok`
- `bun run hooks:selftest` → 1322 pass, 0 fail
- `bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only)
- `bun run test:audit-satellite-network` → 66 PASS, 0 FAIL
- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` → `drip fixture smoke: ok`
- `bun run test:cast-satellite-status-report` → all PASS
- `bun run test:satellite-network-blueprint` → all PASS
- `bun .claude/hooks/scripts/generate-checksums.ts` → only `_generated` timestamp drifts; committed `checksums.json` content is current (restored after check).

## Criteria check

1. Wrapper CLI: `main()` destructures `[command, networkId, siteId]`, throws usage `image-bootstrap-handoff-inputs <network-id> <site-id>`, calls `resolveImageBootstrapHandoffInputs(networkId, siteId, siteArtifactRoot(networkId, siteId))`. `runbook.md` row 8 drops `<site-root>`. Test spawn drops the argv entry and asserts emitted inputs equal `buildImageBootstrapHandoffInputs(config, 'site-1', siteArtifactRoot(networkId, 'site-1'))`. Pass.
2. `gather-network-state.ts`: derives `siteRoot = siteArtifactRoot(ledger.network_id, site.site_id)` once per site, threads into `gatherSite`/`fallbackSite`, emits derived `artifact_root`, and records `source_artifact: siteRoot` on partials. `run-drip-cadence.ts`: `siteArtifactRoot(config.network_id, site.site_id)` replaces `resolveFromCwd(site.artifact_root)`; `artifact_root` removed from `LedgerSite`; `resolveFromCwd` retained for config-declared paths. `grep` confirms zero `site.artifact_root` reads in both files. New test asserts both consumers read the derived root against a bogus stored `artifact_root` and that bogus dirs stay untouched. Pass.
3. `audit-core.ts`: single `siteDist(siteRoot) = join(siteRoot, '07-build', 'dist')`; all 12 former `join(siteRoot, 'dist', ...)` sites route through it; `grep "join(siteRoot, 'dist'"` returns nothing. `run-fixtures.ts` writes all dist output under `07-build/dist` including image-manifest slot paths. Ten subroutine input lines and `SKILL.md` line 68 updated. Pass.
4. `framework-overview.md` Deliverables and `llm-context.md` both state `seo/satellite-network/<network_id>/` repo-root artifact root with `.spec/` control-plane only. `cast-satellite-status-report/SKILL.md` line 73 names `admin-bootstrap-operator-ds` as `operator_ds_root` owner. Pass.
5. All blocking checks and targeted runs green (evidence above). Pass.

## Live-surface check

`siteArtifactRoot` = `join(networkArtifactRoot(networkId), siteId)` → `resolveInRepo('seo', 'satellite-network', networkId, siteId)`; `detectRepoRoot` honors `CLAUDE_PROJECT_DIR` (repo-paths/index.ts:38-39). `createTempProjectRoot` sets `process.env.CLAUDE_PROJECT_DIR`, which propagates to spawned children via `env: { ...process.env }` in both the paths test and `run-fixture.ts` (`fixtureEnv`). The drip fixture's `page_inventory_path_pattern` and ledger `artifact_root` strings match the derived layout under `<fixtureRoot>/seo/satellite-network/fixture-drip-2026-q2/<site_id>/`.

## Findings

None.

## Verdict

`ready`

## Merge evidence (slot A)

Rebased `58ceb867b` → `48f4dcf0e` onto `origin/main` `d5df8dfe1` (clean, no conflicts). `AKROGON_BASE` refreshed to `d5df8dfe1549d6296ebbd25dca5efd7457037a35`. Checks rerun on rebased head, all exit 0:

- `bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → contracts: ok (pre-existing warnings)
- `bun run hooks:selftest` → 1328 pass, 0 fail
