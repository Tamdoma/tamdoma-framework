# Slot B Notes: test-isolation (blind)

Date: 2026-12-02
Scope: Q1–Q4 from `forks/test-isolation.md` (`## Question`, `### Carries`), evaluated against `INTAKE.md` (#997, #974, #988, #984, #987), `forks/signposts.md` (`## Taken`, `## Needs` correction), live repo surfaces, and scratch-directory probes on Bun 1.4.5.

---

## Q1 · Where does isolation for ad-hoc multi-file `bun test` runs live (#997, #974, #988)?

### Pick, reason, and cost

- **Pick: c** — Make `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (loaded by `bunfig.toml` `[test] preload`) transparently re-exec any `bun test` invocation started at the repo root that omits `--isolate` (and omits `--no-isolate`, `--parallel`, and `--test-worker`), passing `--isolate --no-orphans` and all original CLI arguments, before creating the sandbox temp root. Add no `package.json` `test` script, no doc rule, and no refusal gate.
- **Reason (systems thinking & operator carries):**
  - The root cause is not excessive framework code; it is Bun 1.4.5's default test-runner behavior (sharing one JS global, module registry, `process.env`, and `process.cwd()` across files when `--isolate` is omitted) combined with Bun 1.4.5 silently ignoring `[test] isolate = true` in `bunfig.toml`. Rewriting 35–44 hook test files and `fixture-ctx.ts` plus every module cache would add large churn while leaving the shared-process failure mode open to the next file that touches env, globals, or cwd.
  - Option (c) closes the reinforcing failure loop (ad-hoc `bun test` -> order-dependent red -> akrogon retry repeats same command/order -> false base red or debugging detour) at the single existing runner boundary (`spec-sandbox-preload.ts`, ~12 lines). It works uniformly across every harness in `akrogon config` (`pi` for slot A/consultant, `codex` for slot B, `claude`, `agy`, and humans) without needing any seat to remember a wrapper command.
  - `package.json` needs zero isolation fixes: every `bun test` script already passes `--isolate` except `test:render-satellite`, which passes `--parallel=4`, and Bun 1.4.5's `--parallel` already implies `--isolate` (isolating module state, globals, `process.env`, and `process.cwd()` even across multiple files on the same worker).
- **Cost:**
  - ~5–6 ms of extra startup latency on ad-hoc `bun test` runs that omit `--isolate` (measured 9.7 ms vs 3.9 ms on a single-test file); **0 ms** on all `package.json` scripts (every script passes `--isolate` or `--parallel`, so re-exec never fires).
  - Minor cosmetic duplication on stdout/stderr when re-exec triggers: Bun prints its version banner (`bun test v1.4.5 ...`) to stdout and the first matched file header (`<file>:`) to stderr before loading the preload, so those two lines print twice on un-isolated ad-hoc invocations (and once when `--isolate` or `--parallel` is already passed).
  - Relies on Linux `/proc/self/cmdline` (already used in this repo, e.g. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts`), because Bun strips CLI flags and extra file arguments from `Bun.argv` / `process.argv` inside a `bun test` preload.

### Rejected options

- **a (new `package.json` `test` script + doc line):** Fails structurally across harnesses. `akrogon config` runs slot A/consultant on `pi` and slot B on `codex`, while the repo root only ships `CLAUDE.md` and `README.md` (no `AGENTS.md`); `codex` does not auto-load `CLAUDE.md`. Even where agent docs are loaded, advisory rules are a leaky balancing loop — any seat or subagent typing `bun test <a.test.ts> <b.test.ts>` directly (matching `akrogon config` `toolkits: bun:test` muscle memory) hits the same order-dependent red and triggers akrogon's identical-command retry loop. It also adds a new wrapper script whose `bun run` flags (e.g. `--silent`, `--cwd`, `--bun`) collide with `bun test` flags unless `--` is used.
- **b (a + preload refusal gate):** Violates the operator's directive and `forks/signposts.md` `## Taken` (stop adding checks that block valid work). It adds three surfaces (script + doc line + refusal) to achieve *less* than (c)'s single surface. Worse, because `bun test <single-arg>` treats positional arguments as substring/directory filters (verified: `bun test a.test.ts` matched both `a.test.ts` and `cwd-a.test.ts`), a refusal gate cannot safely whitelist single-argument invocations — it must fail every ad-hoc `bun test` without `--isolate`, wasting an agent turn on every forgotten flag instead of just running isolated.

### Evidence

- **operator** — `INTAKE.md` `## Source: operator 2026-12-02 message 2` & `forks/test-isolation.md` `### Carries` (2026-12-02): reduce code and complexity causing issues first; add code only when complexity is not the cause; look at reinforcing and balancing loops.
- **operator / autopilot signpost** — `forks/signposts.md` `## Taken` and `## Needs` correction (2026-12-02): every multi-file run is isolated; reject checks that block valid work.
- **practitioner (live repo inspection, 2026-12-02):**
  - `bunfig.toml`: loads `./.claude/hooks/tests/harness/spec-sandbox-preload.ts` under `[test] preload`.
  - `akrogon config` (`slots`): `a` uses `pi`, `b` uses `codex`, `consultant` uses `pi`; repo root has only `CLAUDE.md` and `README.md`.
  - `package.json`: grep of all `bun test` scripts shows only `test:render-satellite` omits `--isolate`, and it passes `--parallel=4`.
  - `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: creates a sandbox temp root at module load and restores `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` in `beforeEach`/`afterEach` after module load.
- **practitioner (scratch probes on Bun 1.4.5, 2026-12-02):**
  - `bunfig.toml` `[test]` keys `isolate = true`, `parallel = true`, `parallel = 2`, `noIsolate = false`, `fileIsolation = true` are all silently ignored (`a.test.ts` leaked module counter, `process.env`, and `globalThis` into `b.test.ts`).
  - `bun test --isolate` isolates module registry, `globalThis`, `process.env`, and `process.cwd()` across files (even after file 1 `chdir`s into a deleted temp dir) within one PID.
  - `bun test --parallel=1` and `--parallel=2` both spawn workers with `--test-worker --isolate` in `/proc/self/cmdline` and isolate module state, `globalThis`, `process.env`, and `process.cwd()` across files on the same worker (`bun test --help` confirms `--parallel=<val>` implies `--isolate`).
  - Inside a `bun test` preload, `Bun.argv` and `process.argv` contain only `[bunPath, firstMatchedFile]` — all CLI flags and other file arguments are absent. `/proc/self/cmdline` preserves the exact original argv (`["bun","test","a.test.ts","b.test.ts"]`, or `["/usr/bin/bun","test","--test-worker","--isolate",...]`).
  - `bun test a.test.ts` matched two files (`a.test.ts` and `cwd-a.test.ts`) because positional args are substring filters.
  - Preload re-exec via `Bun.spawnSync([...cmd.slice(0, testIdx + 1), '--isolate', '--no-orphans', ...cmd.slice(testIdx + 1)], { stdin: 'inherit', stdout: 'inherit', stderr: 'inherit', env: { ...process.env, __GUARD: '1' } })` + `process.exit(...)` passed isolated multi-file runs, preserved failing exit codes (`rc=1`), passed `-t` filters verbatim, did not fire on `bun test --help`, and measured 9.7 ms vs 3.9 ms on a 1-test file.
  - Running `bun test` from a nested subdirectory did not load root `bunfig.toml` (Bun reads `bunfig.toml` from cwd).

### Pitfalls and what removes each

1. **False positive on `bun --preload <preload> script.ts test` or missed `bun --smol test ...`:** A naive `cmdline[1] === 'test'` misses `bun --smol test ...` (observed in probe), while naive `cmdline.includes('test')` would misclassify a plain `bun --preload` script whose argument happens to be `"test"`.
   - *Removal:* Parse leading Bun flags before the subcommand to locate `testIdx` (skipping global flags and known value-taking flags like `--preload`/`-r`/`--cwd`/`--config`/`-c`/`--env-file`), and require `cmdline[testIdx] === 'test'`.
2. **Parent creating temp sandbox dir before re-exec (leaking `tamdoma-hooks-spec-*`):** Because `process.exit()` in `bun test` does not run `afterAll` or `process.on('exit')`, calling `fs.mkdtempSync` before re-exec leaks a temp dir on every ad-hoc run.
   - *Removal:* Place the re-exec guard at the very top of `spec-sandbox-preload.ts`, before `fs.mkdtempSync` and before any hook registration.
3. **Infinite re-exec loop or breaking explicit `--no-isolate`:**
   - *Removal:* Skip re-exec when `cmdline` already contains `--isolate`, `--no-isolate`, `--test-worker`, `--parallel`, or `--parallel=*`, AND set a recursion-guard env var (e.g. `TAMDOMA_BUN_ISOLATE_REEXEC=1`) in the spawned child's env.
4. **Orphaned child process or lost signal exit status when parent is terminated:**
   - *Removal:* Inject `--no-orphans` alongside `--isolate` (verified supported on Bun 1.4.5: kills child when parent dies), and if `res.signalCode` is non-null, re-signal self or exit with `128 + signalNumber` rather than defaulting to `1`.
5. **Non-Linux hosts without `/proc/self/cmdline`:**
   - *Removal:* Wrap `fs.readFileSync('/proc/self/cmdline')` in `try/catch`; if unavailable, do not crash preload (skip re-exec gracefully).
6. **Tests invoked from a subdirectory (`cd sub && bun test ...`):** Bun does not walk up for `bunfig.toml`, so neither the preload nor spec sandboxing runs.
   - *Removal:* Out of scope for preload (already true of `spec-sandbox-preload.ts` today); seats run from worktree root. If ever needed later, native Bun `[test] isolate = true` in a future Bun release will supersede the re-exec block completely.

### Questions the fork does not ask

- Should the leaf add a lightweight check or note to delete the re-exec block if a future Bun upgrade adds native `[test] isolate = true` in `bunfig.toml`?
- Does any CI parser or script parse ad-hoc `bun test` stdout/stderr strictly enough to break on the duplicated `bun test v1.4.5` banner line when `--isolate` is omitted? (All `package.json` scripts already pass `--isolate` or `--parallel`, so none trigger re-exec.)

---

## Q2 · Where does the git ceiling for git-negative fixtures live (#984)?

### Pick, reason, and cost

- **Pick: b** — Set `GIT_CEILING_DIRECTORIES` once in `.claude/hooks/tests/harness/spec-sandbox-preload.ts` to include `os.tmpdir()` (and `fs.realpathSync(os.tmpdir())` if it differs, colon-appending to any pre-existing `GIT_CEILING_DIRECTORIES` with `path.delimiter`).
- **Reason (systems thinking & operator carries):**
  - Live codebase inspection reveals **7 live git-negative test cases across 6 files** under `.claude/hooks/tests/` that all break when `TMPDIR` sits inside a Git worktree — not just `step-commit.test.ts`:
    1. `.claude/hooks/tests/step-commit.test.ts` (`forced git failure (.git removed)`) — renames `.git` to `.git.bak`, asserts `not a git repository`.
    2. `.claude/hooks/tests/held-files.test.ts` (`C1: an unproven-root enumeration failure lists the root...` and `C1: enumeration failure retains every root...`) — two tests renaming `.git` to `.git.bak`, asserting `git-failure`.
    3. `.claude/hooks/tests/posttool-skill.test.ts` (`normal completion closes the window`) — non-git temp root expecting `[step-commit] git .* failed exit` (this is the renamed second failure from #984's lesson history, still live!).
    4. `.claude/hooks/tests/run-with-root-state-guard.test.ts` (`a non-git cwd fails before the child runs naming the git status command`) — plain non-git temp dir under `os.tmpdir()`, asserts `not a git repository`.
    5. `.claude/hooks/tests/run-with-checkout-guard.test.ts` (`a failed git read on the checkout fails the run naming the git command and its error`) — plain non-git temp dir under `os.tmpdir()`, asserts status 1 and `repository`.
    6. `.claude/hooks/tests/repo-paths.test.ts` (`env naming a non-git dir returns it verbatim`) — plain non-git temp dir under `os.tmpdir()`.
  - The cause is not framework complexity, but Git's upward directory discovery walking past `os.tmpdir()` into an enclosing worktree. A ~4-line `GIT_CEILING_DIRECTORIES` setting in `spec-sandbox-preload.ts` fixes all 7 live tests and every future git-negative fixture under `os.tmpdir()` in one place, without touching production code (`.claude/hooks/infrastructure/git-ops.ts`) or duplicating env plumbing across test files.
- **Cost:**
  - ~4 lines in `spec-sandbox-preload.ts`.
  - Zero runtime overhead; zero effect on legitimate git repos created inside `os.tmpdir()` (Git finds `<tmp>/fixture/.git` before climbing to `os.tmpdir()`) and zero effect on Git commands run inside the framework checkout itself (unless `TMPDIR` were literally set to the repo root itself rather than a subdirectory like `<repo>/.tmp`).

### Rejected options

- **a (in the one `step-commit.test.ts` fixture):** Incomplete by 6 live tests across 5 other files (`held-files.test.ts`, `posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`, `repo-paths.test.ts`). Running `hooks:selftest` with `TMPDIR` inside a worktree would still fail 6 tests immediately.
- **c (per fixture, replacing `.git` rename with an invalid gitfile):** Empirically broken and structurally inapplicable:
  - In a real `git` probe, writing `gitdir: /nonexistent-invalid-gitdir` to `.git` makes `git status` emit `fatal: gitfile does not point to a valid repository: ...`, which **fails** `step-commit.test.ts`'s assertion `failureLine.includes('not a git repository')`!
  - Four of the 7 exposed tests (`posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`, `repo-paths.test.ts`) test genuinely plain non-git temp directories with no `.git` at all, so replacing a `.git` rename does not even apply to them.

### Evidence

- **practitioner (live repo inspection, 2026-12-02):**
  - `.claude/hooks/infrastructure/git-ops.ts`: `gitRun` spawns `git` via `execFileSync('git', args, { cwd: repoRoot(), ... })` inheriting `process.env`; no `GIT_CEILING_DIRECTORIES` exists anywhere under `.claude/hooks`.
  - Found 7 live git-negative test cases across 6 files: `step-commit.test.ts`, `held-files.test.ts` (2 tests), `posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`, and `repo-paths.test.ts`.
- **practitioner (scratch probes with real `git`, 2026-12-02):**
  - With `TMPDIR` at `<repo>/.my-tmp` and fixture at `<repo>/.my-tmp/fix-1`:
    - `.git` present + `GIT_CEILING_DIRECTORIES=<repo>/.my-tmp`: `git status --porcelain` exits `0` (`?? f.txt`) — positive git fixtures unaffected.
    - `.git` renamed to `.git.bak`, no ceiling: `git status --porcelain` exits `0` (`?? .my-tmp/`) — reproduces #984 exactly.
    - `.git` renamed to `.git.bak` + `GIT_CEILING_DIRECTORIES=<repo>/.my-tmp`: exits `128`, stderr `fatal: not a git repository (or any of the parent directories): .git`.
    - Deeply nested non-git subdir `<repo>/.my-tmp/nested/deep` + same ceiling: exits `128`, `not a git repository`.
    - Colon-separated list `/nonexistent:<repo>/.my-tmp`: exits `128`, `not a git repository`.
    - `git status` at `<repo>` itself with `GIT_CEILING_DIRECTORIES=<repo>/.my-tmp`: exits `0` — checkout git commands unaffected.
    - Symlinked `TMPDIR` pointing to `<repo>/.my-tmp`: both symlink path and realpath ceilings produced exit `128` (`not a git repository`).
    - Invalid `.git` gitfile (`gitdir: /nonexistent-invalid-gitdir`), no ceiling: exits `128`, stderr `fatal: gitfile does not point to a valid repository: ...` (does NOT contain `not a git repository`).

### Pitfalls and what removes each

1. **Symlinked `os.tmpdir()` (e.g. symlinked `/tmp` or custom `TMPDIR`) or trailing slash mismatch:** Git compares normalized physical/logical parent directories against `GIT_CEILING_DIRECTORIES`.
   - *Removal:* Normalize `os.tmpdir()` with `path.resolve`, also add `fs.realpathSync(os.tmpdir())` (inside `try/catch`) if different, and deduplicate entries.
2. **Clobbering a caller-supplied `GIT_CEILING_DIRECTORIES`:**
   - *Removal:* Split existing `process.env.GIT_CEILING_DIRECTORIES` on `path.delimiter`, append missing ceiling paths, and rejoin with `path.delimiter`.
3. **Setting `TMPDIR` to the repo root itself (not a subdirectory like `<repo>/.tmp`):** If `GIT_CEILING_DIRECTORIES` equals `<repo>`, then `git` run inside `<repo>/.claude/hooks` would stop before `<repo>/.git` (`git` at `<repo>` itself still works, as probed).
   - *Removal:* Document in a 1-line comment that `TMPDIR` inside a worktree must be a dedicated scratch subdir (e.g. `<repo>/.tmp`), not the repo root itself; `spec-sandbox-preload.ts` could optionally skip adding `os.tmpdir()` only if `os.tmpdir()` equals the checkout root, or better yet keep the 4 lines simple and test with `<repo>/.tmp` as in #984.
4. **Tests that construct a clean `env` object without spreading `process.env`:** If a test spawns `git` with a hand-built minimal env, it won't inherit `GIT_CEILING_DIRECTORIES`.
   - *Removal:* Audited all 6 files above — every one spreads `process.env` or calls `git-ops.ts` in-process (inheriting `process.env`).
5. **Non-`bun test` runners (e.g. standalone `bun <script>.ts` or `node run.js` scripts):** They do not load `bunfig.toml`'s `[test] preload`.
   - *Removal:* Verified no standalone `node`/`bun` script runs git-negative assertions under `os.tmpdir()` (`createFixtureRoot` already calls `assertOutsideGitRepo(root)` to reject a `TMPDIR` inside a git repo).

### Questions the fork does not ask

- Notice `createFixtureRoot` (`fixture-install/index.mjs`) has `assertOutsideGitRepo(root)` which *throws* whenever `TMPDIR` is inside a git repo, whereas `hooks:selftest` tests are meant to tolerate `TMPDIR` inside a worktree (as happened in #984 when `/tmp` ran out of inodes). Should `createFixtureRoot` stay strict (so `bun install` never lands inside a worktree), while `GIT_CEILING_DIRECTORIES` keeps `hooks:selftest` green? Yes — keeping `assertOutsideGitRepo` for install trees and setting `GIT_CEILING_DIRECTORIES` for test git discovery are complementary, not contradictory.

---

## Q3 · How do `createFixtureRoot` roots stop leaking under `bun test` (#987)?

### Pick, reason, and cost

- **Pick: proposed refinement of b (preload-hooked `afterAll` with standalone `bun:test` and `process.on('exit')` fallbacks) + minor caller fix in `emdash-build-site.test.ts`** —
  1. In `spec-sandbox-preload.ts`, expose a `Set<() => void>` on `globalThis[Symbol.for('tamdoma.test.cleanup')]` and drain it inside the preload's **existing** `afterAll` (which already runs for every `bun test` file at the repo root).
  2. In `.claude/skills/_shared/libraries/fixture-install/index.mjs`, register each root's `dispose` into that `Set` when present (removing it on manual `dispose()`). If the preload set is absent and running under Bun (`typeof Bun !== 'undefined'`), fall back to a single module-top `createRequire(import.meta.url)('bun:test').afterAll` draining a module-local `Set`; always keep `process.on('exit', dispose)` for plain `bun`, `node`, and Playwright callers, and update the comment to state the real lifecycle accurately.
  3. In `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`, move `const red = createFixtureRoot(...)` inside the `try` block (after `green`) so `green` is still disposed eagerly on failure rather than waiting for file end.

- **Reason (systems thinking, live audit, and empirical Bun 1.4.5 probes):**
  - Live audit of all 30 files referencing `fixture-install/index.mjs` found not only the `emdash-build-site.test.ts` pre-`try` gap from #987, but a **live deterministic leak on every green run today**: `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`'s `bootWithStaticBuild()` calls `createFixtureRoot(...)` in 3 tests and **never calls `scratchFx.dispose()` anywhere**, relying on the dead `process.on('exit', dispose)` safety net!
  - Furthermore, empirical probing on Bun 1.4.5 uncovered **four decisive runtime facts** that invalidate both option (a) and a naive implementation of option (b):
    1. **`finally` does NOT run when a `bun test` case times out** (probed!). The 4 slow EmDash/wrangler test files (`local-dev.test.ts`, `local-dev-deadline.test.ts`, `local-dev-replace.test.ts`, `emdash-build-site.test.ts`, 300s–600s timeouts) rely solely on `finally` — every timeout leaks a full `bun install` tree unless `afterAll` backs them up.
    2. **Calling `afterAll(dispose)` inside `createFixtureRoot()` breaks `beforeAll()` callers** (probed!). In Bun 1.4.5, an `afterAll` registered inside `beforeAll()` executes immediately when `beforeAll()` finishes — **before the first `test()` runs**, deleting the fixture out from under the suite!
    3. **Module-level `afterAll` inside `fixture-install/index.mjs` runs FIFO — BEFORE the test file's own `afterAll`** (probed!). In `worker-response.test.ts`, `media-range.test.ts`, and `upload-review-rejection.test.ts`, `import { createFixtureRoot }` runs before the file registers `afterAll(async () => { await mf.dispose(); ... })`. Under FIFO ordering, a library-registered `afterAll` deletes `siteFx.root` while Miniflare/`workerd` is still running!
    4. **File/module-level `afterAll` is skipped on a module-top throw**, whereas **preload-level `afterAll` STILL RUNS** (probed!) — and **preload-level `afterAll` runs AFTER the test file's own `afterAll`** (`TEST -> FILE_AFTERALL -> PRELOAD_AFTERALL`, probed!).
  - Plugging `fixture-install/index.mjs`'s `dispose` into `spec-sandbox-preload.ts`'s existing `afterAll` via a 3-line `Symbol.for` set satisfies **all six cases at once** (manual `dispose()`, file `afterAll` ordering before deletion, `beforeAll` creation, unclosed roots like `worker-response.test.ts`'s `bootWithStaticBuild`, test timeouts, AND module-top throws), while keeping `fixture-install/index.mjs` 100% compatible with plain `bun`, Node `run.js` scripts, and Playwright `e2e.spec.ts` specs.
  - Respects `forks/signposts.md` `## Needs` correction (no 4th shared fixture/temp/cleanup primitive): we do not add a new fixture helper; `spec-sandbox-preload.ts` already owns `bun test` teardown and `fixture-install/index.mjs` already owns its own `dispose` safety net.
- **Cost:**
  - ~6 lines in `spec-sandbox-preload.ts` + ~12 lines in `fixture-install/index.mjs` + 1-line `try` boundary move in `emdash-build-site.test.ts` + a `bun test` regression case in `fixture-install.test.ts`.
  - One tiny, well-scoped `Symbol.for('tamdoma.test.cleanup')` contract between the preload and `fixture-install/index.mjs`.

### Rejected options

- **a (keep exit handler, fix comment, patch callers):** Leaves live leaks untouched:
  - Fails on every `bun test` timeout (`finally` never executes on timeout in Bun 1.4.5).
  - Misses the live 3-root-per-run leak in `worker-response.test.ts` (`bootWithStaticBuild`) unless every caller is audited and manually wired — and still leaves every future caller exposed whenever it forgets `afterAll` or throws at module top.
  - Keeps `fixture-install/index.mjs`'s safety net broken for its primary test runner (`bun test`) while asking 15+ test files to duplicate cleanup discipline.
- **naive b (calling `afterAll(dispose)` directly inside `createFixtureRoot` or only at module top of `fixture-install/index.mjs`):**
  - Per-call `afterAll(dispose)` breaks any `beforeAll` caller by disposing before the first `test()` runs (probed!).
  - Module-top `afterAll` alone runs FIFO *before* the test file's own `afterAll`, racing with Miniflare/server shutdown in `worker-response.test.ts`, `media-range.test.ts`, and `upload-review-rejection.test.ts`, and still leaks on module-top throws (probed!).
  - Using module-top `afterAll` only as the *no-preload fallback* behind the preload `afterAll` eliminates all three bugs for repo runs while preserving standalone `bun test` safety.

### Evidence

- **practitioner (live repo audit of all 30 files importing `fixture-install/index.mjs`, 2026-12-02):**
  - Mix of runtimes: 15 `bun:test` files, 2 Playwright `e2e.spec.ts` files (Node), 11 plain `node`/`bun` `run.js`/`run-e2e.mjs`/`live-probe.ts`/`live-worker-proof.ts` scripts, plus 2 meta-tests passing `FIXTURE_INSTALL_HELPER`.
  - `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`: `bootWithStaticBuild()` calls `createFixtureRoot` for 3 tests and never calls `dispose()`; file `afterAll` disposes `extraBoots` and `mf` before `siteFx.dispose()`, and lines above `afterAll` explicitly note Bun drops module-scope throws before running hooks.
  - `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`: creates `green` and `red` before `try { ... } finally { green.dispose(); red.dispose(); }`.
  - `.claude/hooks/tests/fixture-install.test.ts`: tests `process.on('exit')` cleanup using plain `spawnSync('bun', [script])` (not `bun test`).
- **practitioner (scratch probes on Bun 1.4.5 and Node 26.13.1, 2026-12-02):**
  - `afterAll` called inside `beforeAll()` ran immediately after `beforeAll()` — **before** `t1` and `t2`.
  - `afterAll` registered at module import of a library ran **FIFO** (`1_LIB_AFTERALL` -> `2_FILE_AFTERALL`), before the test file's own `afterAll`.
  - `afterAll` registered in `bunfig.toml` preload ran **after** the test file's own `afterAll` (`TEST` -> `FILE_AFTERALL` -> `PRELOAD_AFTERALL`).
  - On a test timeout (`200ms`), `finally` never ran, while `afterAll` (both module-level and preload-level) **did** run and disposed the root.
  - On a module-top throw in a test file, file/module-level `afterAll` did **not** run, while preload-level `afterAll` **did** run and disposed the root.
  - Plain `bun` and `node` probes confirmed `typeof Bun === 'undefined'` / `try { createRequire(import.meta.url)('bun:test') } catch {}` falls back cleanly to `process.on('exit', dispose)` with zero errors.
  - Full end-to-end probe of the `Symbol.for('tamdoma.test.cleanup')` preload hook passed all 6 scenarios (`manual.dispose()`, `FILE_AFTERALL` before `top`/`beforeAll`/`unclosed-in-test`, module-top throw, and test timeout).

### Pitfalls and what removes each

1. **Breaking `node` or Playwright callers with a static `bun:test` import:**
   - *Removal:* Never statically import `bun:test` in `fixture-install/index.mjs`. Check `globalThis[Symbol.for('tamdoma.test.cleanup')]` first (plain JS, zero runtime dependency); only in the no-preload Bun fallback, guard with `typeof Bun !== 'undefined'` and `try { createRequire(import.meta.url)('bun:test').afterAll(...) } catch {}`.
2. **One throwing disposer skipping later disposers in the preload `afterAll` loop:**
   - *Removal:* Wrap each callback invocation in `try/finally` (or collect errors and continue) inside the preload `afterAll` drain loop so every remaining root is still removed.
3. **Double disposal or retaining references after early `fx.dispose()`:**
   - *Removal:* Keep `dispose()` idempotent (`if (disposed) return; disposed = true;`), remove `dispose` from both `process.off('exit', dispose)` and `cleanups.delete(dispose)` immediately when called.
4. **`fixture-install.test.ts` testing only plain `bun` exit cleanup:**
   - *Removal:* Keep the existing plain-`bun` exit test (verifies the Node/plain-Bun fallback) and add `bun test` subprocess tests covering a failing/timing-out test and a module-top throw (verifying the `bun test` path).

### Questions the fork does not ask

- Should `worker-response.test.ts`'s `bootWithStaticBuild()` also explicitly dispose its `scratchFx` in `afterAll` (or stay covered by `createFixtureRoot`'s automatic cleanup)? Leaving `createFixtureRoot` to clean it up after `extraBoots` dispose in file `afterAll` works automatically with zero extra code in `worker-response.test.ts` — and proves the fix on a live leak!
- Does `.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts` (mentioned in `INTAKE.md` `#987`) run under plain `bun` or `bun test`? Its filename is not `*.test.ts` and it has a top-level `main()`, so it runs under plain `bun` where `beforeExit` works; no change needed.

---

## Q4 · One leaf or several?

### Pick, reason, and cost

- **Pick: a** — One standalone issue with one leaf holding all three outcomes (Q1c + Q2b + Q3b+).
- **Reason (systems thinking & file coupling):**
  - All three outcomes edit the exact same 37-line file: `.claude/hooks/tests/harness/spec-sandbox-preload.ts`.
  - Worse than mere textual conflict, their execution order inside `spec-sandbox-preload.ts` is **semantically coupled**: Q1's re-exec check MUST execute first (before Q2 mutates `GIT_CEILING_DIRECTORIES`, before `fs.mkdtempSync` allocates the sandbox spec root, and before Q3 registers the preload cleanup `afterAll`). Reviewing and testing all three in one diff verifies that ordering invariant directly.
  - Total production change is ~30 lines across two files (`spec-sandbox-preload.ts` and `fixture-install/index.mjs`), plus a 1-line `try` boundary move in `emdash-build-site.test.ts` and focused regression tests. Splitting ~30 lines across 3 parallel leaves adds 3x planning, 3x review, guaranteed merge conflicts + rebases on `spec-sandbox-preload.ts`, and 3 full `framework:verify` merge runs.
- **Cost:**
  - If one of the three outcomes hits a review finding or verify failure, it briefly holds the other two until fixed in the same check/repair loop. Given the small surface (~30 production lines) and already-probed Bun 1.4.5 semantics, that coupling risk is much smaller than the guaranteed conflict and 3x verification cost of splitting.

### Rejected options

- **b (three parallel leaves):** Guaranteed merge conflicts on `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (at minimum Q1 + Q2, and all three under Q3b+), forcing serialized rebases that eliminate the claimed parallelism while tripling lifecycle cost and `framework:verify` runtime.

### Evidence

- **practitioner (live repo inspection, 2026-12-02):**
  - `.claude/hooks/tests/harness/spec-sandbox-preload.ts` is 37 lines and is the primary edit target for Q1 (re-exec), Q2 (`GIT_CEILING_DIRECTORIES`), and Q3 (`Symbol.for` cleanup set in existing `afterAll`).
  - `issues/config.yaml` and `package.json`: every merged leaf runs `framework:verify` (`framework:verify:cheap` + `framework:verify:core` across 7 parallel lanes + `hooks:selftest`), making 3 separate merges materially more expensive than 1.
- **operator** — `INTAKE.md` `## Source: operator 2026-12-02 message 2`: prefer simpler, more elegant system changes over fragmented overhead.

### Pitfalls and what removes each

1. **Scope creep into unrelated test-harness cleanup (e.g. rewriting 44 hook tests' module-top `CLAUDE_PROJECT_DIR` assignments or building a 4th fixture helper):**
   - *Removal:* Pin the leaf's done criteria tightly to the three measurable outcomes — (1) ad-hoc multi-file `bun test` without `--isolate` reproduces order-independent green across the #974/#988 patterns, (2) git-negative fixtures (including `step-commit.test.ts`, `held-files.test.ts`, `posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`) pass with `TMPDIR` inside a git worktree subdir, and (3) `createFixtureRoot` disposes under `bun test` on normal exit, failure, timeout, and module-top throw without breaking Node/Playwright/plain-Bun callers.
2. **Test probes opening visible windows or polluting the checkout:**
   - *Removal:* Carry the operator constraint from `forks/test-isolation.md` `### Carries` into the leaf plan: all verification probes run headless in the background under temp scratch dirs outside the checkout.

### Questions the fork does not ask

- Should the leaf close all five intake reports (#997, #974, #988, #984, #987) together on merge, and verify that the original #988 repro (`bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` in both orders) and a `TMPDIR=<worktree>/.tmp` run of `step-commit.test.ts` + `held-files.test.ts` are part of the leaf's acceptance proof? (Yes — verifying both reported repros live gives end-to-end confirmation before closing all five issues.)
