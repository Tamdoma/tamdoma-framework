# Merged notes: test-isolation

Sources: slots/test-isolation-A.md, -B.md, -C.md. Tags name the slots whose own notes hold the line.

## Agreed

- Bun 1.4.5 has no repo-side switch for isolation: bunfig `[test] isolate`, `parallel` and similar keys are ignored silently (A,B,C). `--parallel` implies `--isolate` (A,B,C). Inside a preload only `/proc/self/cmdline` shows the raw args (A,B,C). A run from a subfolder skips the root bunfig, so it gets no preload, and no option closes that today (A,B,C).
- An instruction line does not reach the seats. Default slot b runs codex, the repo has no AGENTS.md, and seats type raw `bun test` (A,B,C). Q1a is rejected (A,B,C).
- The only package.json `bun test` script without `--isolate` is `test:render-satellite`, which passes `--parallel=4`. No script needs a change (B,C).
- Q2 b: set `GIT_CEILING_DIRECTORIES` in the test preload to the real path of `os.tmpdir()` (A,B,C). It is proven against step-commit (1 case) and held-files (2 cases) with `TMPDIR` inside a repo (A,C). git-ops runs git through `execFileSync`, which inherits a preload env change. A default `Bun.spawnSync` child does not inherit it (A,C).
- Q2 c is rejected because an invalid gitfile changes git's message (A,B,C).
- Q3: keep the library's `process.on('exit')`. It is the only cleanup for the node and Playwright callers (A,B,C). Correct its comment (A,B,C). Move `emdash-build-site.test.ts` `red` (or both creates) inside cleanup scope (A,B,C).
- `finally` does not run when a bun test case times out. `afterAll` does (B,C).
- Q4 a: one standalone issue with one leaf, because the picks share the preload file (A,B,C).

## Disagreements

### D1 · Q1: re-exec under `--isolate` (A,B) or refuse a non-isolated multi-file run (C)

- Re-exec (A,B): the preload reads `/proc/self/cmdline` and, when no `--isolate`, `--no-isolate`, `--parallel*` or `--test-worker` is present, re-runs the same argv with `--isolate` and exits with the child's code. It must run before the preload's `mkdtemp` (B). B adds: find the `test` subcommand after leading bun flags (`bun --smol test`), pass `--no-orphans`, map a signal exit, and skip the re-exec without `/proc`. Probes: a 3-file order failure on head becomes 189 pass (A). The extra start costs about 6 ms (B).
- Refusal (C): a preload `beforeEach` remembers the first `Bun.main` and throws when a second file appears in the same context, printing `bun test --isolate <paths>`. About 6 lines. Detects the invariant itself, so single-file, `--isolate` and `--parallel` runs never trip it (C, probe P5). C rejects re-exec as a hidden nested runner that is Linux-only and guards the fragile part.
- Open: does the refusal break nested `bun test` callers (C names `rerun-named-failures.ts`, `parallel-selftest-exit.test.ts`, `spec-root-exit-probe.test.ts`, `fixture-dispose.test.ts`)? Does re-exec interact with those same callers or with run-check's timeout kill? A refused run costs one seat turn (B).
- C's extra question: `BUN_OPTIONS=--isolate` in the seat environment isolates every run with zero repo code (P3). It lives in akrogon's seat launch, outside this repo.

### D2 · Q3: fix callers with `using` or `try` (A,C) or drain roots in the preload's `afterAll` (B)

- Caller fix (A,C): C adds `[Symbol.dispose]: dispose` to the returned object and turns the two `emdash-build-site` creates into `using` lines. A moves the creates inside the `try`. The leaf lists every bun-test call site and fixes those that create outside a cleanup scope (A,C). The timeout residue stays (C).
- Preload drain (B): the preload exposes a `Set` on `globalThis[Symbol.for('tamdoma.test.cleanup')]` and drains it in its existing `afterAll`. The library registers each root's `dispose` there when present, and otherwise falls back to a module `afterAll` through `createRequire('bun:test')` under Bun. B's probes: a preload `afterAll` runs after the file's own `afterAll` and still runs after a module-top throw or a timeout. An `afterAll` registered inside `beforeAll` fires before the tests. A library-module `afterAll` fires before the file's `afterAll`.
- New fact (B, A-verified at worker-response.test.ts:502-515): `bootWithStaticBuild` creates a root in three tests and never disposes it, so every green run leaks three roots today. A caller-fix leaf must fix this site too.
- Open: is B's cleanup set the new shared cleanup primitive that signpost 3a's correction rules out? Does it add a second behaviour to the library (runner detection)?

### D3 · Q2 scope of the ceiling (B adds sites and handling)

- B lists 7 cases in 6 files: the three `.git` renames plus `posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts` and `repo-paths.test.ts`, which use plain non-git temp folders. A and C did not check these.
- B appends to any existing `GIT_CEILING_DIRECTORIES` and adds both the plain and real temp paths. A and C use a single assignment.
