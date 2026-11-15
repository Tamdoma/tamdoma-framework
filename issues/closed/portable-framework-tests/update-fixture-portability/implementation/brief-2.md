# Brief 2: run-fixtures.ts runner — TMPDIR run root, dead-pid sweep, SKIP counting

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u2`

## 1. Goal
Plan D3. The runner owns all fixture temp space under one per-run root, reports FixtureSkip-named errors as SKIP counted separately, and prints a pass/skip/fail summary.

## 2. Acceptance criteria
- `bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` passes all 5 tests (committed at HEAD; 4 new cases are red on the current runner).
- Behavior: `logDir`/`systemTmp` resolved before `process.env.TMPDIR` is set; sweep removes `factory-update-run-<pid>` dirs whose pid is dead (`process.kill(pid, 0)` throws `ESRCH`; other codes → alive; own pid and NaN names skipped); own root `factory-update-run-<process.pid>` created and `TMPDIR` set before the import loop; `finally` removes the root on pass and fail; `error.name === "FixtureSkip"` → `SKIP <file>: <message>` on stdout + skip count; other errors → existing FAIL path; summary line `P passed, S skipped, F failed` always printed; `N fixture file(s) failed: …` kept when failures exist; exit 1 iff failures exist; log written to `logPath` outside the root and its path printed.

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` whole file (~65 lines).
- `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — the committed test you must satisfy; note the scratch fixtures write `os.tmpdir()` to `OBSERVED_PATH` env and the test sets `TMPDIR=<host>` for the spawned runner.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/run-fixtures.ts`. Depends on nothing. No shared test resource. Runner must stay import-free of project modules (proof test copies it alone) — the skip name `"FixtureSkip"` is a local const literal twin.

Implementation shape (already validated):
- Top: `const RUN_ROOT_PREFIX = "factory-update-run-"; const FIXTURE_SKIP_NAME = "FixtureSkip";`
- After `files`/`stamp`: `const logDir = path.join(tmpdir(), "factory-update-tests"); const systemTmp = tmpdir();` then sweep loop over `readdirSync(systemTmp)`, then `const runRoot = path.join(systemTmp, RUN_ROOT_PREFIX + String(process.pid)); mkdirSync(runRoot, {recursive:true}); process.env.TMPDIR = runRoot;`
- Loop wrapped in try/finally: `finally { insideFixture = false; rmSync(runRoot, {recursive:true, force:true}); }`
- Catch: `if (error instanceof Error && error.name === FIXTURE_SKIP_NAME) { skips.push(file); process.stdout.write("SKIP " + file + ": " + error.message + NL); }` else existing FAIL.
- After loop: `process.stdout.write(passed + " passed, " + skips.length + " skipped, " + failures.length + " failed" + NL);` then existing `failures.length > 0` block; then log write + `log:` line + exit.
- Track `passed` count; keep `insideFixture` logic.
- Header comment updated: temp-space ownership, SKIP semantics, `nothing configured runs a fixture alone`.

## 5. Do-not, reasons and exceptions
- Do not add signal handlers — fixtures block in `spawnSync`, a handler cannot act; the start sweep covers signals (design Q3). Exception: none.
- Do not use `process.kill(0, sig)` — kills the whole process group (learned lesson). Signal only the parsed pid.
- Do not change the glob, the stream-wrap tee, the process.exit shim, or the `N fixture file(s) failed` line — the existing test pins them.
- Do not edit test files or any fixture — red planned test = mismatch to A.
- Do not run `bun run test:factory-update` — A owns the suite run.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: no signal handlers, no kill(0), locked runner semantics kept, no test edits, only the named commands.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Rewrite `run-fixtures.ts` per section 4.
3. Run section-7 commands; all green.

Advisory size: 1 file, ~8 turns.

## 7. Commands
```
bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts
tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/admin-factory-update/test/run-fixtures.ts
```
Keep each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
Both commands green; commit `run-fixtures.ts` alone (no Test-Change trailer needed — run-fixtures.ts is the runner script, not a test spec).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
