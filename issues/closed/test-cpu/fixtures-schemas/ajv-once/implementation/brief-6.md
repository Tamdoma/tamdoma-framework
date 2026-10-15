# Unit 6 — photo-gate.ts photos validator caching

## 1. Goal

Compile `photos.schema.json`'s validator once per module lifetime in `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`. Plan decision D2.

## 2. Acceptance criteria

1. `photosSchemaValidator()` (lines ~180-184) returns a cached compiled validator: keyed by resolved `SKILL_DIR/schemas/photos.schema.json` path plus `statSync` mtimeMs+size; stat mismatch recompiles.
2. Behavior identical: callers receive the same `ValidateFunction`; the caller at :434 (`const validate = photosSchemaValidator()`) and signature `ReturnType<typeof photosSchemaValidator>` at :279 unchanged.
3. `photo-gate.test.ts` and `site-dist-photos.test.ts` green.

## 3. Read-first

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `SKILL_DIR` at :64, imports ~:29-60, `photosSchemaValidator` :180-184, usage :279 and :434.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — caching precedent (module-level `let` + lazy compile).

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` only.
Must land first: nothing. Shared test resource: none.
Changes:
- Module scope: one `let` slot `{ mtimeMs, size, validate }` or `Map` keyed by resolved path — smallest diff.
- Inside `photosSchemaValidator`: resolve `path.join(SKILL_DIR, "schemas", "photos.schema.json")`, `statSync` it, return cached or `new Ajv2020({ allErrors: true, strict: false }).compile(JSON.parse(readFileSync(schemaPath, "utf8")))` + store. Fresh Ajv per compile is required — `photos.schema.json` carries `$id`; same-instance recompile of a mutated file throws. File uses tabs — match existing indentation.

## 5. Do-not, reasons and exceptions

- Do not touch `site-dist.ts` (unit 5 owns it) or tests.
- No shared helper — per-call-site caching is locked.
- Wider scope need → return a mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.
1. Read the file sections.
2. Apply the edits.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run the targeted commands.
5. Commit only this file's diff.

## 7. Commands

- `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — green; paste the summary.
- `bun test ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — green; paste the summary.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
