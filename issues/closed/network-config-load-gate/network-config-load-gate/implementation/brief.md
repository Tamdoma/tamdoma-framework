# Implementation brief: network-config-load-gate

## 1. Goal

Validate the satellite network config against `satellite-network-config.schema.json` inside `readSatelliteConfig` so a stamped-but-invalid config halts at first load naming the stamped version and first failing path. Plan decisions D1-D8 in `plan.md`. No migration walk (design "4a").

## 2. Acceptance criteria

1. `readSatelliteConfig` validates the parsed config against the schema and throws `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <configPath>: _schema_version=<stamped>: first failing path <instancePath or (root)>: <ajv message>` on failure.
2. A valid config loads unchanged; a `0.5.0`-stamped config with an invalid body halts naming `0.5.0` and the failing path; a `0.4.0`-stamped config halts naming `0.4.0` and `/_schema_version`.
3. The schema's `_schema_version.description` no longer promises migration.
4. All existing fixture writers that write `networkConfigPath(...)` produce schema-valid configs; `resolve-gate.test.ts`, `orchestrator-wrapper.test.ts`, and `test-satellite-network-blueprint.ts` stay green.
5. Grep evidence: `satellite-ledger.ts` is the only parser of the canonical `satellite-network-config.json`.

## 3. Read-first list

- `issues/open/network-config-load-gate/network-config-load-gate/plan.md` — D1-D8.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — the loader.
- `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` — Ajv pattern to copy.
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` — `import.meta.url` schema-path convention, `HALT:` format.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` — verified schema-valid fixture base.
- `.claude/hooks/tests/harness/temp-project-root.ts` — temp spec root.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — spawnSync + fixture patterns.
- This skill folder's `ponytail.md`.

## 4. Units

- `brief-1.md` — harness helper, loader gate, schema description, new test file (red→green).
- `brief-2.md` — migrate the three existing fixture writers to the helper; rename two non-conforming fixture network ids.

## 5. Do-not

- No migration walk, no version pre-check, no `network_id`-vs-directory check — foreclosed/out of scope.
- Do not rewire handoff-driven skills (`cast-satellite-status-report`, `test-audit-satellite-network`, `dev-cf-pages-deploy`, `dev-anonymize-dom`) — outside the design's owned list; flagged in plan for review.
- Do not edit README/runbook migration lines — they govern authoring version bumps and foundation-init, not this gate.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B.

## 6. Verification (B runs after workers)

- `bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/resolve-gate.test.ts`
- `bun run test:satellite-network-blueprint`
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify && bun run hooks:typecheck`
- `grep -rn "networkConfigPath\|satellite-network-config.json" --include="*.ts" .claude/ | grep -v node_modules`

Changed files and reasons: `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (Ajv gate in `readSatelliteConfig`, `_schema_version` on interface), `schemas/satellite-network-config.schema.json` (description drops migration promise), `.claude/hooks/tests/harness/satellite-config-fixture.ts` (new shared fixture helper), `.claude/hooks/tests/satellite-config-gate.test.ts` (new gate tests), `resolve-gate.test.ts`/`orchestrator-wrapper.test.ts`/`test-satellite-network-blueprint.ts` (schema-valid fixtures, two networkId renames). Commit 6f8e1dfd.
Tests run: `bun test --isolate satellite-config-gate.test.ts` red 1/5 → green 5/5; `bun test --isolate resolve-gate + orchestrator-wrapper` 15/15; `bun run test:satellite-network-blueprint` 24/24; `bun run hooks:selftest` 1327/0 fail; `bun run hooks:parity` 13/0; `bun run contracts:verify` ok (pre-existing warnings); `tsc -p tsconfig.hooks.json` clean via sibling worktree tsc 5.9.3 (worktree has no node_modules; `bun x tsc` pulls TS 7 which rejects `moduleResolution: node` — pre-existing config issue, unrelated).
Known limitations: handoff-driven skills parsing `network_config_path` are outside the design's owned list (flagged in plan); `network_id` is not checked against the directory name.
Unverified criteria: none.

## Repair round 1 (check.fix)

Review-A F1: `null` config crashed with `TypeError` before the HALT. Fixed with a null guard on the stamped-version read (`parsed?._schema_version`) in `satellite-ledger.ts:98`, plus a regression test in `satellite-config-gate.test.ts` asserting `SATELLITE_CONFIG_SCHEMA_MISMATCH` + `_schema_version=<missing>` on a `null` config. Fail-first verified: test fails without the guard (TypeError message, no halt code), passes with it. Repair commit `b9c2a658` (before `6f8e1dfd` → after `b9c2a658`).

Tests run: `bun test --isolate satellite-config-gate.test.ts` 6/6; `bun run hooks:selftest` 1328/0 fail; `bun run hooks:parity` 13/0; `bun run contracts:verify` ok.

Nits not repaired: N1 (helper `sites` type is the consumer view; harmless, no typechecked caller passes `sites`), N2 (description wording is the parent ruling resolving the brief's internal contradiction).
