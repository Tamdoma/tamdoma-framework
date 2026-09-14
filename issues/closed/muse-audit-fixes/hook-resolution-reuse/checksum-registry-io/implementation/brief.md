# Implementation brief: checksum-registry-io

## 1. Goal

Refactor `.claude/hooks/infrastructure/checksum-utils.ts` so `verifyAll` reads the `.spec/checksums.json` registry once (shared `verifyAgainstEntry` helper also used by `verifyChecksum`) and `updateChecksum`/`updateContentChecksum` share one `storeEntry` helper, with exported signatures and observable behavior unchanged. Add owner test `.claude/hooks/tests/checksum-utils.test.ts`. Plan decisions D1–D8; D9 (checksum regeneration) is B's final step, not yours.

## 2. Acceptance criteria

1. An fs spy on `fs.readFileSync` shows exactly one read of `checksums.json` during `verifyAll` over three registered files (one matching, one modified, one deleted).
2. `verifyAll` returns `{matched:1, modified:1, missing:1}` with `details` in registry insertion order and statuses `MATCH`/`MODIFIED`/`MISSING/ERROR`; `verifyChecksum` still returns `not_tracked` for unknown paths, `read_error` with `error` for unreadable files, and `modified` with 16-char truncated `expected`/`actual`.
3. `updateChecksum` on a path previously stored by `updateContentChecksum` drops `type`/`sections` and returns the hash string; `updateContentChecksum` stores `type:'content'` plus section metadata and returns `{hash, sections}`; `size === content.length` (string length, not bytes — assert with multibyte content); a backslash path normalizes to a forward-slash key; `entry.updated <= registry.updated`.
4. Exported signatures unchanged; `bun .claude/hooks/infrastructure/checksum-utils.ts verify` exits 0 against a fixture `.spec` and prints `Matched:`/`Modified:`/`Missing:` lines.
5. `bun test ./.claude/hooks/tests/checksum-utils.test.ts` passes (note the `./` prefix — bare path is a name filter that runs zero tests green).

## 3. Read-first

- `.claude/hooks/infrastructure/checksum-utils.ts` — the whole file; `verifyAll` (:226), `verifyChecksum` (:196), `updateChecksum` (:107), `updateContentChecksum` (:124).
- `.claude/hooks/tests/ensure-spec-exists.test.ts` — the owner-file pattern to copy: header comment, `createTempProjectRoot` in `beforeAll`, `require` after env is set, `resetWorkspaceCache` in `beforeEach`.
- `.claude/hooks/tests/harness/temp-project-root.ts` — env contract (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT` → `<root>/.spec`).
- `.claude/hooks/infrastructure/paths.ts` — `specPath` (:67), `resetWorkspaceCache` (:309).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`checksum-utils.ts` only:

- New private `verifyAgainstEntry(filePath: string, stored: ChecksumEntry): VerifyResult` — the try/catch body moved verbatim from `verifyChecksum` (read utf8, hash, `{verified:true}` on match, else `modified` with truncated expected/actual, `read_error` on throw). Never returns `not_tracked`.
- `verifyChecksum` becomes: `loadRegistry()`, normalize path, `not_tracked` early return, delegate to `verifyAgainstEntry`.
- `verifyAll` becomes: one `loadRegistry()`, iterate `Object.keys(registry.files)`, look up `registry.files[key.replace(/\\/g, '/')]` (normalized lookup preserves the current edge behavior for backslash keys; the raw key is still read from disk and recorded in `details[].path`), call `verifyAgainstEntry`, same counter/status mapping.
- New private `storeEntry(filePath: string, content: string, extra?: Partial<ChecksumEntry>): ChecksumEntry` — `loadRegistry()`, normalize path, assign fresh literal `{hash: hash(content), updated: new Date().toISOString(), size: content.length, ...extra}`, `saveRegistry(registry)`, return the stored entry.
- `updateChecksum` → `return storeEntry(filePath, content).hash`. `updateContentChecksum` → `storeEntry(filePath, content, {type:'content', sections: extractSectionMetadata(content)})` then return `{hash: entry.hash, sections: entry.sections!}`.
- Do not touch `verifyContentChecksum`, `loadRegistry`, `saveRegistry`, `extractSectionMetadata`, `hash`, the interfaces, or the `require.main` CLI block.

New `checksum-utils.test.ts`: temp root via `createTempProjectRoot('checksum-utils-')`, write real `.spec/checksums.json` and real tracked files under the temp root, `spyOn(fs, 'readFileSync')` counting calls whose first arg ends with `checksums.json` (manual patch/restore fallback if `spyOn` can't wrap the fs export), `mockRestore()` after. CLI case: `spawnSync('bun', [checksumUtilsPath, 'verify'], {cwd: tempRoot, env: {...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: '<tempRoot>/.spec'}})` — relative registry keys resolve against cwd.

## 5. Do-not, reasons and exceptions

- Do not change any exported signature or the `VerifyResult`/`VerifyAllResult`/`ChecksumEntry`/`SectionMetadata` shapes — criterion 3 of the leaf brief requires unchanged signatures; callers depend on them.
- Do not refactor `verifyContentChecksum` into `verifyAgainstEntry` — its result carries `hash_match`/`sections_match`/`section_diff`; forcing the fit grows the helper beyond the brief's scope.
- Do not edit `.claude/hooks/checksums.json` or run `generate-checksums.ts` — that is B's last write before commit (plan D9); running it mid-work leaves stale checksums.
- Do not write anything under `issues/` in the worktree — lifecycle gates reject it; artifacts live in the registered checkout.
- Do not add fallbacks, optional chaining, or re-validation of parsed registry data — trust the existing shapes.
- If the code or an interface contradicts this brief, return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing the change.

Restated: unchanged signatures and result shapes, no `verifyContentChecksum` refactor, no checksum manifest writes, no `issues/` paths, no speculative guards; contradictions come back as a mismatch, not a scope change.

## 6. Ordered steps

1. Write the test file first (criteria 1–4): temp root, three-entry registry, fs spy, writer cases, `verifyChecksum` cases, CLI spawn. Run `bun test ./.claude/hooks/tests/checksum-utils.test.ts` — the one-read test must fail red against the current F+1 implementation; paste the red output.
2. Apply the section-4 refactor to `checksum-utils.ts`. Rerun the test file — all green; paste the green output.
3. Run the section-7 command; paste results.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c`. The targeted module test in step 6 is run for red/green evidence, not as a substitute.

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output: red-then-green for criterion 1, green test run, and the section-7 command exit 0. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
