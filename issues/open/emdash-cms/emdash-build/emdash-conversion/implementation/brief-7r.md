# Brief U7r: remainder of export and import (emdash-conversion)

## 1. Goal

Finish worker U7's brief in its retained worktree. U7 stopped without a report (provider 503) after writing all files, uncommitted: `scripts/export.ts` (257 lines), `scripts/import.ts` (362), `test/export.test.ts` (178), `test/import.test.ts` (470), `test/negative/import/` (TARGET_NOT_EMPTY, ENTRY_ID_MISSING visible). Verify the retained state against brief-7 C1-C6, fill gaps, and commit.

## 2. Numbered acceptance criteria

1. Retained state is intact and complete against brief-7 C1-C6 (read brief-7 for full text): `export.ts` (real export + `conversion-receipt.json` with `packageDigest`, steps, `run_seconds`, `written_paths`), `runSiteImport` + CLI (guard, analyze, mapping, confirm-without-mapping, verified receipt, entry resolution), real local-to-local test, authored-entry mapping path, 5 negatives. Fill any gap.
2. `written_paths` uses the U4/U6 committed-file lists (u4-report.md, u6-report.md): write-profile list + fill-local `src/emdash/entry-ids.json`. The C2 test fails on a missing write-profile/fill-local file or a gitignored entry.
3. Mapping path: a real package with non-empty `plan.principals` covers `--map-principal`; if no local flow yields one, return a mismatch with probe evidence instead of faking it.
4. `bun test` passes on owned paths; the section 7 command passes.
5. No `node_modules` copy; token/headers never printed (asserted); committed only owned paths.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/brief-7.md` (full original criteria), `u4-report.md`, `u6-report.md` (chain CLIs, written-paths feed)
- Retained worktree state: `git status`, the four retained files, `test/negative/import/` tree

## 4. Change list and needed interfaces

Worktree (retained, do not recreate): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-u7`.
Owned paths: same as brief-7 (`scripts/export.ts`, `scripts/import.ts`, `test/export.test.ts`, `test/import.test.ts`, `test/negative/` C9 dirs).
Landed prerequisites: U3, U4, U6 (in worktree HEAD). Note: U10, U5-lane, and U8 are NOT in this worktree; do not depend on their files (U10's build-seed changes are CLI-stable, so the chain still runs here).

## 5. Do-not, reasons and exceptions

- Do not put `--map-principal` on confirm; do not delete target content before the guard; do not print credentials. Exception: none.
- Do not re-expand scope beyond brief-7 C1-C6. Exception: none.
- Do not depend on files outside this worktree's HEAD. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: analyze-only mapping, guard first, no credential output, no scope growth; mismatches come back to A.

## 6. Ordered steps

1. Inspect retained state and map it against brief-7 C1-C6; list gaps.
2. Fill gaps (likely: run the suites, repair failures, complete negatives).
3. Run `bun test` on owned paths plus the section 7 command; record wall time.
Advisory size: under 25 turns; the bulk is already written.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted `bun test` results (wall time) and the section 7 command. Commit only owned paths with message "emdash-conversion U7: export and import"; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
