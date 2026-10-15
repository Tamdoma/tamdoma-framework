# Plan: ajv-once

Debate off (`debate: no`); synthesized directly from brief.md and design.md against the live tree.

## Decisions

- **D1 — Static schema objects compile once at module scope.** Applies to `gather-network-state.ts`'s four module literals (`personaSchema`, `deploySchema`, `auditSchema`, `dripSchema`) feeding `validateArtifact`. One module-scope `Ajv2020` and four module-scope compiled validators replace the per-call `new Ajv2020(...).compile(...)`; `ajv.errorsText(validate.errors)` keeps the exact error text.
- **D2 — File-backed schemas get a per-call-site cache keyed by resolved path plus `statSync` mtimeMs and size; a mutated or replaced file recompiles.** Applies to `validateState` (`network-state.schema.json` via `skillDataPath`), `preflight.ts` `validateJson` (`foundationSchemaPaths().networkConfig` / `.ledger`), `generate-persona.ts` `validatePersona` (`data/persona.schema.json`), `site-dist.ts` `loadPhotosFile` (cwd-relative `photos.schema.json`), `photo-gate.ts` `photosSchemaValidator` (`SKILL_DIR/schemas/photos.schema.json`), `audit-core.ts` `verifyFavicon` (`FAVICON_ASSIGNMENT_SCHEMA`) and `validateJsonAgainstSchema` (runtime `schemaPath`). Each site keeps its existing reads/halt calls so missing-file errors stay identical; `statSync` runs only on the key path (which already throws the site's missing-schema error first, or throws ENOENT identically to `readFileSync`). One `Map<string, {mtimeMs, size, validate}>` per file; `schema-mapper.ts` is the exception (D3). If `statSync` fails after the halt guards passed, the error propagates — same class as the existing `readFileSync` failure.
- **D3 — `schema-mapper.ts`: parsed sources are cached by file stats, the compiled validator by the `outputSchema` object.** `renderSiteSchema` calls `loadSchemaSources()` per render, so a path-keyed validator would never hit. `loadSchemaSources` caches parsed `mapping`, `schema.schema.json`, and each `templates/<id>.json` under a shared stat key (`mtimeMs+size` of every file it reads); on stat change it re-reads all. `renderSiteSchemaFromSources` compiles per distinct `sources.outputSchema` object via a module-scope `WeakMap` — injected test sources still work, a re-read schema recompiles, and `renderSiteSchema` hits the same validator because the sources object is stable.
- **D4 — One Ajv instance per site, option set preserved exactly.** `preflight` keeps `addFormats(ajv)`; `validateJsonAgainstSchema` compiles per schema path into the same cached instance. No new helpers: `.claude/skills/_shared/` has no compiled-validator cache (atomic-write compiles `ajv.validate(schema, …)` per write); `satellite-ledger.ts:182-195,246-260` already uses module-scope caching and is untouched. Adding a `_shared` helper would break the copied-skill drift harness (`run-fixtures.ts` symlinks `_shared/libraries` but copies the skill dir — a `_shared` cache would need its own symlinks; local maps avoid that).
- **D5 — No product change to lane set or test semantics.** No `merge_checks` added; the leaf proves criteria with `cheap` plus the named lanes' own commands. Frozen renderer bundles (`renderers/<v>/render.js`) embed the pre-change code; `closure.json`/`runtimes.json` unchanged because we ship no new bundle version — `test:renderer-expectations` still reproduces dist bytes because validation behavior is identical.
- **D6 — Timing proof is bash `time` on the sequential lane command, CPU = user+sys,.** Baselines come from the brief (recorded on 65c6a36e0); "before" for the worktree is the current dirty-tree timing taken once before edits land, recorded in the implementation report. Lanes with detached children are judged by wall time per the standing design; the five named lanes are all `bun`/`bun test` lanes with no detached children, so CPU user+sys is the honest measure.
- **D7 — Test coverage is the fixture runner plus one assertion.** `VALIDATOR_COMPILE_ONCE` (spyOn `Ajv2020.prototype.compile`, second `runDryRun` must compile 0 times) proves the reuse. The drift block gains a warm `copyRunDryRun` call before the `withTemporaryText` mutations so `STATE_MODEL_VERSION_DRIFT` proves criterion 2 on a warm cache. Invalid-input equivalence stays proven by the existing red cases (`ARTIFACT_VALIDATION_FAILED`, `INVALID_NETWORK_CONFIG`, `INVALID_LEDGER`, `PHOTOS_SCHEMA_DRIFT`-adjacent paths, `FAVICON_RECORD_MISMATCH`, `POST_AUDIT_VALIDATION_FAILED`, `SCHEMA_INVALID`).

## Read-first

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — module literals :53-112, `validateArtifact` :282-286, `validateState` :311-316
- `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` — `validateJson` :29-43, `foundationSchemaPaths` use
- `.claude/skills/cast-satellite-status-report/scripts/lib/paths.ts` — `skillDataPath`, `foundationSchemaPaths` (halt on missing)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `validatePersona` :622-630, `readJson` helper, `skillDir` :184
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` — `loadSchemaSources` :149-162, `renderSiteSchemaFromSources` :371-416
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadPhotosFile` :517-551
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `photosSchemaValidator` :180-184, caller :434
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `verifyFavicon` :617-660 (`FAVICON_ASSIGNMENT_SCHEMA` :605), `validateJsonAgainstSchema` :1395-1402, `readJson` via `./audit-io`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — existing module-scope validator cache (:183-195, :247-260), the pattern to mirror
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — `VALIDATOR_COMPILE_ONCE` :588-592, warm-cache call inside the drift block :611-613
- `package.json` — lane commands `test:cast-satellite-status-report`, `test:entity-identity`, `test:satellite-network-plan`, `test:render-satellite`, `test:audit-satellite-network`, `test:cf-pages-deploy`, `framework:verify:cheap`

## Interfaces

- `ValidateFunction` from `ajv/dist/2020` (compile result of `new Ajv2020({strict:false, allErrors:true}).compile(schema)`); `addFormats` applied once where the site already applies it.
- Cache key: resolved schema path; staleness: `statSync(path).mtimeMs !== entry.mtimeMs || statSync(path).size !== entry.size`. Stat is taken before the read so a file swapped mid-read compiles the bytes actually read (post-read stat check is not needed: a change between read and stat yields a stale-keyed validator for content matching the stored stat — impossible by construction).
- `schema-mapper`: `WeakMap<object, ValidateFunction>` keyed by `sources.outputSchema`; `loadSchemaSources` holds one cached `SchemaMapperSources` plus the stat tuple it was built under.

## Checklist (waves)

### Wave 1 — call-site caches (7 units, disjoint paths)

- **U1** `gather-network-state.ts`: module `const statusAjv = new Ajv2020({strict:false, allErrors:true})`; compile `personaSchema/deploySchema/auditSchema/dripSchema` once into `ValidateFunction`s; `validateArtifact` uses the matching cached validator (pick via the schema argument identity — the four literals are the only callers); `validateState` caches by `skillDataPath('network-state.schema.json')` path+stat. Criterion: `VALIDATOR_COMPILE_ONCE` and the drift cases pass; `ARTIFACT_VALIDATION_FAILED`/`INVALID_*` messages unchanged.
- **U2** `preflight.ts`: one module `ajv` with `addFormats`; `validateJson` caches per `schemaPath` by path+stat. Criterion: `INVALID_NETWORK_CONFIG`, `INVALID_LEDGER`, `MISSING_INPUT` semantics unchanged.
- **U3** `generate-persona.ts`: `validatePersona` caches by resolved `data/persona.schema.json` path+stat, compiled on the module `ajv`. Criterion: `persona_schema_invalid` halt text unchanged; `generate-persona.test.ts` green.
- **U4** `schema-mapper.ts`: stat-keyed `loadSchemaSources` cache (mapping + schema.schema.json + each referenced template file in the key) plus `WeakMap` validator keyed by `outputSchema`. Criterion: `SCHEMA_INVALID`, `TYPE_PURITY_*`, injected-sources tests green; `renderSiteSchema` reuses the compiled validator across calls.
- **U5** `site-dist.ts`: `loadPhotosFile` caches the compiled photos validator by resolved `photos.schema.json` path+stat. Criterion: `PHOTOS_SCHEMA_DRIFT` findings text unchanged; `site-dist-photos` and `photo-emission` lanes green.
- **U6** `photo-gate.ts`: `photosSchemaValidator` memoizes one validator per resolved `SKILL_DIR/schemas/photos.schema.json` path+stat (single-entry cache). Criterion: photo-gate halt paths unchanged; `photo-gate.test.ts` green.
- **U7** `audit-core.ts`: `verifyFavicon` caches `FAVICON_ASSIGNMENT_SCHEMA` validator by path+stat; `validateJsonAgainstSchema` keeps a `Map` keyed by resolved `schemaPath`+stat. Criterion: `FAVICON_RECORD_MISMATCH` and `POST_AUDIT_VALIDATION_FAILED` messages unchanged; `test:audit-satellite-network` fixtures green.

Shared test resource: none beyond the common fixture network each lane already builds in `tmpdir()`; units are disjoint files, so all 7 can run in one wave (cap 3 in flight per implement-issue; the rest queue).

### Wave 2 — proof measurements (1 unit, needs all of Wave 1 landed)

- **U8** `implementation` seat measures the five named lanes with bash `time` (user+sys) before/after: `test:cast-satellite-status-report` (≤4 CPU-s), `test:satellite-network`, `test:satellite-network-plan`, `test:audit-satellite-network`, `test:cf-pages-deploy` (each ≤ its brief baseline). Numbers recorded in the implementation report with the exact commands. Criterion: criterion 3's budget met; criterion 4's no-regression table filled.

## Doc impact

- `.claude/skills/arch-define-entity/kit/quickref.md` — no change; `persona_schema_invalid` is unchanged behavior.
- `.claude/skills/dev-render-satellite/SKILL.md`, `test-audit-satellite-network/SKILL.md`, `cast-satellite-status-report/SKILL.md`, `arch-plan-satellite-network/SKILL.md` — no change; validation semantics unchanged.
- No agent docs, no `_shared` docs, no orchestrator docs affected.

## Verification

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Same result for valid and invalid inputs incl. error messages | `bun run test:cast-satellite-status-report` + `bun run test:entity-identity` + `bun run test:satellite-network-plan` + `bun run test:render-satellite` + `bun run test:audit-satellite-network` | changed verdict, changed halt text, broken injected-sources path | minutes | any touched file |
| 2. Schema file edit still seen (state-model drift turns red) | `bun run test:cast-satellite-status-report` — `STATE_MODEL_VERSION_DRIFT` after the warm-cache call | path-keyed cache that ignores content, stale validator | seconds | `gather-network-state.ts`, `run-fixtures.ts` |
| 3. `test:cast-satellite-status-report` ≤ 4 CPU-s | `time bun run test:cast-satellite-status-report` (user+sys) | incomplete caching, per-site recompile | minutes | `gather-network-state.ts`, `preflight.ts` |
| 4. Four named lanes report before/after CPU-s, none worse | `time` on each of `test:satellite-network`, `test:satellite-network-plan`, `test:audit-satellite-network`, `test:cf-pages-deploy` | regression vs brief baselines | minutes each | any touched file |
| 5. CPU measured with bash `time` | all commands above recorded verbatim in the implementation report | unverifiable CPU claim | — | — |

Restart boundaries: each `bun run test:*` lane is one isolated command; a red lane reruns alone. No detached-child lanes among the five, so shell `time` is sufficient per the standing design.

## Notes

- No credentials required; `akrogon status ajv-once` shows no `Missing:` env lines.
- `VALIDATOR_COMPILE_ONCE` is the only new assertion; it ran red on the current tree (`fixture failures: VALIDATOR_COMPILE_ONCE`) and was committed on the leaf branch with the `Test-Change` trailer before any product code.
- Frozen renderer bundles do not pick up the `site-dist.ts`/`photo-gate.ts` edits (frozen `render.js` embeds its own copy); `test:renderer-expectations` stays green because rendered bytes are unchanged. A future renderer freeze inherits the cache automatically.
- `atomic-write`'s `ajv.validate(schema, value)` per-write revalidation is out of scope: it validates a data write, not a compile, and is not in the brief's site list.
- `test:satellite-network`'s ledger/config validators are already cached in `satellite-ledger.ts`; that lane's cost is elsewhere, so the criterion-4 "no worse" bar is the real check, not a target.
- Conflict check: none between brief and locked design. The brief's "same result including error messages" and the design's "plain module-level reuse" agree with per-call-site caches over a new `_shared` helper.
