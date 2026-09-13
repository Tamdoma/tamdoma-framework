# Plan: network-config-load-gate

## Read first

- `issues/open/network-config-load-gate/network-config-load-gate/brief.md` — done-criteria 1-3.
- `issues/open/network-config-load-gate/network-config-load-gate/design.md` — locked decision "4a": load-time schema validation in `readSatelliteConfig` only; migration walk foreclosed. Owned: `satellite-ledger.ts` config loader, schema description text, tests.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `readSatelliteConfig` at line 72 is a bare `readJson` cast; the gate lands here.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — Draft 2020-12 schema; `_schema_version` const `"0.5.0"`, description at line 38 promises migration.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` — verified schema-valid; the fixture base for every config write.
- `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` — existing Ajv2020 + ajv-formats validation pattern to mirror (`strict: false, allErrors: true`).
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` — `fileURLToPath(new URL('../schemas/…', import.meta.url))` schema-path convention and `HALT: SATELLITE_*` error format.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `readSatelliteConfig` callers: `resolveImageBootstrapHandoffInputs` (line 124), `readNetworkConcurrencyCap` (line 171); `phaseInputPaths` (line 74) resolves the config path for hashing only.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `approveSatelliteGate` calls `readSatelliteConfig` for `strategy.audit_evidence_ttl_days`.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`, `.claude/hooks/tests/resolve-gate.test.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — fixture writers that must produce schema-valid configs.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` redirects `rootSpecDir()` via `TAMDOMA_TEST_SPEC_ROOT`.
- `learnings/LESSONS.md` — leaf artifacts belong in the registered checkout's `issues/` tree; verbatim-assertion lesson applies to the schema description edit.

## Decisions

- **D1 — Validation lives inside `readSatelliteConfig`, nowhere else.** The function parses `networkConfigPath(networkId)`, then validates the parsed object against `satellite-network-config.schema.json` before returning. No migration walk (foreclosed by design "4a"). No version pre-check: `_schema_version` mismatch is just the first schema failure like any other.
- **D2 — Ajv2020 + ajv-formats, module-lazy compiled validator.** Mirror `preflight.ts`: `new Ajv2020({ strict: false, allErrors: true })`, `addFormats(ajv)`, `ajv.compile(schema)`. Compile once behind a module-level lazy initializer — `readSatelliteConfig` is called per phase decision and per site. Schema path resolved as `fileURLToPath(new URL('../schemas/satellite-network-config.schema.json', import.meta.url))` so it resolves against the module, not cwd or the temp spec root (the config path is spec-root-relative; the schema is framework-file-relative — different roots).
- **D3 — Halt error names stamped version and first failing path.** On validation failure throw `Error` shaped `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <configPath>: _schema_version=<stamped>: first failing path <instancePath or (root)>: <ajv message>`. `<stamped>` is `parsed._schema_version` when a string, else `<missing>`. First failing path is `validate.errors[0]` — deterministic under `allErrors: true` since Ajv emits errors in schema-evaluation order. Matches the `HALT: SATELLITE_*` convention in `orchestrator-wrapper.ts`/`satellite-tokens.mjs`.
- **D4 — `SatelliteNetworkConfig` gains `_schema_version: string`.** The schema requires it; the interface should say so. No other interface changes — the schema is the boundary contract, the interface stays a consumer view.
- **D5 — Schema description stops promising migration.** `_schema_version.description` becomes: "Config schema version. A value other than this schema's const halts config loading; no migration step exists." This is the only doc that promises a migration step for this config (README line 43-50 governs authoring version bumps, runbook line 71 already says schema-invalid configs halt at foundation-init — both stay).
- **D6 — Fixture helper: example config plus caller overrides.** New `.claude/hooks/tests/harness/satellite-config-fixture.ts` exports `satelliteConfigFixture(overrides?: { network_id?: string; network_concurrency_cap?: number; audit_evidence_ttl_days?: number; sites?: SatelliteNetworkConfig['sites'] }): SatelliteNetworkConfig` — reads `examples/satellite-network-config.example.json` via `import.meta.dir`-relative path, applies the named overrides, returns the object. One definition of "valid config" for all fixture writers; a future schema bump breaks one file, not four.
- **D7 — Three fixture writers move to the helper; two invalid network ids get renamed.**
  - `resolve-gate.test.ts` `writeFixture`: config becomes `satelliteConfigFixture({ network_id: networkId, audit_evidence_ttl_days: 30 })` (`fixture-network-2026-q2` already matches the `network_id` pattern).
  - `orchestrator-wrapper.test.ts`: `networkId` renamed `orchestrator-wrapper-fixture` → `orchestrator-wrapper-2026-q2` (schema requires a trailing time token); config becomes `satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: 3, sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ', …required site fields }] })` — the test asserts `geography === 'Phoenix, AZ'` and `site-1` presence, so the override site carries the schema-required site fields (`site_type`, `working_title`, `persona_angle`, `target_keywords`, `domain`) with `target_city: 'Phoenix, AZ'`. The in-test `config` object passed to `buildImageBootstrapHandoffInputs` stays as-is (pure function, no validation).
  - `test-satellite-network-blueprint.ts`: `setUpFixtureRun` `networkId` renamed `blueprint-integration-fixture-test` → `blueprint-integration-2026-q2`; both `writeJson(networkConfigPath(…))` calls (lines ~335 and ~449) become `satelliteConfigFixture({ network_id: networkId, network_concurrency_cap: networkConfig.network_concurrency_cap, audit_evidence_ttl_days: networkConfig.strategy.audit_evidence_ttl_days })` so the written config agrees with the fixture values the test asserts on.
- **D8 — New test file `.claude/hooks/tests/satellite-config-gate.test.ts`.** Uses `createTempProjectRoot` + `networkConfigPath` like its siblings. Cases: (a) valid config loads and returns `network_id`/`network_concurrency_cap`; (b) stamped `0.5.0` + `package.size: 7` rejects with message containing `SATELLITE_CONFIG_SCHEMA_MISMATCH`, `0.5.0`, and `/package/size`; (c) `_schema_version: '0.4.0'` + otherwise-valid body rejects naming `0.4.0` and `/_schema_version`; (d) end-to-end: `spawnSync` `orchestrator-wrapper.ts image-bootstrap-handoff-inputs` against the invalid config exits non-zero with the halt text on stderr (mirrors the existing spawnSync pattern, passes `TAMDOMA_TEST_SPEC_ROOT`); (e) schema file `_schema_version.description` no longer contains `migration`.

## Interfaces

- `satelliteConfigFixture(overrides)` in `.claude/hooks/tests/harness/satellite-config-fixture.ts` — returns a schema-valid `SatelliteNetworkConfig` object; importable from `hooks/tests/` and `workflow/scripts/`.
- `SatelliteNetworkConfig._schema_version: string` (added).
- Halt contract: `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <path>: _schema_version=<stamped>: first failing path <instancePath>: <message>`.

## Ordered checklist

1. `.claude/hooks/tests/harness/satellite-config-fixture.ts` — D6 helper.
2. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — D1-D4: Ajv imports, lazy validator, validation in `readSatelliteConfig`, `_schema_version` on the interface.
3. `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — D5 description.
4. `.claude/hooks/tests/resolve-gate.test.ts` — D7 fixture.
5. `.claude/hooks/tests/orchestrator-wrapper.test.ts` — D7 fixture + networkId rename.
6. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — D7 fixtures + networkId rename.
7. `.claude/hooks/tests/satellite-config-gate.test.ts` — D8 cases.

## Acceptance criteria → tests

- C1 (validate + halt naming version and first failing path): D8 cases (b), (c) assert the message carries `SATELLITE_CONFIG_SCHEMA_MISMATCH`, the stamped version, and the first failing `instancePath`.
- C2 (every phase loads through `readSatelliteConfig`; grep proves no other raw read): evidence grep `grep -rn "networkConfigPath\|satellite-network-config.json" --include="*.ts" .claude/` shows the only parse of the canonical config inside `readSatelliteConfig`; `orchestrator-wrapper.ts:74` resolves the path for `evaluatePhaseInputs` hashing (bytes, not a semantic read); `arch-define-entity/scripts/check-leaf-9-dependency.ts` reads the schema file, not a config. Record the grep output in the leaf report.
- C3 (fixtures): D8 cases (a), (d) cover valid-load and first-phase halt; case (e) covers the schema description. Existing fixture suites (`resolve-gate`, `orchestrator-wrapper`, blueprint runner) stay green via D7.

## Verification

- `bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/resolve-gate.test.ts`
- `bun run test:satellite-network-blueprint`
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify && bun run hooks:typecheck`
- `grep -rn "networkConfigPath\|satellite-network-config.json" --include="*.ts" .claude/ | grep -v node_modules` — confirm `satellite-ledger.ts` is the only consumer that parses the canonical config.

## Open limitations and notes for review

- Handoff-driven skills that receive `network_config_path` (`cast-satellite-status-report`, `test-audit-satellite-network`, `dev-cf-pages-deploy`, `dev-anonymize-dom`) parse the operator-supplied file directly; only the status-report preflight schema-validates it. The design's owned list is `satellite-ledger.ts` + schema text + tests, so rewiring those skills is out of scope; the gate covers the canonical `networkConfigPath(networkId)` load. If the brief's "every satellite phase" is read to include handoff-path config loads, that is a brief/design conflict flagged here for review — design wins per the standing rule.
- `network_id` inside the config is not checked against the directory `networkId`; schema pattern only. Not added — outside the criteria.
- `orchestrator-wrapper.test.ts` and `test-satellite-network-blueprint.ts` networkId renames are forced by the schema's `network_id` pattern; both ids are fixture-local.
