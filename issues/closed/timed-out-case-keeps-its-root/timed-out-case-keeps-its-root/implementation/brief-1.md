# Brief 1: U1 harness per-case baseline, owner-checked cleanup, workspace cache

## 1. Goal

Plan decisions D1, D2, D3 (design decisions 1, 2, 3 of `forks/temp-root-restore.md` Taken). A test case that throws, times out or never calls `cleanup()` no longer changes the next case's `CLAUDE_PROJECT_DIR` / `TAMDOMA_TEST_SPEC_ROOT`, and a late `cleanup()` from an earlier root leaves the current root's env alone.

## 2. Numbered acceptance criteria

1. Preload (D1): inside the existing `try` block of `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, beside `afterAll(removeSpecRoot)`, a `beforeEach` saves both env values and an `afterEach` puts both back and calls `resetWorkspaceCache()`. Nothing registers outside that `try`, so a plain `bun --preload` process still exits 0 (the existing `catch` keeps `process.on('exit', removeSpecRoot)`).
2. Owner check (D2): `cleanup()` in `temp-project-root.ts` restores the values it saved at create time only when `process.env.CLAUDE_PROJECT_DIR === root` and `process.env.TAMDOMA_TEST_SPEC_ROOT === path.join(root, '.spec')`. It always removes its folder and stays idempotent (`completed` flag). No stack.
3. Cache (D3): `createTempProjectRoot` calls `resetWorkspaceCache()` after binding; `cleanup()` calls it after restoring (inside the owner branch).
4. `createTempProjectRoot(prefix: string): TempProjectRoot` signature and shape unchanged.
5. Planned tests green: `bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts` — 10 pass, 0 fail (currently 6 pass, 4 fail). These tests are A's; you never edit them.

## 3. Read-first list

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (whole file, 23 lines)
- `.claude/hooks/tests/harness/temp-project-root.ts` (whole file; reuse its `saveVariable`/`restoreVariable`)
- `.claude/hooks/infrastructure/paths.ts:310` `resetWorkspaceCache`
- `.claude/hooks/tests/temp-project-root.test.ts` (the planned tests, read only)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `temp-project-root.ts`: import `resetWorkspaceCache` from `'../../infrastructure/paths'`; export `saveVariable` and `restoreVariable` (unchanged bodies) so the preload reuses them; add the bind reset and the owner-checked restore described above.
- `spec-sandbox-preload.ts`: import `afterEach, beforeEach` from `bun:test`, `resetWorkspaceCache` from `'../../infrastructure/paths'`, `restoreVariable, saveVariable` (and the `SavedVariable` type if you export it) from `'./temp-project-root'`; register the two hooks inside the existing `try`. A typed per-case baseline variable at module scope holds the two saved values.
- Interfaces exported after this unit: `export function saveVariable(name: string): SavedVariable`, `export function restoreVariable(name: string, saved: SavedVariable): void`.
- Owned paths: only the two files above. Lands first: nothing. Shared test resource: none (temp dirs). Worktree: `/home/ivan/.akrogon/worktrees/framework/timed-out-case-keeps-its-root-u1`, created at commit `685efeff8`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, including `temp-project-root.test.ts`: tests are locked after planning. A red planned test once your code is correct is a mismatch you return with evidence. Exception: none for the worker.
- Do not touch files outside the two owned paths (U2 owns the snapshot files in parallel). Exception: a revised brief from A.
- Do not add a stack, a `bindEnv` option, a try/catch, or a repo-root override reset: the design rejected them. Exception: none.
- Do not register hooks outside the preload's `try` block: a plain `bun --preload` process would throw. Exception: none.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift a sibling's edit. To set work aside, make a WIP commit; before returning, `git reset --soft 685efeff8` and make the unit's one commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

Reasons and exceptions restated: tests are A's (no exception); owned paths keep the parallel unit disjoint (exception: revised brief); rejected designs stay rejected (no exception); hooks outside the guard break plain preload processes (no exception); the shared stash makes `git stash` unsafe (use a WIP commit and a soft reset instead).

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `temp-project-root.ts` (criteria 2, 3, 4).
3. Edit `spec-sandbox-preload.ts` (criterion 1).
4. Run the section 7 commands; expect 10 pass, 0 fail, and typecheck exit 0.
5. Commit once with this message shape (the trailers are required because both files match the test-file path rule):

```
fix(harness): restore each case's project root and check the owner on cleanup

<one or two lines of body>

Test-Change: .claude/hooks/tests/harness/spec-sandbox-preload.ts design decision 1 (forks/temp-root-restore.md Taken): per-case env baseline and workspace cache reset; no expectation changed
Test-Change: .claude/hooks/tests/harness/temp-project-root.ts design decisions 2 and 3 (forks/temp-root-restore.md Taken): owner-checked cleanup and workspace cache reset on bind and restore; no expectation changed
```

No co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-c2 -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when both commands exit 0 and the one commit exists. Paste the `check <label>: <exit> <path>` lines. Keep output only through `akrogon run-check`; read logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
