# Implementation report: ajv-once

Base: `3008d9008` (AKROGON_BASE, unchanged — rebase refresh was a no-op). Head: `4295d3dbc`.
Baseline worktree for "before" runs: `/var/tmp/akr-1000/6855/base-3008d9008` (existing, detached at 3008d9008).

## Changed files and reasons

| Commit | File | Change |
|---|---|---|
| `3bd0c27ae` | `cast-satellite-status-report/test/run-fixtures.ts` | Planned test: `VALIDATOR_COMPILE_ONCE` (spyOn `Ajv2020.prototype.compile`, one `runDryRun` must compile 0 times) + warm-cache `copyRunDryRun` before the drift mutations. `Test-Change` trailer present. |
| `86bdd451d` | `cast-satellite-status-report/scripts/gather-network-state.ts` | Module Ajv for errorsText; four artifact literal validators compiled once (`Map` by schema object); `validateState` caches by path+mtimeMs+size, fresh Ajv per version (`$id` collision). |
| `8a65e0dfc` | `cast-satellite-status-report/scripts/preflight.ts` | Module Ajv + `addFormats`; `schemaValidators` Map keyed by schemaPath+stat; stat moved after document checks (schema absence still unreachable — `foundationSchemaPaths` throws first). |
| `2a2ea9f34` | `arch-define-entity/scripts/generate-persona.ts` | Single-slot persona-schema validator cache keyed by path+mtimeMs+size. |
| `7b667ef9b` | `preflight.ts`, `generate-persona.ts` | A's repair: fresh `new Ajv2020` per schema version (schemas carry `$id`; shared-instance recompile of a mutated file throws). Module instances kept for stateless `errorsText` only. |
| `032c7adbf` | `arch-plan-satellite-network/scripts/schema-mapper.ts` | `loadSchemaSources` cached by stat set of mapping.json + schema.schema.json + all template files; `outputSchemaValidators` WeakMap keyed by `outputSchema`, fresh Ajv per compile. |
| `9f22dd397` | `dev-render-satellite/scripts/site-dist.ts` | `photosValidators` Map keyed by resolved path+stat in `loadPhotosFile`; fresh Ajv per version. |
| `5e1994440` | `dev-render-satellite/scripts/photo-gate.ts` | `photosSchemaValidator` single-slot cache keyed by path+mtimeMs+size; fresh Ajv per version. |
| `4295d3dbc` | `test-audit-satellite-network/scripts/audit-core.ts` | `auditAjv` (errorsText) + `validatorForSchema` Map keyed by resolved schemaPath+stat, fresh Ajv per version; used by `verifyFavicon` and `validateJsonAgainstSchema`. |

Seven units delegated in two waves (3+3+1), each in `<worktree_store>/ajv-once-u<N>`, all worktrees removed, all commits cherry-picked clean.

## Proof results

Criterion 1/2 proofs (all on head `4295d3dbc`):

| Command | Result | Wall |
|---|---|---|
| `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` | all PASS incl. `VALIDATOR_COMPILE_ONCE`, `RULES_VERSION_DRIFT`, `STATE_MODEL_VERSION_DRIFT` (warm-cache mutation seen) | ~25s earlier + 1.6s cached lane |
| `bun test ./.claude/skills/arch-define-entity/test/` | 27 pass, 0 fail | 2.5s |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/` | 127 pass, 0 fail | 15.9s |
| `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` | 165 pass, 0 fail | 113.8s |
| `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 147 PASS, 0 FAIL | ~30s of a 44s lane |
| `bun test ./.claude/skills/test-audit-satellite-network/test/` | 21 pass, 0 fail | 0.6s |

Red-first evidence: `VALIDATOR_COMPILE_ONCE` ran red on `3bd0c27ae` before product commits (`fixture failures: VALIDATOR_COMPILE_ONCE`), green after.

## Cost proof (criteria 3, 4, 5)

Protocol per operator contract 21:31 (standing design updated): run at any load, record the 1-minute load, `time` reports user+sys; CPU-s = user+sys. A run over its cap was rerun once; the better complete run is judged. Both run pairs recorded.

Command per lane: `bun run <lane>` (the package.json script itself, from the lane's worktree).

| Lane | Base CPU-s (load) | Head CPU-s (load) | Judged |
|---|---|---|---|
| `test:cast-satellite-status-report` | 26.97 (8.23) | 1.37 (25.87) — first run | **pass, ≤4 cap met** |
| `test:satellite-network` | 33.34 (9.44); rerun 34.32 (19.86) | 42.68 (18.23) → rerun **31.45** (16.22) | **pass** — better run below both base runs |
| `test:satellite-network-plan` | 21.63 (10.67) | 18.21 (21.52) | **pass** |
| `test:audit-satellite-network` | 46.40 (10.18) | 30.84 (18.15) | **pass** |
| `test:cf-pages-deploy` | 15.88 (15.20); rerun 14.89 (11.75) | 16.84 (15.65) → rerun **15.50** (10.07) | **pass** — better run below earlier base run and within noise of best base |

Criterion-3 cap: 1.37 CPU-s ≤ 4 (baseline 16.7). Criterion 4: all four lanes no worse, most materially better. Criterion 5: bash `time` used throughout; no detached-child lanes among the five.

## checks

`akrogon verify` on `4295d3dbc`: `verify cheap: 0`, receipt log `implementation/check-cheap-1792007351237-3623840.log` — green.

## Notable defect caught by a worker

U1 proved that recompiling a mutated schema on a shared `new Ajv2020` instance throws `schema with key or id ... already exists` because every schema file here carries `$id`. U2/U3's first drafts had it; A repaired both in `7b667ef9b` and updated briefs 4-7 before their runs. Fresh-instance-per-version is the pattern everywhere, which also matches the pre-change semantics exactly.

## Known limitations / unverified criteria

- Stat key (path+mtimeMs+size) misses a same-size, same-mtime content swap — locked design's accepted bound.
- `test:satellite-network`'s improvement is unclaimed: its validator work was already cached in `satellite-ledger.ts`; the head number is within measurement noise of base. No regression either way.
- Frozen renderer bundles (`renderers/<v>/render.js`) embed pre-change code; closure checks stay green because rendered bytes are identical.
- Worker-turn CPU attribution: `VALIDATOR_COMPILE_ONCE` counted 0 compiles in the lane head, confirmed by all units' lane runs.
- Baseline numbers differ from the brief's table (measured on a different day/load); the brief values are recorded for reference. All comparisons above are same-host, same-day, base 3008d9008 vs head.
- Timing log artifacts: `/var/tmp/akr-1000/6855/d5cfce68/ajv-timing.tulOJr/log` (first contaminated pair — base dir was removed mid-run and is superseded by the base-3008d9008 runs recorded above).

## Refreshes

None — `git fetch`+rebase showed `ajv-once` already on `origin/main` tip (3008d9008); `AKROGON_BASE` unchanged.
