# Plan: consumer-path-and-docs

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `orchestrator-wrapper.ts` `main()` still takes `<site-root>` (line 176-180), `gather-network-state.ts` joins `site.artifact_root` raw (lines 154-158), `run-drip-cadence.ts` resolves `site.artifact_root` raw (line 610), `audit-core.ts` reads `siteRoot/dist` at 12 sites while `phase-input-map.json` and `dev-cf-pages-deploy` (`BUILD_DIST_PATH = "07-build/dist"`) confirm the build writes `07-build/dist`, and `framework-overview.md` 329-338 places deliverables under `.spec/` while the `seo` manifest declares `default_artifact_root: seo/`.

## Decisions

- D1: `orchestrator-wrapper.ts` `main()` drops the `<site-root>` argv entry and derives `siteArtifactRoot(networkId, siteId)` at the CLI boundary, passing it to `resolveImageBootstrapHandoffInputs`. Exported signatures (`resolveImageBootstrapHandoffInputs`, `decidePhaseRun`, `decideAndRecordPhaseRun`, `buildDevBuildAstroHandoffInputs`, `buildImageBootstrapHandoffInputs`) keep their `siteRoot` parameters; callers and tests stay unchanged. Usage string becomes `image-bootstrap-handoff-inputs <network-id> <site-id>`. `runbook.md` row 8 drops `<site-root>` from the command but keeps the resolution step. `hooks/tests/orchestrator-wrapper.test.ts` CLI spawn drops the `artifactRoot` argv entry; the existing `CLAUDE_PROJECT_DIR` env already makes the spawn derive the same root, so the assertion is unchanged.
- D2: `gather-network-state.ts` derives `siteRoot = siteArtifactRoot(ledger.network_id, site.site_id)` once per site in `gatherSite`, uses it for the persona/deploy/audit/drip joins and the emitted `SiteState.artifact_root`, and threads it into `fallbackSite` for `source_artifact`. The ledger `artifact_root` field stays in the `Ledger` type (schema-required) but is no longer read for resolution. Import `siteArtifactRoot` from `../../../workspaces/seo/satellite-network/lib/network-paths` (same pattern as `force-reset.ts`).
- D3: `run-drip-cadence.ts` replaces `resolveFromCwd(site.artifact_root)` with `siteArtifactRoot(config.network_id, site.site_id)` and drops `artifact_root` from `LedgerSite` (the engine's own type; the ledger file still carries it). Import `siteArtifactRoot` from `../../../workspaces/seo/satellite-network/lib/network-paths`. `resolveFromCwd` stays for the other config-declared paths.
- D4: The drip fixture suite migrates to the derived root because the engine no longer honors stored `artifact_root`: `regenerate-fixture.ts` writes site folders at `<fixtureRoot>/seo/satellite-network/fixture-drip-2026-q2/<site_id>/`, sets ledger `artifact_root` to the canonical `seo/satellite-network/fixture-drip-2026-q2/<site_id>` string, and sets `page_inventory_path_pattern` to `<fixtureRoot>/seo/satellite-network/fixture-drip-2026-q2/<site_id>/09-maintenance/page-inventory.json`. `run-fixture.ts` adds `CLAUDE_PROJECT_DIR: resolve(fixtureRoot)` to `fixtureEnv` and rewrites every `sites/site-N` path to the derived root. `validate-schemas.ts` repoints its `page-inventory.json` check. `kit/quickref.md` line 7 becomes `seo/satellite-network/<network_id>/<site_id>/09-maintenance/drip-suggestions.json`.
- D5: `audit-core.ts` gains one `siteDist(siteRoot) = join(siteRoot, '07-build', 'dist')` helper; every `join(siteRoot, 'dist', ...)` and `join(siteRoot, 'dist')` call site (lines 474, 557-559, 576, 580, 689, 750, 908, 950, 1033, 1069-1070, 1148-1149, 1190) routes through it. `test/run-fixtures.ts` writes fixtures under `07-build/dist` including the image-manifest slot paths (`07-build/dist/logo.jpg`, `07-build/dist/missing.jpg`). The ten subroutine input lines naming `dist/` become `07-build/dist/` and `check-rendered-contrast.md`'s `site_root/dist/` becomes `site_root/07-build/dist/`; `SKILL.md` line 68's `dist/` mention becomes `07-build/dist/`.
- D6: `framework-overview.md` gains one line in the Deliverables section stating satellite-network artifacts live at the repo root under `seo/satellite-network/<network_id>/` (the `seo` workspace `artifact_root`), not under `.spec/`; `.spec/` holds control-plane state only. `llm-context.md` gains the same statement beside the Deliverables list. `cast-satellite-status-report/SKILL.md` line 73 names `admin-bootstrap-operator-ds` as the owner of `operator_ds_root` (it writes `.claude/shared/design-systems/_operator/`).
- D7: New `hooks/tests/test-satellite-network-paths.ts` is a standalone `bun` script (the `test-*.ts` name is not discovered by `bun test`; precedent: `workflow/scripts/test-satellite-network-blueprint.ts`). It uses `createTempProjectRoot`, writes a ledger whose `artifact_root` deliberately disagrees with the derived root, and asserts: (a) the wrapper CLI `image-bootstrap-handoff-inputs <network-id> <site-id>` exits 0 and emits `output_path === siteArtifactRoot(networkId, siteId)`; (b) `gatherNetworkState` reads `01-persona/persona.json` from the derived root (business_name surfaces, no partial render) while the bogus ledger path stays empty; (c) a spawned `run-drip-cadence.ts` run for a `halted` site writes `09-maintenance/drip-suggestions.json` under the derived root. New package script `test:satellite-network-paths` runs it and is appended to `framework:verify:core` after `test:satellite-network-blueprint`.
- D8: `checksums.json` is regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` after the new test file lands (it tracks every `.ts` under `.claude/hooks/` except `scripts/`).

## Read-first

- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (whole file; `siteArtifactRoot`, `networkConfigPath`, `networkLedgerPath`)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`main()` 171-183, `resolveImageBootstrapHandoffInputs` 117-123)
- `.claude/workspaces/seo/satellite-network/runbook.md` (row 8, line 38)
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (`gatherSite` 153-179, `fallbackSite` 181-203)
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (`LedgerSite` 58-68, `main` 584-640)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (all `join(siteRoot, 'dist')` sites listed in D5)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (all `dist` writes: 293, 310-312, 329, 333, 426, 436, 552-559, 1054, 1237)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (CLI spawn 150-160)
- `.claude/hooks/tests/harness/temp-project-root.ts` (env contract)
- `.claude/docs/framework-overview.md` (Deliverables 323-405), `.claude/docs/llm-context.md` (Deliverables 100-104)
- `.claude/skills/cast-satellite-status-report/SKILL.md` (line 73)
- `learnings/LESSONS.md` (leaf artifacts go to the registered checkout; red-baseline criteria)

## Interfaces

- `siteArtifactRoot(networkId: string, siteId: string): string` — `join(repoRoot(), 'seo', 'satellite-network', networkId, siteId)`; honors `CLAUDE_PROJECT_DIR` via `detectRepoRoot`.
- `resolveImageBootstrapHandoffInputs(networkId, siteId, siteRoot): Promise<ImageBootstrapHandoffInputs>` — signature unchanged; `main()` supplies the derived root.
- `gatherNetworkState(handoff: StatusHandoff): NetworkState` — unchanged signature; internally derives per-site roots.
- `run-drip-cadence.ts` CLI: `--network-root <dir> [--dry-run|--apply|--force|--accept-stale-inventory]` — unchanged; per-site root now derived from `config.network_id` + `site.site_id`.
- `siteDist(siteRoot: string): string` — new private helper in `audit-core.ts` returning `join(siteRoot, '07-build', 'dist')`.

## Ordered checklist

1. `orchestrator-wrapper.ts`: derive `siteArtifactRoot` in `main()`, drop `<site-root>` argv, update usage string → `runbook.md` row 8 drops `<site-root>` → `orchestrator-wrapper.test.ts` spawn drops the arg.
2. `gather-network-state.ts`: import `siteArtifactRoot`, derive per-site root in `gatherSite`, thread into `fallbackSite`, emit derived root in `SiteState.artifact_root`.
3. `run-drip-cadence.ts`: import `siteArtifactRoot`, replace `resolveFromCwd(site.artifact_root)`, drop `artifact_root` from `LedgerSite`.
4. Drip fixture migration: `regenerate-fixture.ts` (site dirs, ledger `artifact_root`, `page_inventory_path_pattern`), `run-fixture.ts` (`fixtureEnv` + all `sites/site-N` paths), `validate-schemas.ts` inventory path, `kit/quickref.md` line 7.
5. `audit-core.ts`: add `siteDist`, convert all dist call sites → `test/run-fixtures.ts` writes under `07-build/dist` → subroutine input lines + `SKILL.md` line 68.
6. Docs: `framework-overview.md`, `llm-context.md`, `cast-satellite-status-report/SKILL.md` line 73.
7. New `hooks/tests/test-satellite-network-paths.ts` + `package.json` script + `framework:verify:core` entry.
8. Regenerate `checksums.json`; run verification below.

## Acceptance criteria

1. `orchestrator-wrapper.ts` usage reads `image-bootstrap-handoff-inputs <network-id> <site-id>`; `main()` derives `siteArtifactRoot(networkId, siteId)`; no `<site-root>` argv remains; `runbook.md` row 8 command drops `<site-root>`.
2. `gather-network-state.ts` and `run-drip-cadence.ts` resolve site artifacts through `siteArtifactRoot`; no `site.artifact_root` join remains in either file; `hooks/tests/test-satellite-network-paths.ts` asserts both consumers read where the wrapper writes and passes.
3. `audit-core.ts` reads `07-build/dist` exclusively; `test/run-fixtures.ts` writes fixtures there; `bun run test:audit-satellite-network` exits 0.
4. `framework-overview.md` and `llm-context.md` state the repo-root artifact root `seo/satellite-network/<network_id>/`; `cast-satellite-status-report/SKILL.md` names `admin-bootstrap-operator-ds` as `operator_ds_root` owner.
5. `bun run hooks:selftest` exits 0 (orchestrator-wrapper.test.ts updated spawn still green); `bun run hooks:parity && bun run contracts:verify` exit 0; `bun .claude/hooks/tests/test-satellite-network-paths.ts` exits 0; `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` exits 0.

## Verification

```text
bun .claude/hooks/tests/test-satellite-network-paths.ts
bun run hooks:selftest
bun run test:audit-satellite-network
bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts
bun run test:cast-satellite-status-report
bun run test:satellite-network-blueprint
bun run hooks:parity && bun run contracts:verify
```

End-to-end evidence: the new paths test leaves its temp root until cleanup; record the passing command output in the implementation report.

## Open limitation

The ledger `sites[].artifact_root` field remains schema-required and stored, but consumers now ignore it for resolution; a drifted stored value is undetected by anything in this leaf. Removing or reconciling the field belongs to the ledger-contract work in the sibling leaves (`state-authority`, `republish-route`).

## Dependencies

None.
