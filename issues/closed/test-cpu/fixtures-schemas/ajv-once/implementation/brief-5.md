# Unit 5 — site-dist.ts photos validator caching

## 1. Goal

Compile `photos.schema.json`'s validator once per module lifetime in `.claude/skills/dev-render-satellite/scripts/site-dist.ts`. Plan decision D2.

## 2. Acceptance criteria

1. `loadPhotosFile` (lines ~517-551) no longer constructs `new Ajv2020` or compiles per call. Module-scope cache keyed by the resolved schema path (`.claude/skills/dev-render-satellite/schemas/photos.schema.json`, cwd-relative as today) storing `{ mtimeMs, size, validate }`; stat mismatch recompiles.
2. Behavior identical: `PHOTOS_SCHEMA_DRIFT` halt on unparseable JSON and on schema failure keeps its exact message assembly (`site ${siteId} photos.json: ${findings}` built from `validate.errors`). The comment at :533-534 explaining the cwd-relative schema path must remain accurate.
3. `site-dist-photos.test.ts` and `photo-emission.test.ts` green.

## 3. Read-first

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — imports :1-40, `loadPhotosFile` :517-551.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — caching precedent.
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — the lane that proves behavior.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-render-satellite/scripts/site-dist.ts` only.
Must land first: nothing. Shared test resource: none.
Changes:
- Module scope: a single-slot or `Map` cache keyed by `resolve(schemaPath)` storing `{ mtimeMs, size, validate }`; `statSync` via `node:fs` (check what the file already imports — `readFileSync`, `existsSync` are present around :8-15).
- In `loadPhotosFile`: keep the schema path string and `readFileSync` on cache miss only; keep parse errors propagating as today (unparseable schema JSON would throw — same as today).
- Compile on a fresh `new Ajv2020({ allErrors: true, strict: false })` per schema version — `photos.schema.json` carries `$id`; recompiling a mutated file on a shared instance throws "schema id already exists" (observed in sibling unit U1).

## 5. Do-not, reasons and exceptions

- Do not change the `photosPath` handling, the `halt` calls, or `PhotosDoc` typing.
- Do not touch `photo-gate.ts` (unit 6 owns it) or tests.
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

- `bun test ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — green; paste the summary.
- `bun test ./.claude/skills/dev-render-satellite/test/photo-emission.test.ts` — green; paste the summary.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
