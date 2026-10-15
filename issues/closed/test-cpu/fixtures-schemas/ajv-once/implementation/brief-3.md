# Unit 3 — generate-persona.ts validator caching

## 1. Goal

Compile `data/persona.schema.json`'s validator once per module lifetime in `.claude/skills/arch-define-entity/scripts/generate-persona.ts`. Plan decision D2.

## 2. Acceptance criteria

1. `validatePersona` (lines ~622-630) no longer constructs `new Ajv2020` or compiles per call. A module-scope cache keyed by the resolved schema path stores `{ mtimeMs, size, validate }`; `statSync` mismatch recompiles.
2. Behavior identical: `halt('persona_schema_invalid', ajv.errorsText(validate.errors), { persona_id: personaId })` unchanged; the schema is still read via `readJson<object>(join(skillDir, 'data', 'persona.schema.json'))` semantics — a missing file keeps today's error path.
3. `generate-persona.test.ts` and `select-identity.test.ts` stay green.

## 3. Read-first

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — imports :1-12, `skillDir` at :183-184, `readJson` helper, `validatePersona` :622-630.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — existing module-scope cache pattern.
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` :187-195 — shows how the same schema is compiled in tests (do not copy this; the script change only).

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/arch-define-entity/scripts/generate-persona.ts` only.
Must land first: nothing. Shared test resource: none.
Changes:
- Module scope: `const personaAjv = new Ajv2020({ allErrors: true, strict: false });` and one `Map` or single-slot `{ path, mtimeMs, size, validate }` cache (single slot is fine — only one schema file is validated here; pick the smaller diff).
- In `validatePersona`: resolve the path as today, `statSync` it, return cached or compile+store. Add `statSync` to the `node:fs` import (line 4). Import type `ValidateFunction` from `ajv/dist/2020` if you annotate.

## 5. Do-not, reasons and exceptions

- Do not touch other files or tests.
- Do not create a shared helper — per-call-site caching is the locked design.
- Do not change `halt` codes or message construction.
- Wider scope need → return a mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.
1. Read the file sections.
2. Apply the edits.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run the targeted command.
5. Commit only this file's diff.

## 7. Commands

- `bun test ./.claude/skills/arch-define-entity/test/` — all green; paste the summary.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
