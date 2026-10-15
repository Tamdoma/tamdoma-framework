# Brief U3: package.json wiring (test-changed-shared-files)

## 1. Goal

Wire the reference check and map writer into `package.json` so `framework:verify:cheap` runs the reference check. Plan decision D5 (wiring half) and criterion 5.

## 2. Numbered acceptance criteria

AC1. `scripts["test:changed-reads"] = "bun .claude/workflow/scripts/test-changed-reads.ts"` exists.
AC2. `scripts["test:changed-paths:write"] = "bun .claude/workflow/scripts/test-changed-reads.ts --write"` exists.
AC3. `framework:verify:cheap` includes `test:changed-reads` in its sequential list (position: after `contracts:verify`, before `hooks:typecheck` is fine).
AC4. The planned test `framework:verify:cheap includes the reference check script` passes; every other new test stays red (U1/U2 own them); all 13 pre-existing tests pass.
AC5. No other package.json key changes; `bun install --frozen-lockfile` still resolves (JSON parses).

## 3. Read-first list

- `package.json` — script style (`bun .claude/workflow/scripts/...`, colon names, `framework:verify:cheap` list order).
- `.claude/workflow/scripts/run-test-changed.test.ts` — the criterion-5 test (it greps `scripts['test:changed-reads']` defined and `framework:verify:cheap` containing it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own: `package.json` only. Three script edits, no other keys. The names are exact: `test:changed-reads`, `test:changed-paths:write`. The target file `test-changed-reads.ts` is U1's and need not exist in your worktree.

## 5. Do-not, reasons and exceptions

- Do not edit any other file — return a mismatch instead.
- Do not reorder unrelated `framework:verify:cheap` entries — minimal insertion only.
- Do not write or edit tests — red or wrong planned tests are a mismatch to A.
- Return a mismatch with evidence instead of scope changes; exception: revised brief from A. Restated: single owned file, minimal diff, no test edits — all return mismatch rather than deviation.

## 6. Ordered steps

1. Add the two scripts and the cheap membership. (AC1–AC3)
2. `bun install --frozen-lockfile --backend=copyfile`, run the changed-test command; green = criterion-5 test + 13 old tests. (AC4, AC5)
3. Commit only `package.json`.

Size: 1 file, under ~8 turns.

## 7. Commands

Changed-test command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && bun test ./.claude/workflow/scripts/run-test-changed.test.ts` with `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
