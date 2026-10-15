# Unit 7 — audit-core.ts validator caching

## 1. Goal

Compile file-backed schema validators once per module lifetime in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`. Plan decision D2.

## 2. Acceptance criteria

1. `verifyFavicon` (lines ~628-630): the validator for `FAVICON_ASSIGNMENT_SCHEMA` (`.claude/shared/favicon-marks/favicon-assignment.schema.json`, repo-relative as today) is cached by resolved path + `statSync` mtimeMs+size. `FAVICON_RECORD_MISMATCH` message `${siteId}: favicon-assignment.json: ${ajv.errorsText(validate.errors)}` unchanged.
2. `validateJsonAgainstSchema(documentPath, schemaPath)` (lines ~1395-1402): a module-scope `Map` keyed by resolved `schemaPath` stores `{ mtimeMs, size, validate }`; stat mismatch recompiles. `POST_AUDIT_VALIDATION_FAILED` messages unchanged, including the missing-document check `existsSync(documentPath)` staying first.
3. Schema reads keep using the file's `readJson` helper (from `./audit-io`) on cache miss — same error behavior.
4. `bun test ./.claude/skills/test-audit-satellite-network/test/` green (the `run-fixtures.ts` part of the lane is A's concern; if feasible run it too and paste the tail — it is heavy, ~minutes).

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — imports :1-40, `FAVICON_ASSIGNMENT_SCHEMA` :604-606, `verifyFavicon` :617-660, `validateJsonAgainstSchema` :1395-1402.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — caching precedent.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` only.
Must land first: nothing. Shared test resource: none.
Changes:
- Module scope: `const auditAjv = new Ajv2020({ strict: false, allErrors: true })` (serves `errorsText` only) and `const schemaValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>()`; a small local function `validatorForSchema(schemaPath: string): ValidateFunction` doing stat→hit/miss→readJson+compile+store. Each compile runs on a fresh `new Ajv2020({ strict: false, allErrors: true })`, never the shared instance: every schema file in play carries `$id` and recompiling a mutated version on one instance throws "schema id already exists" (observed in sibling unit U1); two of this file's schemas also need distinct ids if shared. `statSync` is already imported (:7). Import `ValidateFunction` type if annotated.
- `verifyFavicon`: replace lines 628-630 with `const validate = validatorForSchema(FAVICON_ASSIGNMENT_SCHEMA);` keeping the errorsText call on `auditAjv`.
- `validateJsonAgainstSchema`: replace the `new Ajv2020`+compile with `validatorForSchema(schemaPath)`; keep `readJson<object>(documentPath)` per call (documents change every call; only schemas are cached).

## 5. Do-not, reasons and exceptions

- Do not cache document reads — only schema validators.
- Do not touch tests or other files; no shared helper (locked design).
- Do not reorder the `existsSync(documentPath)` check ahead of schema stat; it must stay first.
- Wider scope need → return a mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.
1. Read the file sections.
2. Apply the edits.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run the targeted command(s).
5. Commit only this file's diff.

## 7. Commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/` — green; paste the summary.
- If affordable: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — paste tail; a red unrelated to your diff is recorded verbatim, not repaired.

## 8. Done-when, evidence and report

Changed files and reasons: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — added module-scope `auditAjv` (errorsText only), `schemaValidators` Map keyed by resolved path with `{ mtimeMs, size, validate }`, and `validatorForSchema(schemaPath)` doing stat->hit/miss->readJson+compile on a fresh Ajv2020 per version. `verifyFavicon` and `validateJsonAgainstSchema` now use it; document reads, halt messages, and the `existsSync(documentPath)` first check unchanged.
Tests run: `bun run hooks:typecheck` clean; `bun test ./.claude/skills/test-audit-satellite-network/test/` 21 pass 0 fail (4 files, 1.69s); `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` 147 PASS, 0 FAIL.
Known limitations: none known.
Unverified criteria: none.
