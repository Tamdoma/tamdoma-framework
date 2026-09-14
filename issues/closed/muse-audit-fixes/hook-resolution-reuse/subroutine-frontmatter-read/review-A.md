# Review A: subroutine-frontmatter-read

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: f0056dd1949b4cb806add7a5e604b83865867e19
Diff: 3 files, +279/-33 — `infrastructure/subroutine-registry.ts`, `tests/subroutine-registry.test.ts` (new), `checksums.json`.

## Findings

### Fix

None.

### Nit

- N1: `implementation/report.md` is absent from the leaf. Brief section 8 asks for a report (changed files, tests run, limitations). Not material to correctness — all criteria verified independently below — but the artifact is missing.

## Verification evidence

- Criterion 1 (single read owner): `readSubroutineFrontmatter` is the only site of existsSync/readFileSync/extractFrontmatter/isFrontmatterError/try-catch for subroutine frontmatter reads (grep of the file; other existsSync uses are `subroutineFileExists`/`canonicalSubroutineMarkdownFiles`, unchanged). Union type matches plan D1 exactly.
- Criterion 2 (outputs statuses): line-by-line mapping matches the pre-change code — `file-missing`→`file-missing`, `no-frontmatter`→`absent`, `frontmatter-unparseable`→same error, `read-failed`→`frontmatter-unparseable` with thrown message (old catch behavior), `ok` without `outputs_written`→`absent`, non-array→`'outputs_written must be an array'`, array→`present`.
- Criterion 3 (inputs warns): both warn strings byte-for-byte identical to base; `file-missing`/`no-frontmatter`/absent-or-non-object `inputs` return null silently.
- Criterion 4 (test coverage): 15 tests cover all five cases per loader plus present pass-through and the `[]` wrapper; read-throw simulated by a directory (EISDIR); warn capture restores `console.warn` in `finally`; expected error messages computed dynamically.
- Criterion 5: `bun test ./.claude/hooks/tests/subroutine-registry.test.ts` — 15 pass, 0 fail. The four named files pass individually (50+274+16+14) and all 354 pass under `bun test --isolate`. Note: the four files run in one shared process without `--isolate` show 17 pre-existing failures — reproduced identically with the base version of `subroutine-registry.ts`, so unrelated to this diff (module-level `repo-paths` cache binds to the first `createTempProjectRoot` caller; `hooks:selftest` uses `--isolate`).
- Criterion 6: `checksums.json` regenerated; sha256 of both touched files matches committed entries exactly; only the two touched-file entries changed (plus `_generated` timestamp and a key-order move consistent with the generator's readdir order).
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — ok (warnings only, pre-existing fixture warnings). `bun run hooks:typecheck` — clean.
- No `AREA.md` files in the diff; no index pointers affected. `debate: no` — no positions/rebuttal expected. No signature changes; `resolveSubroutinePath`, `subroutineFileExists`, `shared-promotion.ts`, `validate-handoff-schema.ts` untouched.
- Plan's stated open limitation (read-failed still surfaces as `frontmatter-unparseable` through the public loader) is by design per brief criterion 2.

## Verdict

nits

## Merge attempt (slot A)

Rebase onto `origin/main` (62a3773f36a7b1ebac4b2949f1e08be6b9cb7add) conflicts in one file:

- `.claude/hooks/checksums.json` (UU): upstream added entries for `infrastructure/hook-state-checkpoint.ts`, `hook-state-core.ts`, `hook-state.ts`, `gates.ts`, `hook-state-gates.ts`, `extension-registry.ts`, `tests/gates.test.ts` and refreshed `_generated`; our commit changed `infrastructure/subroutine-registry.ts` and added `tests/subroutine-registry.test.ts`. Resolution: keep both entry sets, then rerun `bun .claude/hooks/scripts/generate-checksums.ts` as the last write per plan D6 (checksums regenerate after any rebase).

The other two files applied cleanly (`subroutine-registry.ts` M, `subroutine-registry.test.ts` A). Rebase left in progress for B.

## Merge resolution (slot A)

`akrogon phase` refuses a dirty worktree, so the conflict was resolved in place: took our checksums side, reran `bun .claude/hooks/scripts/generate-checksums.ts` (203 entries; both touched-file hashes match committed bytes), `git rebase --continue` clean. New head `e1ef49e13` on `origin/main` 62a3773f3.

Post-rebase checks: `bun run hooks:parity` 13/0 fail; `bun run contracts:verify` ok (pre-existing fixture warnings); `test_changed` with refreshed AKROGON_BASE green; `bun run hooks:selftest` 1359 pass, 0 fail, 92 files.
