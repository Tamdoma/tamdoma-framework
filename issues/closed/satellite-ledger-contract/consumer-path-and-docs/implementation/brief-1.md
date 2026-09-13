# Brief 1: consumer path derivation + paths test

## 1. Goal

Wrapper, status-report gather, and drip engine all derive site roots from `siteArtifactRoot(networkId, siteId)`; a new standalone test proves both consumers read where the wrapper writes. Plan decisions D1, D2, D3, D4, D7, D8.

## 2. Acceptance criteria

1. `orchestrator-wrapper.ts` `main()` accepts `image-bootstrap-handoff-inputs <network-id> <site-id>` (no `<site-root>`), derives `siteArtifactRoot(networkId, siteId)`, passes it to `resolveImageBootstrapHandoffInputs`; usage string updated. `runbook.md` row 8 command drops `<site-root>`. `orchestrator-wrapper.test.ts` CLI spawn drops the `artifactRoot` argv entry and still passes.
2. `gather-network-state.ts` joins no `site.artifact_root`; per-site root comes from `siteArtifactRoot(ledger.network_id, site.site_id)`; emitted `SiteState.artifact_root` is the derived root.
3. `run-drip-cadence.ts` uses `siteArtifactRoot(config.network_id, site.site_id)` instead of `resolveFromCwd(site.artifact_root)`; `artifact_root` removed from its `LedgerSite` type.
4. Drip fixture suite migrated: `regenerate-fixture.ts` writes sites under `<fixtureRoot>/seo/satellite-network/fixture-drip-2026-q2/<site_id>/` with canonical ledger `artifact_root` strings and matching `page_inventory_path_pattern`; `run-fixture.ts` sets `CLAUDE_PROJECT_DIR` to the resolved fixture root in `fixtureEnv` and repoints every `sites/site-N` path; `validate-schemas.ts` repoints its inventory path; `kit/quickref.md` line 7 names `seo/satellite-network/<network_id>/<site_id>/09-maintenance/drip-suggestions.json`. `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` exits 0.
5. New `.claude/hooks/tests/test-satellite-network-paths.ts` (standalone `bun` script, not `bun:test` — the filename is not discovered by `bun test`) passes: wrapper CLI emits `output_path === siteArtifactRoot(...)`; `gatherNetworkState` reads persona from the derived root while the ledger's stored `artifact_root` points at a bogus empty path; spawned `run-drip-cadence.ts` writes `09-maintenance/drip-suggestions.json` under the derived root for a `halted` site.
6. `package.json` gains `test:satellite-network-paths` (`bun .claude/hooks/tests/test-satellite-network-paths.ts`) and `framework:verify:core` chains it after `test:satellite-network-blueprint`. `checksums.json` regenerated via `bun .claude/hooks/scripts/generate-checksums.ts`.

## 3. Read-first list

- `issues/open/satellite-ledger-contract/consumer-path-and-docs/plan.md` (in the registered checkout, not the worktree)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`main()` at bottom)
- `.claude/workspaces/seo/satellite-network/runbook.md` line 38
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` lines 148-160 (spawn pattern to copy)
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (`gatherSite` ~153-179, `fallbackSite` ~181-203)
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (`LedgerSite` ~58-68, `main` ~584-640, `classifySite` ~306-310)
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts`, `test/run-fixture.ts`, `scripts/validate-schemas.ts`, `kit/quickref.md`
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` line 4 (import pattern)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `orchestrator-wrapper.ts`: import `siteArtifactRoot` alongside existing `networkConfigPath, networkLedgerPath` import; `main()` destructures `[command, networkId, siteId]`, derives `siteArtifactRoot(networkId, siteId)`, calls `resolveImageBootstrapHandoffInputs(networkId, siteId, siteRoot)`. Do not change exported signatures.
- `runbook.md` row 8: remove ` <site-root>` from the command text only.
- `orchestrator-wrapper.test.ts`: remove `artifactRoot` from the `spawnSync` argv array (~line 156).
- `gather-network-state.ts`: add `import { siteArtifactRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';`. In `gatherSite`, compute `const siteRoot = siteArtifactRoot(ledger.network_id, site.site_id)` and use it for the four joins and `artifact_root` in the returned `SiteState`. `fallbackSite` needs the derived root for `source_artifact`/`artifact_root` — pass `siteRoot` in as a parameter (compute it in `gatherNetworkState`'s map callback or inside `fallbackSite`; simplest: compute once in `gatherSite` and pass to `fallbackSite`).
- `run-drip-cadence.ts`: add the same import; line ~610 `const siteRoot = siteArtifactRoot(config.network_id, site.site_id);`; delete `artifact_root` from `LedgerSite`.
- `regenerate-fixture.ts`: add `const siteRootFor = (siteId: string): string => \`${fixtureRoot}/seo/satellite-network/fixture-drip-2026-q2/${siteId}\`;`; site writes use `siteRootFor(siteId)`; ledger `artifact_root: \`seo/satellite-network/fixture-drip-2026-q2/${site.site_id}\``; `page_inventory_path_pattern: \`${fixtureRoot}/seo/satellite-network/fixture-drip-2026-q2/<site_id>/09-maintenance/page-inventory.json\``.
- `run-fixture.ts`: `fixtureEnv` gains `CLAUDE_PROJECT_DIR: resolve(fixtureRoot)`; add `const siteRootFor = (siteId: string): string => join(fixtureRoot, "seo", "satellite-network", "fixture-drip-2026-q2", siteId);` and replace all `join(root, "sites/site-N/...")` with `join(siteRootFor("site-N"), "...")`.
- `validate-schemas.ts`: inventory path becomes `join(skillRoot, "test", "fixtures", "satellite-network", "drip-cadence-fixture", "seo", "satellite-network", "fixture-drip-2026-q2", "site-1", "09-maintenance", "page-inventory.json")`.
- `kit/quickref.md` line 7: `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json` → `seo/satellite-network/<network_id>/<site_id>/09-maintenance/drip-suggestions.json`.
- New `.claude/hooks/tests/test-satellite-network-paths.ts`: standalone script with an `assert` helper (copy the style of `write-satellite-publish-cadence/test/run-fixture.ts`). Flow:
  1. `const project = createTempProjectRoot('satellite-network-paths-')` (sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` in `process.env`; spawned children inherit).
  2. Write `satellite-network-config.json` at `networkConfigPath(networkId)` (`{network_id, strategy:{audit_evidence_ttl_days:30}, sites:[{site_id:'site-1',target_city:'Phoenix, AZ'}]}`).
  3. Spawn `process.execPath .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts image-bootstrap-handoff-inputs <networkId> site-1`; assert exit 0 and `JSON.parse(stdout).output_path === siteArtifactRoot(networkId, 'site-1')`.
  4. Write a gather-side `network/` dir under `project.root` with `network-config.json` (`{client:{industry},geography:{city,region},package:{size,tier},cross_link_mode}`) and `ledger.json` (`network_id`, `current_state`, `sites:[{site_id:'site-1',site_type:'partner_business',current_state:'building',artifact_root:<bogus path under project.root>,domain:null,phase_log:[]}]` — match the `Ledger` type in gather-network-state.ts). Write persona `{business_name:'Derived Root Co',tone,biography,_schema_version:'1.0.0',persona_id:'site-1-persona',voice:'practical'}` only at `join(siteArtifactRoot(networkId,'site-1'),'01-persona','persona.json')`.
  5. Call `gatherNetworkState({$schema:'handoff-v1',inputs:{network_id:networkId,network_root:<abs network dir>,frozen_time_iso:'2026-05-20T00:00:00.000Z'},outputs:{}})`; assert `sites[0].business_name === 'Derived Root Co'`, `sites[0].artifact_root === siteArtifactRoot(networkId,'site-1')`, `partial_render.sites` empty, and `!existsSync(bogusRoot)`.
  6. Write a drip-side `drip-network/` dir: `network-config.json` (drip `Config` shape; pool paths absolute under that dir; `page_inventory_path_pattern` = `join(project.root,'seo','satellite-network',networkId,'<site_id>','09-maintenance','page-inventory.json')`), `ledger.json` (drip `Ledger` shape; site `current_state:'halted'`, `drip_state:'active'`, bogus `artifact_root`), `approved-authority-pool.json` (`{network_id,last_curated_at,banned_domains:[],site_domains:[],entries:[]}`), `approved-dilutor-pool.json` (`{network_id,last_curated_at,candidates:[]}`), `banned-outbound-domains.json` (`{domains:['banned.example']}`), `site-domains.json` (`{domains:[{site_id:'site-1',domain:'site-1.example'}]}`). Write `09-maintenance/page-inventory.json` under the derived root (`{_schema_version:'1.0.0',network_id,site_id:'site-1',last_synced_at:'2026-05-10T00:00:00Z',pages:[]}`).
  7. Spawn `process.execPath .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-root <abs drip-network>` with env `{...process.env, DRIP_CADENCE_FIXTURE_NOW:'2026-05-20T00:00:00.000Z'}`; assert exit 0 and `existsSync(join(siteArtifactRoot(networkId,'site-1'),'09-maintenance','drip-suggestions.json'))`.
  8. `project.cleanup()` in a `finally`; print a pass line; throw on any assert failure.
- `package.json`: add `"test:satellite-network-paths": "bun .claude/hooks/tests/test-satellite-network-paths.ts"` near the other `test:satellite-*` scripts; append `&& bun run test:satellite-network-paths` after `test:satellite-network-blueprint` inside `framework:verify:core`.
- Regenerate `.claude/hooks/checksums.json` last.

## 5. Do-not, reasons and exceptions

- Do not change `resolveImageBootstrapHandoffInputs`, `decidePhaseRun`, `decideAndRecordPhaseRun`, `buildDevBuildAstroHandoffInputs`, or `buildImageBootstrapHandoffInputs` signatures — existing tests pin them; exception: none without a revised brief.
- Do not remove `artifact_root` from ledger JSON fixtures or `ledger.schema.json` — schema-required, sibling leaves own the ledger contract.
- Do not convert the new test to `bun:test` or rename it — the criterion names `test-satellite-network-paths.ts` and `bun test` would not discover it anyway.
- Do not write under `issues/` in the worktree — artifacts live in the registered checkout only.
- Do not touch audit-core, audit fixtures, or the three doc lines — that is brief-2.
- Mismatch: return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Wrapper `main()` + runbook + wrapper test spawn (criterion 1). Run `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` — red first if you run it before the wrapper edit, green after.
2. `gather-network-state.ts` derivation (criterion 2).
3. `run-drip-cadence.ts` derivation + `LedgerSite` (criterion 3).
4. Fixture migration: `regenerate-fixture.ts`, `run-fixture.ts`, `validate-schemas.ts`, `quickref.md` (criterion 4). Run `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`.
5. New `test-satellite-network-paths.ts` (criterion 5). Run `bun .claude/hooks/tests/test-satellite-network-paths.ts`.
6. `package.json` script + `framework:verify:core` entry; regenerate `checksums.json` (criterion 6).
7. Run the changed-test command below.

Advisory size: ~10 files, under 45 turns.

## 7. Commands

```text
AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted runs as named in steps: `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts`, `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, `bun .claude/hooks/tests/test-satellite-network-paths.ts`, `bun run test:cast-satellite-status-report`.

## 8. Done-when, evidence and report

All six criteria verified with pasted command output. The paths test is the end-to-end evidence: it spawns the real wrapper CLI and the real drip engine against a temp project.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
