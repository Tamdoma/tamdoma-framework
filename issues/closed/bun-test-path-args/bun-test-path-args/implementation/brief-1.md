# Sub-brief 1: coverage gate refuses bare dot-path bun test args

## 1. Goal

Implement plan decisions D1/D2/D3 for leaf `bun-test-path-args`: `expandScriptFiles` in `.claude/hooks/tests/verify-aliases.test.ts` throws on a `bun test` arg that starts with `.` but not `./`, naming the script and the raw arg. The red test is already committed; your change makes it green.

## 2. Numbered acceptance criteria

1. `expandScriptFiles` throws when any `invocation.paths` arg satisfies `arg.startsWith('.') && !arg.startsWith('./')`. The thrown message contains the script `name` and the raw `arg` verbatim.
2. The committed test `a bare dot-directory bun test arg is refused naming script and arg` passes; all other tests in the file still pass.
3. No other function changes: `normalizeTestArg`, `bunTestInvocations`, `worktreeTree`, `baseTree`, `coreCoverage` and `package.json` are untouched.

## 3. Read-first list

- `.claude/hooks/tests/verify-aliases.test.ts` — your unit owns this file. Read `expandScriptFiles` (~line 197), `bunTestInvocations` (~line 150), the existing throw `Whole-repo bun test arg in ${name}: refusing to expand silently` (~line 205), and the committed test (~line 577).
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One change: inside `expandScriptFiles`, in the `for (const arg of invocation.paths)` loop, before `const entry = normalizeTestArg(arg);`, add the throw. The check must see the raw arg — `normalizeTestArg` strips `./`, so a check after it cannot distinguish the forms. Keep the file's existing throw style (template literal naming the script, e.g. the `Whole-repo` line above it).

- Owns: `.claude/hooks/tests/verify-aliases.test.ts` (production-code portion only).
- No chunks must land first; no shared test resource.
- Worker worktree created at leaf HEAD `5d09c678d0` (test commit on top of base `9797fd04e6`).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test, including the committed red test — a test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix. Reason: tests are locked after planning. Exception: a revised brief from A.
- Do not widen the refusal (e.g. to non-dot paths, or to `bun run` segments) — scope is dot-args only per D1. Exception: revised brief.
- Do not touch `normalizeTestArg` or `bunTestInvocations` — `bunTestInvocations` has no script name for the message (D3). Exception: revised brief.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it as a WIP commit, then before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`) — patterns match sibling runs.

Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `expandScriptFiles` per section 4 (criteria 1, 3).
3. Run the targeted command in section 7 (criterion 2). Green = all tests pass including the previously-red one.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-verify-aliases -- bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`

## 8. Done-when, evidence and report

Your commit changes only `.claude/hooks/tests/verify-aliases.test.ts` and carries a `Test-Change:` trailer (final trailer block, one line):

`Test-Change: .claude/hooks/tests/verify-aliases.test.ts bun-test-path-args plan unit 1: adds the bare-dot-arg refusal to expandScriptFiles; no test or expectation changed`

Return the commit ID and paste the `check u1-verify-aliases: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
