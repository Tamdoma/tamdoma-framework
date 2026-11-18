# Worker brief 3 — discard suite timeout floor and stderr assert messages (W1-U3, D5+D6)

## 1. Goal

`test:satellite-update-discard` runs with a 30000 ms per-test floor, and every exit-code assertion in `reject-branch.test.ts` carries the child's stderr as its expect message. Plan decisions D5, D6.

## 2. Acceptance criteria

1. `package.json` `test:satellite-update-discard` is `bun test --isolate --timeout=30000 ./.claude/skills/admin-satellite-discard/test/` (only the flag is added).
2. Every `expect(result.code)`, `expect(probe.code)` and `expect(rerun.code)` in `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` (lines currently 25, 42, 54, 70, 86, 106, 136, 159, 177, 203, 218, 237, 254, 284, 308) gains that result's `stderr` as the second argument, e.g. `expect(result.code, result.stderr).toBe(0)`. The variable name in scope for `probe`/`rerun` results is used as it is spelled at each site — read the surrounding lines.
3. No assertion's expected value, no other assertion, and no other line of the file changes. `fixture.ts` is unchanged.

## 3. Read-first list

- `package.json` :200 — the script line.
- `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` — the full file; `CliResult` (`{ code, stdout, stderr }`) comes from `./fixture`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `package.json`, `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`.
Prerequisites: none. No shared test resource. Worker worktree created at commit `a1413273c21979e5f9c8818ca84d3d912d46b651`.

## 5. Do-not, reasons and exceptions

- Do not edit `fixture.ts`, `temp-project-root.ts`, `page-measure.mjs`, `product.html`, or any other test file — all are owned elsewhere or locked; a red test returns as a mismatch with the failing output.
- Do not add `--timeout` to any other script — locked exclusion (per-suite floors only where the leaf names them).
- Do not change expected exit codes or reorder tests — criterion 3; the only edits are the flag and the message arguments.
- Never run `git stash` in any form; to set work aside, commit it as WIP, then `git reset --soft a1413273c21979e5f9c8818ca84d3d912d46b651` and recommit once before returning.
- Return a mismatch instead of changing scope; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree.
2. Edit `package.json` line 200 (criterion 1).
3. Edit the exit-code assertions in `reject-branch.test.ts` (criterion 2).
4. Run the section-7 command.
5. Commit once. The commit changes a file matched by the test-path rule, so its message ends with a `Test-Change:` trailer naming the file and the reason (`brief criterion: exit-code assertions carry the child's stderr; no existing expectation changed`).

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun run test:satellite-update-discard`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. All 14 reject-branch tests and the rest of the suite must pass with the new flag in place.

## 8. Done-when, evidence and report

`--timeout=30000` on the script; all 15 exit-code asserts carry stderr; suite green; one commit with the `Test-Change:` trailer on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
