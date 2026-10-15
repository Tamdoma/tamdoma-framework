# Brief 5 — W2-U2 motion-runtime scratch move (plan D4b)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u5`

## 1. Goal

`motion-runtime-fixtures.js` writes Playwright traces into `kit/fixtures/motion-runtime/test-results/` — inside the committed checkout — when `verify-motion-coverage.js`/`verify-pitch-motion-coverage.js` run their `--self-test` lanes under `framework:verify:core`. Move the results root to `os.tmpdir()`. Plan decision **D4b**.

## 2. Acceptance criteria

1. `resultsDir` becomes a `mkdtempSync(join(tmpdir(), 'motion-runtime-results-'))` root (or equivalent per-run dir under `os.tmpdir()`); no write lands under `kit/fixtures/motion-runtime/` at runtime.
2. The `motion-runtime traces: <path>` console line still prints the resolved path so failures keep discoverable artifacts; the dir is removed on process exit unless that would break an existing kept-evidence consumer (check both verify-*.js callers — if either reads the dir after the run, keep it and print the path; report which).
3. `bun .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test` passes with a private `TMPDIR` and leaves nothing under `kit/fixtures/motion-runtime/`.
4. `bun .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test` passes the same way.
5. `.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'verify-motion-coverage'` goes green (the case exists in the file at your HEAD — do not edit the test file).

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` (`resultsDir` :86, trace stop :112, summary print :120)
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` (`--self-test` path, `runMotionRuntimeFixtures(kitDir)` call ~:63)
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js` (same seam)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Files this unit owns:
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js`

Interfaces kept: `runMotionRuntimeFixtures(kitDir): Promise<number>` signature; per-fixture trace naming; PASS/FAIL lines. Callers unchanged unless a caller reads `resultsDir` back — if so keep them reading via the printed path or a returned path (smallest change; report it).

Prerequisite that must land first: none.

## 5. Do-not

- Do not edit test files (isolation cases are A-owned).
- Do not move fixture HTML/JS assets — only the `test-results` output root.
- Do not delete the printed traces path line.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Move `resultsDir` to a per-run `mkdtempSync` under `os.tmpdir()`; keep `rmSync`+`mkdirSync` semantics for the fresh dir (mkdtemp is already fresh — the pre-clean can go).
2. Exit cleanup: register `process.on('exit')` or a finally in the caller seam so the root is removed after the printed summary, unless a caller needs it kept (verify both callers first).
3. Run both `--self-test` lanes under a private `TMPDIR`; confirm no `kit/fixtures/motion-runtime/test-results` appears and the printed path points into TMPDIR.
4. Run `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'verify-motion-coverage'` and paste the result.

Advisory size: 1 file (+ at most small caller touch), under ~30 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

Results root moved, both self-test lanes green, isolation case green; commit names the moved root and cleanup policy. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
