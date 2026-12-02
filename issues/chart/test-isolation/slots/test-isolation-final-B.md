# Slot B Final-Shape Check: test-isolation

Date: 2026-12-02
Checked: `slots/test-isolation-final.md` against live code and scratch probes on Bun 1.4.5.

Two defects found:

## 1. Q1: `indexOf('test')` corrupts plain `bun --preload` runs that pass `'test'` as a script argument

- **Line in `test-isolation-final.md` (`## Q1`):** `Keep it small: indexOf('test'), no flag parser, no recursion env var (the child carries --isolate) [corr C].`
- **Live code:** `.claude/hooks/tests/harness/spec-sandbox-preload.ts` explicitly supports plain `bun --preload` runs (exercised by `.claude/hooks/tests/temp-project-root.test.ts`, `.claude/hooks/tests/verification-gates.test.ts`, and `.claude/hooks/tests/gate-input-sources.test.ts`).
- **Probe (2026-12-02, scratch folder, Bun 1.4.5):** Running `bun --preload ./reexec.ts script.ts test` matched `cmd.indexOf('test') === 4`, re-execed `["bun","--preload","./reexec.ts","script.ts","test","--isolate","--no-orphans"]`, and delivered `SCRIPT_ARGS=["test","--isolate","--no-orphans"]` to `script.ts`.
- **Fix (no flag parser needed):** Skip re-exec when `cmd.includes('--preload') || cmd.includes('-r')` (or require `cmd[1] === 'test'`). Outer `bun test` invocations loading `bunfig.toml` carry neither `--preload` nor `-r` (and `--parallel` workers already carry `--test-worker` and `--isolate`).

## 2. Q3: Missing module-top cleanup gap in `worker-response.test.ts` (before its `try`)

- **Lines in `test-isolation-final.md` (`## Q3`):** `Callers, every bun-test call site outside a cleanup scope ... 1. worker-response.test.ts bootWithStaticBuild: the root is never disposed, so 3 roots leak on every green run.`
- **Live code (`.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`):**
  - Module-top `siteFx = createFixtureRoot(...)` runs at line 11, while its `try { mf = await bootWorker(SITE); ... } catch { control.stop(true); siteFx.dispose(); throw error; }` does not begin until line 281.
  - Between line 11 and line 281, module evaluation runs `requireFromSite("miniflare")` (line 20), a top-level `await import(...)` of `csp.ts` (line 30), `buildEmDashCsp(...)` (line 33), and `Bun.serve(...)` (line 59). A throw in any of these skips `afterAll` under Bun and leaks `siteFx` (and `control` if after line 59) — the exact module-scope-throw leak noted in the file's own comment at line 285.
  - (Smaller sibling: `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` runs sync `requireFromFixture("miniflare")` at lines 19–20 between `createFixtureRoot` at line 11 and its `try` at line 81; no top-level `await` there, unlike `worker-response.test.ts`.)
- **Fix:** Extend `worker-response.test.ts`'s `try/catch` (or wrap lines 19–86) to cover the top-level `await import` and `Bun.serve` between `siteFx` creation and `bootWorker`, in addition to disposing `scratchFx` in `bootWithStaticBuild`.
