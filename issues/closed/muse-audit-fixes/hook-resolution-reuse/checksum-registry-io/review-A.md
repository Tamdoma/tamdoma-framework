# Review A: checksum-registry-io

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: 3206a221c (worktree `issues/worktrees/checksum-registry-io`)
Diff: 3 files, +300/-36 — `.claude/hooks/infrastructure/checksum-utils.ts`, `.claude/hooks/tests/checksum-utils.test.ts` (new), `.claude/hooks/checksums.json` (regenerated)
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected. No AREA.md files in diff.

## Verification evidence

- `bun test ./.claude/hooks/tests/checksum-utils.test.ts` — 12 pass, 0 fail, 60 expects.
- `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity` — exit 0, 0 fail.
- `bun run contracts:verify` — exit 0, `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio outputs_written shapes, unrelated).
- `git diff` on `.claude/hooks/checksums.json` — only `_generated`, `infrastructure/checksum-utils.ts`, and new `tests/checksum-utils.test.ts` entries changed (plan step 8 satisfied).

## Findings against plan/brief

- D1 confirmed: `verifyAll` calls `loadRegistry()` once (:230), iterates `Object.keys(registry.files)`, looks up `registry.files[filePath.replace(/\\/g, '/')]` and delegates to `verifyAgainstEntry`. Counter/status mapping unchanged (`verified`→MATCH, `reason==='modified'`→MODIFIED, else MISSING/ERROR). Backslash-key edge behavior preserved: a stored backslash key normalizes to a different/absent entry and classifies MISSING/ERROR, raw key still read from disk and recorded in `details[].path`.
- D2 confirmed: `verifyAgainstEntry` (:191) holds the try/catch body verbatim — read utf8, hash, `{verified:true}` on match, `modified` with 16-char truncated `expected`/`actual`, `read_error` with `error` on throw. `verifyChecksum` (:212) keeps signature: load, normalize, `not_tracked` early return, delegate. `verifyChecksum` no longer contains `fs.readFileSync`.
- D3/D4 confirmed: `storeEntry` (:108) does load → normalize → fresh literal `{hash, updated, size: content.length, ...extra}` → `saveRegistry` → return stored entry. `updateChecksum` is `return storeEntry(filePath, content).hash`; `updateContentChecksum` passes `{type:'content', sections}` and returns `{hash: entry.hash, sections: entry.sections!}` — same object it computed. Fresh literal drops prior `type`/`sections` on overwrite, as specified.
- D5 confirmed: `verifyContentChecksum`, `loadRegistry`, `saveRegistry`, `extractSectionMetadata`, `hash`, all interfaces, and the `require.main` CLI block untouched.
- D6–D8 confirmed: test file follows the `ensure-spec-exists` pattern (createTempProjectRoot in beforeAll, require after env, resetWorkspaceCache in beforeEach, cleanup in afterAll). Real `.spec/checksums.json` JSON and real tracked files under the temp root. `spyOn(fs,'readFileSync')` counts `checksums.json` reads with the manual patch/restore fallback per D7. CLI case spawns `bun checksum-utils.ts verify` with `cwd`/`CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` set to the temp root and asserts exit 0 plus `Matched:`/`Modified:`/`Missing:` lines.
- Acceptance criteria: 1 (exactly one registry read) asserted and passing; 2 (counts, insertion order, statuses, verifyChecksum cases) asserted and passing; 3 (drop type/sections, `{hash, sections}` return, string-length size with multibyte content, backslash normalization, `entry.updated <= registry.updated`) asserted and passing; 4 (signatures unchanged, CLI exit 0 with summary lines) asserted and passing; 5 (test file green) verified fresh.
- No mocks of the unit under test; the fs spy is an observation wrapper, not a substitute. No prose/output wording asserted beyond literal CLI lines.
- No exported signature changes; only `hook-syntax.test.ts` references the module, and `verify-astro-checksums.ts` is self-contained (no import of checksum-utils).
- Report: no leaf-log or report file; the commit message is the only report. All five criteria verified independently above, so the gap is not material to correctness or verification.

## Nits

- N1: `countRegistryReads` returns from inside `finally`, so a throw inside `verifyAll` would be swallowed and reported as a count instead of failing on the error. The sibling test asserts the full result shape, so a broken `verifyAll` still fails the suite; the weakness is contained to this one assertion path.
- N2: `readRegistryRaw` types the registry as `Record<string, any>`; looser than the strict-typing preference but consistent with `any` usage across the existing test suite.

## Verdict

ready — all acceptance criteria verified with fresh command output; no defects found.

## Merge evidence (slot A)

Rebased `checksum-registry-io` onto `origin/main` `799ae0e4e`; pushed head `bd2ad80f4` (`799ae0e4e..bd2ad80f4 HEAD -> main`). Three fetch/rebase cycles needed — remote advanced twice during checks (`62a3773f3` → `4d503b678` → `799ae0e4e`). Each cycle hit the same-line `checksums.json` index conflict (upstream test entries vs ours `tests/checksum-utils.test.ts`); resolved retaining both true entries, then `generate-checksums.ts` rerun post-rebase per plan D9 — final diff was entry reordering plus `_generated` only, all hashes identical. `learnings/LESSONS.md` conflict on cycle 1 kept both lesson lines. Post-rebase checks in worktree with `AKROGON_BASE=799ae0e4e39327fd52e7574a249c87b1c0628f34`:

- `bun run hooks:parity` — 13 pass, 0 fail, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0 (same pre-existing warnings).
- `test_changed` — parity + contracts, exit 0.
- `bun run hooks:selftest` — 1373 pass, 0 fail across 93 files.
