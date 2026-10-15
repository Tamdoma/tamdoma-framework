# Unit 4 — schema-mapper.ts source and validator caching

## 1. Goal

Stop re-reading schema source files and recompiling `schema.schema.json` on every render in `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`. Plan decision D3.

## 2. Acceptance criteria

1. `loadSchemaSources()` (lines ~149-162) returns a cached `SchemaMapperSources` while none of its input files changed: `mapping.json`, `schema.schema.json`, and every `templates/<id>.json` it loads. Staleness key: `statSync` mtimeMs+size of every file in the set. Any file mutation → full re-read.
2. `renderSiteSchemaFromSources` compiles the output validator at most once per distinct `sources.outputSchema` object: a module-scope `WeakMap<object, ValidateFunction>` keyed by `args.sources.outputSchema` (or by `args.sources`; outputSchema is fine and minimal). New injected sources object → recompiles; same object → reuses.
3. Behavior identical: `SCHEMA_INVALID` refusal at :413 carries `errors: JSON.stringify(validate.errors ?? [])` as today; every injected-sources test keeps working.
4. `schema-mapper.test.ts` green (it calls `renderInjected` repeatedly with fresh sources objects and `renderSiteSchema` repeatedly).

## 3. Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` — imports :1-15, `SchemaMapperSources` :120-124, `readJson` :144-147, `loadSchemaSources` :149-162, `renderSiteSchema`/`renderSiteSchemaFromSources` :369-416.
- `.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts` :418-432 — `renderInjected` builds a fresh `sources` per call.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — module-scope caching precedent.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` only.
Must land first: nothing. Shared test resource: none.
Changes (smallest diff that satisfies the criteria):
- `loadSchemaSources`: keep signature; add module-scope `let sourcesCache: { stats: Map<string, {mtimeMs,size}>, sources: SchemaMapperSources } | null`. On entry, resolve the template list from a cached mapping if present, stat every file (`mapping.json`, `schema.schema.json`, each `templates/<cell.template_id>.json`); if all stats match the recorded set return the cached sources, else re-read all and store. Read mapping first to learn the template set (a changed template set is itself a mapping mutation, caught by mapping.json's stat).
- `renderSiteSchemaFromSources`: `const validate = outputSchemaValidators.get(outputSchema) ?? compile-store` via `new WeakMap<object, ValidateFunction>`; each compile uses a fresh `new Ajv2020({ allErrors: true, strict: false })`, never a shared instance — `schema.schema.json` carries `$id`, and recompiling a same-`$id` schema on one instance throws "schema id already exists" (observed in sibling unit U1).
- `fs` is imported as `* as fs` — use `fs.statSync`.

## 5. Do-not, reasons and exceptions

- Do not change `renderSiteSchemaFromSources`'s signature or `SchemaMapperSources` shape — `network-plan.ts:1072` and tests consume them.
- Do not cache beyond stat keys: a file mutated back to same size with same mtimeMs is the accepted design key (locked design); do not hash content.
- Do not share one Ajv instance across compiles: every schema file here carries `$id` and same-instance recompile throws; each compile gets its own `new Ajv2020`.
- Do not touch tests or other files; no shared helper.
- Wider scope need → return a mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.
1. Read the file sections.
2. Apply the edits.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run the targeted command.
5. Commit only this file's diff.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts` — green; paste the summary.
- Optional sanity: `bun test ./.claude/skills/arch-plan-satellite-network/test/` — green or report unrelated reds verbatim.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
