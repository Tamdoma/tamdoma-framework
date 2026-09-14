# Plan: checksum-registry-io

## Decisions

- D1: `verifyAll` loads the registry once via `loadRegistry()`, iterates `Object.keys(registry.files)` in insertion order, looks each entry up with the key normalized (`key.replace(/\\/g, '/')`), and calls a new private `verifyAgainstEntry(filePath, stored)` for the read/hash/compare. Normalizing the lookup key preserves the current edge behavior where a stored key containing a backslash resolves to a different or absent entry and classifies `MISSING/ERROR`; the raw key is still what gets read from disk and recorded in `details[].path`. Counters and statuses are unchanged: `verified` → `matched`/`MATCH`, `reason === 'modified'` → `modified`/`MODIFIED`, everything else (`read_error`, `not_tracked`) → `missing`/`MISSING/ERROR`.
- D2: New private `verifyAgainstEntry(filePath: string, stored: ChecksumEntry): VerifyResult` holds the try/catch body moved verbatim from `verifyChecksum`: read file utf8, hash, `{ verified: true }` on match, else `{ verified: false, reason: 'modified', expected: stored.hash.substring(0,16)+'...', actual: currentHash.substring(0,16)+'...' }`, and `{ verified: false, reason: 'read_error', error: (e as Error).message }` on throw. `verifyChecksum` keeps its signature and becomes: load registry, normalize path, `not_tracked` early return, delegate to `verifyAgainstEntry`.
- D3: New private `storeEntry(filePath: string, content: string, extra?: Partial<ChecksumEntry>): ChecksumEntry` holds the shared writer steps: `loadRegistry()`, `relativePath = filePath.replace(/\\/g, '/')`, assign a fresh literal `{ hash: hash(content), updated: new Date().toISOString(), size: content.length, ...extra }` to `registry.files[relativePath]`, `saveRegistry(registry)`, return the stored entry. A fresh literal (not a merge) is what makes `updateChecksum` drop a prior entry's `type`/`sections`. `size` stays `content.length` (string length, not byte length). `entry.updated` is stamped before `saveRegistry` stamps `registry.updated`, preserving timestamp sequencing.
- D4: `updateChecksum` becomes `return storeEntry(filePath, content).hash`; `updateContentChecksum` becomes `const entry = storeEntry(filePath, content, { type: 'content', sections: extractSectionMetadata(content) }); return { hash: entry.hash, sections: entry.sections! }` (sections read back from the stored entry, same object it computed). Exported signatures, return shapes and the `require.main` CLI block are untouched.
- D5: `verifyContentChecksum` is not refactored: its `VerifyResult` carries `hash_match`/`sections_match`/`section_diff` fields that do not fit `verifyAgainstEntry`'s shape, and the brief scopes the shared helper to `verifyAll`/`verifyChecksum`. `loadRegistry`, `saveRegistry`, `extractSectionMetadata`, `hash`, `registryPath` and all interfaces stay as-is.
- D6: New owner test `.claude/hooks/tests/checksum-utils.test.ts` follows the `ensure-spec-exists.test.ts` pattern: `createTempProjectRoot` in `beforeAll` (sets `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` to `<root>/.spec`), `require` the module after env is set, `resetWorkspaceCache()` from `infrastructure/paths` in `beforeEach`, `project.cleanup()` in `afterAll`. The registry is written as real JSON to `<root>/.spec/checksums.json`; tracked files are real files under the temp root.
- D7: The one-read assertion uses `spyOn(fs, 'readFileSync')` from `bun:test`, counting calls whose first argument ends with `checksums.json` across a `verifyAll` over three registered files (one matching, one modified, one deleted) — expected exactly 1 — then `mockRestore()`. If `spyOn` cannot wrap the `fs` export under Bun, fall back to manual patch/restore of `fs.readFileSync` in the same test.
- D8: CLI coverage spawns `bun .claude/hooks/infrastructure/checksum-utils.ts verify` via `spawnSync` with `cwd` = temp root and env carrying `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` (relative registry keys resolve against cwd); asserts exit 0 and `Matched:`/`Modified:`/`Missing:` lines. This is the leaf's end-to-end invocation.
- D9: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write to the hook tree before the final commit and is rerun after any rebase; `.claude/hooks/checksums.json` is never hand-edited (design standing line, lessons 2026-09-12/13).

## Read-first

- `.claude/hooks/infrastructure/checksum-utils.ts` — `loadRegistry` (:63), `saveRegistry` (:72), `updateChecksum` (:107), `updateContentChecksum` (:124), `verifyContentChecksum` (:146), `verifyChecksum` (:196), `verifyAll` (:226), CLI block (:252).
- `.claude/hooks/infrastructure/paths.ts` — `specPath` (:67), `ensureDirExists` (:149), `resetWorkspaceCache`/`setTestSpecRoot` (:309-318).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` (:5), `specBaseDir`/`rootSpecDir` (:88-94), `CLAUDE_PROJECT_DIR` cache (:38-40).
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` env contract.
- `.claude/hooks/tests/ensure-spec-exists.test.ts` — owner-file test pattern (header, `beforeAll` require, temp root).
- `.claude/hooks/tests/hook-syntax.test.ts` — `checksum-utils.ts` already in `CRITICAL_HOOKS` (:28).
- `.claude/hooks/scripts/generate-checksums.ts` — writes `.claude/hooks/checksums.json` (the hook-source manifest, distinct from the `.spec/checksums.json` runtime registry this leaf refactors).

## Interfaces

- `verifyAgainstEntry(filePath: string, stored: ChecksumEntry): VerifyResult` — private; never returns `not_tracked` (caller guarantees the entry exists).
- `storeEntry(filePath: string, content: string, extra?: Partial<ChecksumEntry>): ChecksumEntry` — private; `extra` is spread into the fresh entry literal so `updateContentChecksum` adds `type`/`sections` and `updateChecksum` adds nothing.
- No exported signature changes: `hash`, `loadRegistry`, `extractSectionMetadata`, `updateChecksum`, `updateContentChecksum`, `verifyContentChecksum`, `verifyChecksum`, `verifyAll` keep their current types.

## Checklist (ordered)

1. `checksum-utils.ts`: add `verifyAgainstEntry` with the moved try/catch body; rewire `verifyChecksum` to lookup + delegate; rewire `verifyAll` to single `loadRegistry()` + normalized-key lookup + `verifyAgainstEntry`. → `grep -c "loadRegistry()"` inside `verifyAll` body is 1; `verifyChecksum` no longer contains `fs.readFileSync`.
2. `checksum-utils.ts`: add `storeEntry`; rewire `updateChecksum` and `updateContentChecksum` to one-line delegations. → the load/normalize/timestamp/save sequence appears once; `updateContentChecksum` still returns `{ hash, sections }`.
3. `checksum-utils.test.ts`: create owner file — temp root, registry with three entries (match/modified/deleted), fs spy counting `checksums.json` reads. → `verifyAll` returns `{matched:1, modified:1, missing:1}`, `details` in insertion order with `MATCH`/`MODIFIED`/`MISSING/ERROR`, registry read count exactly 1.
4. `checksum-utils.test.ts`: writer cases — `updateChecksum` on a path previously stored by `updateContentChecksum` drops `type`/`sections` and returns the hash string; `updateContentChecksum` stores `type:'content'` plus section metadata and returns `{hash, sections}`; `size === content.length` for a multibyte-char content (string length, not `Buffer.byteLength`); backslash path normalizes to forward-slash key; `entry.updated <= registry.updated` ISO ordering. → all asserted against the re-read registry JSON.
5. `checksum-utils.test.ts`: `verifyChecksum` cases — `not_tracked` for unknown path, `read_error` with `error` message for a deleted file, `modified` with 16-char truncated `expected`/`actual`. CLI case per D8. → exit 0, report lines present.
6. Run `bun test ./.claude/hooks/tests/checksum-utils.test.ts` (note the `./` prefix — bare path is a name filter that runs zero tests green, lesson 2026-09-13). → all tests pass.
7. Run `bun run hooks:parity && bun run contracts:verify`. → exit 0.
8. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the final write; confirm `.claude/hooks/checksums.json` covers `infrastructure/checksum-utils.ts` and `tests/checksum-utils.test.ts` at their committed bytes. → manifest diff limited to touched files.

## Verification

- `bun test ./.claude/hooks/tests/checksum-utils.test.ts` — module test; its output is the artifact.
- `bun run hooks:parity && bun run contracts:verify` — configured `test` check.
- `bun .claude/hooks/infrastructure/checksum-utils.ts verify` inside a fixture `.spec` — exercised through the spawned CLI test (D8).
- `git diff` on `.claude/hooks/checksums.json` after step 8 — only touched-file entries change.

## Open limitation

- `verifyContentChecksum` still does its own `loadRegistry()` per call and duplicates the read/hash preamble; unifying it would force `verifyAgainstEntry` to grow the sections-comparison result shape, which the brief does not ask for.
