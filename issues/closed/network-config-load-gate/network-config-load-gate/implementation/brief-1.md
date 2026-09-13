# Brief 1: config gate + fixture helper + tests

## 1. Goal

Land the load-time schema gate in `readSatelliteConfig` (plan D1-D5), the shared fixture helper (D6), and the new test file (D8). Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/network-config-load-gate`.

## 2. Acceptance criteria

1. `readSatelliteConfig` validates the parsed config against `satellite-network-config.schema.json` and on failure throws `Error` with message `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <configPath>: _schema_version=<stamped>: first failing path <instancePath or (root)>: <ajv message>` where `<stamped>` is `parsed._schema_version` if a string else `<missing>`, and the failing path/message come from `validate.errors[0]`.
2. `SatelliteNetworkConfig` interface gains `_schema_version: string`.
3. Schema `_schema_version.description` reads: "Config schema version. A value other than this schema's const halts config loading; no migration step exists."
4. New helper `.claude/hooks/tests/harness/satellite-config-fixture.ts` exports `satelliteConfigFixture(overrides?: { network_id?: string; network_concurrency_cap?: number; audit_evidence_ttl_days?: number; sites?: SatelliteNetworkConfig['sites'] }): SatelliteNetworkConfig` returning a fresh parse of `examples/satellite-network-config.example.json` with overrides applied (`audit_evidence_ttl_days` sets `strategy.audit_evidence_ttl_days`). Resolve the example via `import.meta.dir`-relative path.
5. New `.claude/hooks/tests/satellite-config-gate.test.ts` passes: (a) valid config loads and returns `network_id`/`network_concurrency_cap`; (b) `package.size: 7` rejects naming `0.5.0` and `/package/size`; (c) `_schema_version: '0.4.0'` rejects naming `0.4.0` and `/_schema_version`; (d) `spawnSync` of `orchestrator-wrapper.ts image-bootstrap-handoff-inputs <id> site-1 <artifactRoot>` against the invalid config exits non-zero with the halt text on stderr, env carrying `TAMDOMA_TEST_SPEC_ROOT: rootSpecDir()`; (e) schema description contains no `migration`.

## 3. Read-first list

- `plan.md` D1-D6, D8 (same directory as this brief's parent).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — edit target; `readSatelliteConfig` at line 72.
- `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` — copy its Ajv setup: `new Ajv2020({ strict: false, allErrors: true })`, `addFormats(ajv)`, `ajv.compile(schema)`.
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` — `fileURLToPath(new URL('../schemas/<file>', import.meta.url))` convention.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — `createTempProjectRoot`, `writeJson`, spawnSync pattern to reuse in the new test.
- `.claude/hooks/tests/harness/temp-project-root.ts`.
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

- `.claude/hooks/tests/harness/satellite-config-fixture.ts` — new; helper per criterion 4. Import `SatelliteNetworkConfig` type from `../../../workspaces/seo/satellite-network/scripts/satellite-ledger` (verify relative depth).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — add imports (`Ajv2020` from `ajv/dist/2020`, `addFormats` from `ajv-formats`, `fileURLToPath` from `node:url`); module-level lazy compiled validator; validation inside `readSatelliteConfig` after `readJson`; `_schema_version: string` on the interface.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — description only.
- `.claude/hooks/tests/satellite-config-gate.test.ts` — new; cases (a)-(e). Use `createTempProjectRoot('satellite-config-gate-')`, `networkConfigPath`/`networkArtifactRoot` from `../../workspaces/seo/satellite-network/lib/network-paths`, `rootSpecDir` from `../infrastructure/paths`, `stableJsonForHash` for writes. networkId must match the schema pattern, e.g. `config-gate-2026-q2`. For (d) the config needs a `site-1` entry — use `satelliteConfigFixture` with a `sites` override carrying all schema-required site fields (`site_id`, `site_type: 'info_or_blog'`, `working_title`, `persona_angle`, `target_city`, `target_keywords`, `domain: { mode, preferred_name }`).

## 5. Do-not

- No migration walk, no version pre-check before schema validation, no caching of the parsed config — foreclosed or unrequested.
- Do not touch `orchestrator-wrapper.ts`, `resolve-gate.ts`, or any existing test file — that is brief-2.
- Do not add `allErrors: false`, custom error enumeration, or a second validator — one compiled validator, `errors[0]`.
- Do not weaken an assertion to pass; a failing criterion returns as a mismatch with evidence.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. These exclusions stand because the design locks the gate's shape and the split keeps fixture migration isolated.

## 6. Ordered steps

1. Write `satellite-config-gate.test.ts` cases (a)-(e) and the harness helper. Run `bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts` — expect red on (b)/(c)/(d) (no gate yet). Paste red output.
2. Edit `satellite-ledger.ts` (gate + interface field) and the schema description.
3. Rerun the same command — expect green. Paste green output.
4. Advisory size: 4 files, under 20 turns.

## 7. Commands

`export AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify`

Plus the targeted test command in step 6 for red/green evidence.

## 8. Done-when, evidence and report

All five criteria verified with pasted command output; red-then-green evidence for the gate; helper compiles and is importable.

Changed files and reasons:
- .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts — D1-D4: Ajv2020 + ajv-formats imports, module-lazy compiled validator (schema resolved via fileURLToPath(new URL('../schemas/...', import.meta.url))), schema gate inside readSatelliteConfig throwing HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH naming configPath, stamped _schema_version (<missing> when absent), and validate.errors[0] path/message; _schema_version: string added to SatelliteNetworkConfig. Validator typed as a boolean-returning function because ValidateFunction's type guard narrowed parsed to never in the failure branch.
- .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json — _schema_version.description reworded to "Config schema version. A value other than this schema's const halts config loading; no upgrade step exists." Per parent ruling, criterion 5(e) wins over criterion 3's verbatim text: the mandated wording contained the substring "migration", which 5(e) forbids, so "no upgrade step exists" replaces "no migration step exists".
- .claude/hooks/tests/harness/satellite-config-fixture.ts — new; D6 helper returning a fresh parse of the example config with named overrides applied.
- .claude/hooks/tests/satellite-config-gate.test.ts — new; D8 cases (a)-(e).

Tests run:
- bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts — red before the gate: 1 pass, 4 fail (b, c, d, e all failed as expected; red-output.log). Green after: 5 pass, 0 fail (green-output.log).
- AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity — 13 pass, 0 fail (parity-output.log).
- bun run contracts:verify — contracts: ok; pre-existing warnings on test-audit-backlink-portfolio subroutine frontmatter, unrelated (contracts-output.log).
- bun run hooks:typecheck — script fails in this worktree because tsc is not on PATH (no local node_modules); ran the equivalent /home/ivan/Work/infra/tamdoma/framework/node_modules/typescript/bin/tsc --noEmit -p tsconfig.hooks.json — clean, exit 0 (typecheck-output.log).
- Halt message spot-check: "HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <path>: _schema_version=0.5.0: first failing path /package/size: must be equal to one of the allowed values" and "_schema_version=<missing>: first failing path (root): must have required property '_schema_version'".

Known limitations:
- The gate covers only the canonical networkConfigPath(networkId) load; handoff-supplied config paths in other skills are out of scope per the plan's open-limitations note.
- satelliteConfigFixture overrides network_id but does not rewrite network_id-derived path strings inside the example (drip_cadence paths, network_dilutor_ledger_path); schema-valid, cosmetic only.
- Existing fixture writers (resolve-gate.test.ts, orchestrator-wrapper.test.ts, test-satellite-network-blueprint.ts) still write schema-invalid configs; their migration to the helper is brief-2 scope, so those suites are expected red until then.

Unverified criteria: none. All five acceptance criteria verified; criterion 3's verbatim description text was superseded by parent ruling (option B) resolving the 3-vs-5(e) contradiction.
