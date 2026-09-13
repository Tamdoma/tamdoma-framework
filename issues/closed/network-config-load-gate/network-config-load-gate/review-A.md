# Review A: network-config-load-gate

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `6f8e1dfd9` (`feat(network-config-load-gate): schema-validate satellite config at load in readSatelliteConfig`)
Debate: off (`debate: "no"`), no positions/rebuttal artifacts expected.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts` — 5 pass, 0 fail (rerun; new file).
- `grep -rn "networkConfigPath\|satellite-network-config.json" --include="*.ts" .claude/` — `satellite-ledger.ts` is the only semantic parser of the canonical config; other hits are path resolution (`orchestrator-wrapper.ts:74` hashing), handoff-supplied paths (`cast-satellite-status-report`, `test-audit-satellite-network`), and test writers. Criterion 5 holds.
- Reproduced defect: writing `null` to `networkConfigPath` then `readSatelliteConfig` throws `TypeError: null is not an object (evaluating 'parsed._schema_version')`, not the contracted HALT.
- Example config verified: `_schema_version` `0.5.0`, `package.size` 5, `local_qa` distribution 0, five sites — so the orchestrator-wrapper `sites` override (one `info_or_blog` site) stays schema-valid under the `allOf` local_qa rules.
- Fixture ids `fixture-network-2026-q2`, `orchestrator-wrapper-2026-q2`, `blueprint-integration-2026-q2`, `config-gate-2026-q2`, `coordination-registry-2026-q2` all satisfy the `network_id` trailing-time-token pattern.
- AREA.md files in diff: none.

## Criteria

1. `readSatelliteConfig` validates against the schema and throws `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <path>: _schema_version=<stamped>: first failing path <instancePath>: <message>` — implemented (D1-D3), but see F1: a `null` config throws a `TypeError` instead.
2. Valid config loads; `0.5.0`+invalid-body halts naming `0.5.0` and `/package/size`; `0.4.0` halts naming `0.4.0` and `/_schema_version` — all three asserted and green in `satellite-config-gate.test.ts`.
3. `_schema_version.description` no longer promises migration — confirmed ("no upgrade step exists"; see N2).
4. Fixture writers produce schema-valid configs; three suites stay green — `resolve-gate`, `orchestrator-wrapper`, blueprint all moved to `satelliteConfigFixture`; gate file green.
5. Grep evidence — confirmed above.

## Findings

- F1 (Fix): `readSatelliteConfig` crashes on a `null` config file. `parsed` is `null`, so `parsed._schema_version` throws `TypeError: null is not an object` before the HALT is built. `null` is valid JSON and fails schema validation (`type: "object"`), so criterion 1's contract — every schema-invalid config throws `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` naming the path and stamped version — is broken for this input. Every other non-object JSON value (string, number, array, boolean) reaches the HALT correctly; `null` is the lone crash. Reproduced: `writeFileSync(networkConfigPath(id), 'null')` then `readSatelliteConfig(id)` → `TypeError`. One-line fix: `typeof parsed?._schema_version === 'string' ? parsed._schema_version : '<missing>'` (or equivalent null guard).
- N1 (Nit): `satelliteConfigFixture`'s `sites` override is typed `SatelliteNetworkConfig['sites']` (`{site_id, target_city}[]`), but the plan and callers pass schema-complete site objects (`site_type`, `working_title`, `persona_angle`, `target_keywords`, `domain`). Harmless today because `tsconfig.hooks.json` excludes `**/tests/**` and the one typechecked caller (`test-satellite-network-blueprint.ts`) doesn't pass `sites`; a future typechecked caller passing a full site would hit an excess-property error. Signature/type mismatch, not a runtime defect.
- N2 (Nit): schema description reads "no upgrade step exists" where plan D5 quoted "no migration step exists." Semantically equivalent and satisfies criterion 3 (and the test asserting no `migration` substring), but deviates from the plan's exact text despite the verbatim-assertion lesson noted in the plan's read-first list.

## Verdict

`fix` — F1 is a reproducible contract defect in the error path; N1/N2 are non-blocking.

## Re-check after check.fix (round 1)

Repair diff `6f8e1dfd9..b9c2a6586` (`fix(network-config-load-gate): null-guard stamped version read in config gate`).

- F1 confirmed fixed: `parsed?._schema_version` guards the null case; new test `a null config halts with the schema-mismatch error instead of a TypeError` asserts `SATELLITE_CONFIG_SCHEMA_MISMATCH` and `_schema_version=<missing>`. Reran `bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts` — 6 pass, 0 fail.
- No defect introduced by the repair: the diff is the one-line guard plus the regression test, nothing else.
- N1 and N2 unchanged, still non-blocking.

Re-check verdict: `nits` — F1 resolved, two standing Nits remain.

## Merge evidence

- Lesson recorded from N1: `learnings/history/2026-09-13-fixture-helper-consumer-view-type.md` + LESSONS.md line, committed `edf036df4`.
- Rebased onto `origin/main` `ac00aeb87` (clean, no conflicts); post-rebase head `edf036df4`. `AKROGON_BASE` refreshed to `ac00aeb875e88eb0fb4fb25daa30a0bf003d60dc`.
- Post-rebase checks: `bun run hooks:parity` 13/13 pass; `bun run contracts:verify` ok (pre-existing `outputs_written` warnings only); `test` (parity+contracts) pass; `test_changed` (parity+contracts) pass; `bun run hooks:selftest` 1328 pass, 0 fail.
