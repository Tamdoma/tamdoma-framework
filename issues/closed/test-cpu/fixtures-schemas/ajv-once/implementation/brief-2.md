# Unit 2 — preflight.ts validator caching

## 1. Goal

Compile each file-backed schema validator once per module lifetime in `.claude/skills/cast-satellite-status-report/scripts/preflight.ts`. Plan decision D2.

## 2. Acceptance criteria

1. `validateJson(documentPath, schemaPath, haltCode)` no longer constructs `new Ajv2020` or compiles per call; a module-scope `Map` keyed by resolved `schemaPath` stores `{ mtimeMs, size, validate }`, recompiling when `statSync(schemaPath)` differs.
2. `addFormats` is applied once to the module Ajv instance (today it is applied per call inside `validateJson`).
3. Behavior identical: `MISSING_INPUT` when `documentPath` is absent, `StatusHalt(haltCode, ...)` with `${documentPath}:${ajv.errorsText(validate.errors)}` on invalid documents, `StatusHalt(haltCode, "${documentPath}:${error.message}")` on JSON parse failure. Missing schema file keeps the same error behavior it has today: `foundationSchemaPaths()` throws `StatusHalt(foundationSchemaNotFound)` before `validateJson` runs, so keep that call order — do not pre-check the schema path differently.
4. Planned test `VALIDATOR_COMPILE_ONCE` needs zero compiles across `runDryRun`; sibling file `gather-network-state.ts` is unit 1 (separate worker). In your isolated worktree that case may stay red because gather-network-state still recompiles — expected, record it.

## 3. Read-first

- `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` — whole file (52 lines).
- `.claude/skills/cast-satellite-status-report/scripts/lib/paths.ts` — `foundationSchemaPaths()` throws before `validateJson` sees a path.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — existing module-scope cache pattern.
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` :585-592 (`VALIDATOR_COMPILE_ONCE`).

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` only.
Must land first: nothing. Shared test resource: none.
Changes:
- Module scope: `const ajv = new Ajv2020({ strict: false, allErrors: true }); addFormats(ajv);` plus `const schemaValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>()`.
- In `validateJson`: `const schemaStat = statSync(schemaPath)` — but keep the current missing-schema behavior: today `JSON.parse(readFileSync(schemaPath))` throws ENOENT uncaught; statSync throws ENOENT equally, acceptable either way, pick one ordering and note it. Read+parse only on cache miss. `readFileSync`/`existsSync` already imported; add `statSync` to the `node:fs` import.

## 5. Do-not, reasons and exceptions

- Do not touch `gather-network-state.ts` or any other file — unit 1 owns it.
- Do not create a shared helper — locked design requires per-call-site caching.
- Do not write or edit tests. `VALIDATOR_COMPILE_ONCE` red in your worktree from the sibling file is expected; record compile counts.
- Do not reorder the `existsSync(documentPath)` MISSING_INPUT check.
- Wider scope need → return a mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.
1. Read the file.
2. Apply the edits.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run the targeted command.
5. Commit only this file's diff.

## 7. Commands

- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — green except possibly `VALIDATOR_COMPILE_ONCE`; paste result lines.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
