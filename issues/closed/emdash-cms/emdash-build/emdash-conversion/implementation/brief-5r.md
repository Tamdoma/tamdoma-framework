# Brief U5r: remainder of dist-dir gates and run-gates (emdash-conversion)

## 1. Goal

Finish worker U5's brief in its retained worktree. U5 stopped without a report (provider 503) after making all edits, uncommitted. Verify the retained state, repair failures within scope, and commit. Original criteria C1-C6 from brief-5 still apply (read brief-5 for full text).

## 2. Numbered acceptance criteria

1. Retained state is intact and complete: `dev-build-astro/scripts/lib/dist-dir.js` with `resolveDistDir`, all 11 gates converted, `verify-script-execution.js --base-url`, `verify-sitemap.js --runtime emdash` with both codes, `scripts/run-gates.ts`, `scripts/gate-script-execution.ts`, `test/gates/` with fixtures. Fill any gap vs brief-5 C1-C6.
2. `bun.lock` is reverted to HEAD (a stray `bun install` artifact; U5 does not own it).
3. `dist-dir.d.ts` is deleted unless `hooks:typecheck` or a gate test requires it; the brief owns `dist-dir.js` only.
4. `bun test` passes on `test/gates/`; every touched gate's existing suite/self-test passes unchanged (`test:sitemap-shape`, `test:nav-closure`, `test:analytics-id-gate`, `test:consent-jurisdiction`, `test:schema-conformance`, page-map/architecture self-tests).
5. The section 7 command passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/brief-5.md` (full original criteria; this brief delegates only the remainder)
- `implementation/u1-report.md` (gate-path convention)
- Retained worktree state: `git status`, `git diff`, `test/gates/` tree

## 4. Change list and needed interfaces

Worktree (retained, do not recreate): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-u5`.
Owned paths: same as brief-5, explicitly excluding `bun.lock` and anything outside brief-5 scope.
Landed prerequisites: U1 (in worktree HEAD). Note: U4 has landed on the lane but is NOT in this worktree; do not depend on U4 files.

## 5. Do-not, reasons and exceptions

- Do not commit `bun.lock` or the `.d.ts` if deleted; keep the diff to brief-5 scope. Exception: none.
- Do not re-expand scope beyond brief-5 C1-C6. Exception: none.
- Do not depend on U4/U6 files; they are not in this worktree. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no lock file, no scope growth, no missing deps; mismatches come back to A.

## 6. Ordered steps

1. Inspect retained state (`git status`, `git diff --stat`, read new files) and map it against brief-5 C1-C6; list gaps.
2. Revert `bun.lock`; delete or justify `dist-dir.d.ts` (C2, C3).
3. Fill gaps, then run `bun test` on `test/gates/` and every touched gate suite; repair within scope (C1, C4).
4. Run the section 7 command (C5). Record wall time for minute-long runs.
Advisory size: under 15 turns; the bulk is already written.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results for owned tests, every touched gate suite, and the section 7 command. Commit only owned paths with message "emdash-conversion U5: dist-dir gates and run-gates"; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
