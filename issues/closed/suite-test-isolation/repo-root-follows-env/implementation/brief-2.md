# Brief 2 — U2: pool-parity teardown restores env

## 1. Goal

Implement plan decision D4 in `.claude/skills/arch-discover-providers/test/pool-parity.test.ts`: its `afterAll` calls the fixture's existing `project.cleanup()` (restores the `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` values captured at `createTempProjectRoot` and removes the temp root) instead of only deleting the root. Brief done-criterion 4's owned edit.

## 2. Numbered acceptance criteria

1. Line 43 `afterAll(() => rmSync(project.root, { recursive: true, force: true }))` is replaced by `afterAll(() => project.cleanup())`; `stage()` and every test are untouched.
2. `bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` passes — all cases green, proving the fixture still works with the new teardown.
3. After the file's `afterAll` runs, `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` hold their pre-fixture values and the temp root is gone — this is what `cleanup()` does in `temp-project-root.ts`; no new test is written (criterion-4's end-to-end proof is A's plain-run command, not yours).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` lines 42–55 — `const project = createTempProjectRoot('pool-parity-')`, the `afterAll`, and `stage()` (which re-pins env and calls `resetRepoRootCache()` per test; do not touch).
- `.claude/hooks/tests/harness/temp-project-root.ts` — `cleanup()` restores the two env values captured at creation (before any `stage()`) and `rmSync`s the root, idempotent via `completed`.
- `implementation/plan.md` (D4) — `/home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/plan.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — one-line change; do not widen it.

## 4. Change list and needed interfaces

One line in `.claude/skills/arch-discover-providers/test/pool-parity.test.ts`:

```ts
afterAll(() => project.cleanup());
```

`rmSync` stays imported — `stage()` and later code still call it (verify with a grep before removing anything; keep the import if still used).

Wave records: owns `pool-parity.test.ts` only; no prerequisites; no shared test resource; shares no path with unit 1.

## 5. Do-not, reasons and exceptions

- Do not touch `stage()`, `createTempProjectRoot`, `temp-project-root.ts` or any other file: the plan owns exactly the `afterAll` line here.
- Do not add or edit tests: the run below is the unit's proof; criterion 4's end-to-end proof belongs to A.
- A red test in this file with the line correct is a mismatch: return the failing output and the smallest brief correction. Exception: a revised brief from A.

Reasons restated: scope is one owned line; teardown semantics live in `temp-project-root.ts`, already correct.

## 6. Ordered steps

1. Read the file's top and `stage()`; grep for other `rmSync` uses to confirm the import stays.
2. Replace the `afterAll` line.
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (no node_modules), then the section-7 command; expect all green.
4. Commit only `pool-parity.test.ts` on the detached HEAD, message like `fix(repo-root-follows-env): restore env in pool-parity teardown`, ending with the trailer `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts brief criterion 4: afterAll calls project.cleanup() restoring captured CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT; no existing expectation changed`.

## 7. Commands

Through `akrogon run-check` from your worktree; cite the `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-pool-parity -- bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts`

Run `bun install --frozen-lockfile --backend=copyfile` once before the test. Never `akrogon verify`, never the plain multi-file run (that is A's criterion proof).

## 8. Done-when, evidence and report

All tests in the file pass; `git show --stat HEAD` shows only `pool-parity.test.ts`; the commit carries the `Test-Change:` trailer; cite the check line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
