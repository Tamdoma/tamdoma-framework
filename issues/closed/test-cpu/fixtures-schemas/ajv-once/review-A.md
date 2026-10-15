# Review A: ajv-once

Base: `3008d9008` · Reviewed head: `4295d3dbc` · Debate off (`debate: no`), so A judges directly against brief/design/plan.

## Diff reviewed

`git diff 3008d9008..4295d3dbc` — 8 files, +195/-41:

- `cast-satellite-status-report/test/run-fixtures.ts` (+11): planned `VALIDATOR_COMPILE_ONCE` case and warm-cache `copyRunDryRun` before the drift mutations; `Test-Change:` trailer on `3bd0c27ae`.
- `gather-network-state.ts` (+23/-9): module `ajv` for `errorsText`; four literal-schema validators compiled once into `artifactValidators` keyed by schema object; `validateState` caches by path+mtimeMs+size with a fresh `Ajv2020` per version.
- `preflight.ts` (+21/-7): module `ajv`+`addFormats` (errorsText), `schemaValidators` Map keyed by `schemaPath`+stat, fresh `Ajv2020`+`addFormats` per version.
- `generate-persona.ts` (+15/-6): single-slot persona validator cache keyed by path+mtimeMs+size, fresh instance per version.
- `schema-mapper.ts` (+45/-2): `sourcesCache` keyed by the stat set of mapping.json + schema.schema.json + every mapped template file; `outputSchemaValidators` WeakMap keyed by `outputSchema`, fresh `Ajv2020` per compile.
- `site-dist.ts` (+32/-4): `photosValidators` Map keyed by `resolve(schemaPath)`+stat, fresh instance per version.
- `photo-gate.ts` (+24/-5): single-slot photos validator cache keyed by path+mtimeMs+size, fresh instance per version.
- `audit-core.ts` (+24/-8): `auditAjv` (errorsText) + `validatorForSchema` Map keyed by resolved schemaPath+stat, fresh instance per version; `existsSync(documentPath)` check order preserved.

## Findings

### Fixes

None.

### Nits

1. **`validateArtifact` dead fallback for unknown schema objects** — `gather-network-state.ts:294`: `artifactValidators.get(schema)` misses → throws `ARTIFACT_VALIDATION_FAILED` with `errorsText(null)` ("No errors"). Today only the four module literals reach it (`readArtifact`/`readOptionalArtifact` pass only them), so no realistic source hits this path. Deferred: a future caller passing a fresh schema object gets a validation failure with a useless message instead of a compile. Promotion evidence: a caller added that passes a non-literal schema.
2. **`preflight.validateJson` error-ordering change for missing schema + malformed document** — `preflight.ts:36-55`: old code read the schema before `existsSync(documentPath)`, so a missing schema + missing doc surfaced a schema ENOENT; new code surfaces `MISSING_INPUT` first. Unreachable today: `foundationSchemaPaths()` halts `foundationSchemaNotFound` before either `validateJson` call, and the map only sees existing paths. Promotion evidence: a caller passing a schema path not gated by `foundationSchemaPaths`.
3. **Stat-key invisibility under same mtimeMs+size mutation** — all file-backed caches (locked design's accepted key): `withTemporaryText` writes differing-size content, but a same-size mutation inside one mtime tick would be served stale. Filesystem mtime resolution makes this rare; design explicitly chose this key. Promotion evidence: an observed drift test flake traced to a same-stat mutation.
4. **`outputSchemaValidators` WeakMap and in-place mutation** — `schema-mapper.ts`: a caller mutating a held `sources.outputSchema` object and re-calling `renderSiteSchemaFromSources` gets the stale validator. All live callers (`renderSiteSchema`, test `renderInjected`) pass freshly parsed objects. Promotion evidence: a caller that mutates a sources object between calls.

### Mechanism note (recorded as lesson)

U1 caught that every schema file carries `$id`, so recompiling a mutated schema on a shared `Ajv2020` instance throws "schema id already exists". A repaired U2/U3 in `7b667ef9b` and briefs were amended before U4-U7. Lesson written to `learnings/history/2026-10-14-ajv-shared-instance-id-recopy.md` with one `LESSONS.md` line, left for operator commit.

## Evidence

- Planned test ran red before product code: `3bd0c27ae` run reported `FAIL VALIDATOR_COMPILE_ONCE`; green at head (`PASS VALIDATOR_COMPILE_ONCE`), plus `RULES_VERSION_DRIFT`/`STATE_MODEL_VERSION_DRIFT` pass over the warm cache (criterion 2 proven on a same-path mutation after caching).
- Lanes green at head: `run-fixtures.ts` (cast), `bun test ./.claude/skills/arch-define-entity/test/` (27), `./.claude/skills/arch-plan-satellite-network/test/` (127), `dev-render-satellite/test/` (165), `test-audit-satellite-network` run-fixtures (147 PASS) + `bun test` dir (21).
- `akrogon verify` on `4295d3dbc`: `verify cheap: 0`, receipt `implementation/check-cheap-1792007351237-3623840.log`.
- Cost table (bash `time`, user+sys, loads recorded, rerun rule applied per operator contract 21:31 — see `implementation/report.md`):
  - cast-satellite-status-report: 26.97 → 1.37 CPU-s (cap 4) ✓
  - satellite-network: 33.34/34.32 → 42.68/31.45 → judged better-run 31.45 ✓
  - satellite-network-plan: 21.63 → 18.21 ✓
  - audit-satellite-network: 46.40 → 30.84 ✓
  - cf-pages-deploy: 15.88/14.89 → 16.84/15.50 → judged 15.50 ✓
- Docs: no SKILL.md/AREA.md contracts describe validator construction; nothing documented changed — one line, per the rule.
- Frozen `renderers/<v>/` bundles unchanged and unaffected (dist bytes identical; closure checks green in lane runs).

## Verdict

**nits** — no Fix; four Nits recorded above; one lesson recorded for operator commit.
