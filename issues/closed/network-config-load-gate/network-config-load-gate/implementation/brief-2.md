# Brief 2: migrate existing fixture writers to schema-valid configs

## 1. Goal

Make every existing fixture that writes `networkConfigPath(...)` produce a schema-valid config via `satelliteConfigFixture` (plan D7), so the new load gate does not break them. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/network-config-load-gate`. Depends on brief-1's helper at `.claude/hooks/tests/harness/satellite-config-fixture.ts` — read it first for the exact signature.

## 2. Acceptance criteria

1. `.claude/hooks/tests/resolve-gate.test.ts` `writeFixture` writes `satelliteConfigFixture({ network_id: networkId, audit_evidence_ttl_days: 30 })`; `networkId` stays `fixture-network-2026-q2` (already pattern-valid).
2. `.claude/hooks/tests/orchestrator-wrapper.test.ts`: `networkId` renamed `orchestrator-wrapper-fixture` → `orchestrator-wrapper-2026-q2`; `writeFixture` writes `satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: 3, sites: [<one full site object>] })` where the site carries `site_id: 'site-1'`, `site_type: 'info_or_blog'`, `working_title`, `persona_angle`, `target_city: 'Phoenix, AZ'`, `target_keywords: ['<any>']`, `domain: { mode: 'new', preferred_name: '<any>' }`. The in-test `config` object passed to `buildImageBootstrapHandoffInputs` is unchanged (pure function).
3. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: `setUpFixtureRun` `networkId` renamed `blueprint-integration-fixture-test` → `blueprint-integration-2026-q2`; both `writeJson(networkConfigPath(networkId), {...})` calls (~line 335 `validateCheckpointBehavior`, ~line 449 `setUpFixtureRun`) write `satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: <existing value>, audit_evidence_ttl_days: <existing value> })` preserving the values each call site already used (line 449 sources them from `networkConfig`; line 335 used `audit_evidence_ttl_days: 30` and no cap).
4. `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts` exits 0 and `bun run test:satellite-network-blueprint` exits 0.

## 3. Read-first list

- `plan.md` D7 (same directory as this brief's parent).
- `.claude/hooks/tests/harness/satellite-config-fixture.ts` — landed helper; copy its import style.
- The three target files listed in criteria.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `network_id` pattern (kebab-case ending `-YYYY-qN` or `-YYYY-MM`), required site fields.
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

- `resolve-gate.test.ts` — replace the inline config object in `writeFixture`; add the helper import.
- `orchestrator-wrapper.test.ts` — rename `networkId`, replace the inline config in `writeFixture`, add the helper import.
- `test-satellite-network-blueprint.ts` — rename `networkId` in `setUpFixtureRun`, replace both inline config writes, add the helper import (path: `../../hooks/tests/harness/satellite-config-fixture`).
- `satelliteConfigFixture(overrides)` — see the landed helper; `sites` entries are `SatelliteNetworkConfig['sites']` elements.

## 5. Do-not

- Do not change any assertion, ledger fixture, or deploy-readiness fixture — only the config writes and the two network ids.
- Do not hand-write a full config literal where the helper suffices — one definition of valid.
- Do not rename anything else; the ids are fixture-local but minimal diffs win.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. These exclusions stand because the leaf owns only the config-load path and fixture validity, not test semantics.

## 6. Ordered steps

1. Read the landed helper; confirm signature.
2. Edit `resolve-gate.test.ts`; run its isolated test.
3. Edit `orchestrator-wrapper.test.ts`; run its isolated test.
4. Edit `test-satellite-network-blueprint.ts`; run `bun run test:satellite-network-blueprint`.
5. Advisory size: 3 files, under 15 turns.

## 7. Commands

`export AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify`

Plus the targeted commands in step 6 for green evidence.

## 8. Done-when, evidence and report

All four criteria verified with pasted command output.

Changed files and reasons:
- `.claude/hooks/tests/resolve-gate.test.ts` — added `satelliteConfigFixture` import; `writeFixture` now writes `satelliteConfigFixture({ network_id: networkId, audit_evidence_ttl_days: 30 })` (criterion 1).
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — added import; renamed `networkId` to `orchestrator-wrapper-2026-q2`; `writeFixture` writes `satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: 3, sites: [<full site object: site-1, info_or_blog, Phoenix, AZ, domain mode new>] })`. In-test `config` object untouched (criterion 2).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — added import; renamed `setUpFixtureRun` `networkId` to `blueprint-integration-2026-q2`; both `writeJson(networkConfigPath(...))` calls now use `satelliteConfigFixture` preserving prior values (validateCheckpointBehavior: ttl 30, no cap; setUpFixtureRun: cap and ttl from `networkConfig`) (criterion 3).

Tests run:
- `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts` — 15 pass, 0 fail, exit 0.
- `bun run test:satellite-network-blueprint` — all 24 results PASS, exit 0.
- `export AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify` — parity 13 pass / 0 fail; contracts ends `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio subroutines, unrelated).

Known limitations: none known.
Unverified criteria: none.
