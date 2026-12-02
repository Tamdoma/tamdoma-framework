# Slot B Rebuttal: test-isolation

Date: 2026-12-02
Scope: Disagreements D1, D2, and D3 from `slots/test-isolation-merged.md` (`## Disagreements`). Agreed points are not restated.

---

## D1 · Q1: re-exec under `--isolate` (A, B) vs refuse in `beforeEach` (C)

### Position now: **Kept** (re-exec under `--isolate --no-orphans` in `spec-sandbox-preload.ts`)

- **Why:** Re-exec eliminates the failure loop completely instead of converting a silent leak into a failing turn. Under the operator's rule, the root cause is Bun 1.4.5's missing config default (not excess framework complexity), so ~12 lines at the single runner boundary are warranted. Under signpost 2a, refusing a plain `bun test f1 f2` command still blocks valid developer/seat intent (running two test files) and forces a second turn, whereas re-exec executes that exact valid intent safely on the first try.
- **Settling the open nested-caller and timeout-kill lines (inspected & probed 2026-12-02):**
  - `.claude/hooks/scripts/rerun-named-failures.ts`: runs `spawnSync('bun', ['run', scriptName, ...])`. Every `framework:verify` `bun test` script already passes `--isolate` or `--parallel=N` -> **neither re-exec nor refusal triggers.**
  - `.claude/hooks/tests/parallel-selftest-exit.test.ts`: spawns `bun test` with `hooks:selftest` flags (`--isolate --parallel=8`) inside `cwd: scratch` (no root `bunfig.toml`) -> **neither triggers.**
  - `.claude/hooks/tests/spec-root-exit-probe.test.ts`: solo-file run at repo root (`bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts`). With re-exec placed *before* `mkdtempSync`, the parent creates 0 `tamdoma-hooks-spec-*` dirs and the child removes its own root in `afterAll` on both green and `SPEC_ROOT_EXIT_PROBE=fail` red runs -> **works cleanly under both.**
  - `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`: every child `bun test` passes `--isolate` explicitly -> **neither triggers.**
  - `.claude/skills/admin-satellite-discard/test/late-case.test.ts` (discovered via `no-test-respawn.test.ts`): spawns `spawnSync(process.execPath, ['test', '--timeout=1000', '--reporter=junit', '--reporter-outfile=...', FIXTURE_FILE], { cwd: REPO })` without `--isolate`. Probed re-exec on this exact pattern: exit `1` and valid JUnit XML with both `TimeoutError` and passing `<testcase>` entries -> **works cleanly under both.**
  - `run-check` timeout kill (`SIGTERM` to parent): probed sending `SIGTERM` solely to the parent PID while a re-execed child hung in a 30 s test. With `--no-orphans` passed on re-exec, `child_still_alive=False` -> **no zombie or orphan stall.**
- **Note on C's `BUN_OPTIONS=--isolate` question:** Independently verified on Bun 1.4.5 — `BUN_OPTIONS=--isolate` succeeded on `bun hello.ts`, `bun run hi`, `bun -e`, `bun --version`, `bun install --dry-run`, and isolated `bun test f1 f2` with zero repo code. That belongs in akrogon's seat launch (signpost 5) as a follow-up that can later remove the repo-side re-exec block; until it lands (and for non-akrogon local shells), preload re-exec closes the loop inside this repo.

### Strongest fact against the other side (C's `beforeEach` refusal)

Empirical scratch probes on Bun 1.4.5 (2026-12-02) proved that a `beforeEach` detector tracking `Bun.main` **fails to fire (`refused=False`) on three real leak shapes** because file 2 loads and executes module top and `beforeAll` before `beforeEach` ever runs, and `-t` skips file 1's `beforeEach` altogether:

1. **Module-top `uv_cwd` crash (#988 case 2 shape):** `f1-cwd.test.ts` `chdir`s into a temp dir and removes it in `afterAll`; `f2-modtop.test.ts` calls `process.cwd()` at module top. Result: `rc=1`, `refused=False` — crashes with raw `ENOENT: process.cwd failed ... uv_cwd` before `beforeEach` runs.
2. **`beforeAll` failure from leaked env (#974 shape, e.g. `held-files.test.ts`):** `f1-env.test.ts` sets env at module top; `f2-beforeall.test.ts` reads it in `beforeAll`. Result: `rc=1`, `refused=False` — fails with the misleading test error before `beforeEach` runs.
3. **Filtered run (`bun test -t only-f2 f1-env.test.ts f2-plain.test.ts`):** `f1-env.test.ts` still evaluates its module top and leaks env, but has 0 matching tests, so `beforeEach` first runs inside `f2-plain.test.ts` (`first = f2`). Result: `rc=1`, `refused=False` — silent leak, refusal never triggers.

Re-exec prevents all three before any test file is evaluated.

### What would change my mind

1. If akrogon lands `BUN_OPTIONS=--isolate` on seat launches immediately and the operator prefers zero repo code (accepting manual `--isolate` in local developer shells); or
2. A concrete caller or parser in this repo that breaks on the duplicated `bun test v1.4.5` banner line printed before re-exec (none of the 5 nested callers inspected above do).

---

## D2 · Q3: caller fix with `using` or `try` (A, C) vs preload `afterAll` drain (B)

### Position now: **Changed -> Caller fix (A/C)**, with plain `try/finally` / `try/catch` / file `afterAll` (and optional `[Symbol.dispose]: dispose`) rather than preload `afterAll` drain

- **Why:** Inspecting `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` and `.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` reversed my earlier position on three decisive grounds:
  1. **Hook-timeout history (hard constraint):** `fixture-dispose.test.ts` documents that removing `createFixtureRoot` folders in `afterAll` timed out Bun's 5 s hook deadline on 2026-10-29 and 2026-11-03, and `cache-response.test.ts` records a full 55,000-file `siteFx.dispose()` taking **163 s** on a loaded disk (requiring a 300,000 ms hook timeout). Draining leaked install trees inside `spec-sandbox-preload.ts`'s default-timeout `afterAll` either reintroduces that exact 5 s hook-timeout flake or forces a 300 s hook timeout on every test file in the repo.
  2. **Existing witness test breaks under a library `bun:test` fallback:** `fixture-dispose.test.ts` (`d-no-dispose`) spawns `bun test --isolate` in a scratch cwd (no preload) and **asserts `leftovers === 1`** when a test omits `f.dispose()`. Adding a standalone `createRequire('bun:test').afterAll` fallback inside `fixture-install/index.mjs` breaks that passing test.
  3. **Operator rule + signpost 3a correction:** A `globalThis[Symbol.for('tamdoma.test.cleanup')]` registry bridging `spec-sandbox-preload.ts` and `fixture-install/index.mjs` is effectively a cross-file cleanup primitive — the exact extra shared machinery signpost 3a's correction rules out — whereas the complete bun-test caller audit below shows only **3 real defective sites** across all 15 files.

### Complete audit of every bun-test `createFixtureRoot` call site (15 files, 21 call sites)

Inspected every `*.test.*` file importing `.claude/skills/_shared/libraries/fixture-install/index.mjs` (2026-12-02):

1. `.claude/hooks/tests/csp-spine.test.ts` — module-top `fx` followed immediately by `afterAll(() => fx.dispose())` (no top-level `await` between them). **Inside cleanup scope.**
2. `.claude/hooks/tests/fixture-install.test.ts` — 4 calls (`createRoot`): 2 positive calls pushed immediately to `roots` drained in `afterEach`; 2 negative calls throw inside `createFixtureRoot` (its own `catch` removes `root`). **Inside cleanup scope.**
3. `.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs` — 2 calls, each immediately followed by `try { ... } finally { fx.dispose(); }`. **Inside cleanup scope.**
4. `.claude/skills/dev-build-astro/test/committed-site-env.test.mjs` — 1 call, immediately followed by `try { ... } finally { fx.dispose(); }`. **Inside cleanup scope.**
5. `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` — module-top `siteFx` followed immediately by `afterAll(() => siteFx.dispose(), 300_000)` (no top-level `await`). **Inside cleanup scope.**
6. `.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` — module-top `siteFx` with `afterAll(..., 300_000)` plus `try/catch` around top-level `await` calling `siteFx.dispose()`. **Inside cleanup scope.**
7. `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` — generates child test files inside its own `scratch` dir removed in `finally`. **Inside cleanup scope** (deliberately asserts `d-no-dispose` leaves 1 root).
8. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — helper `slowFixture()` (called in 2 tests, both wrapped in `try/finally`) calls `readFileSync` + `writeFileSync` after `createFixtureRoot` before returning. **Minor gap inside `slowFixture()`** (wrap the edit in `try/catch { root.dispose(); throw e; }`).
9. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts` — 1 call, immediately followed by `try { ... } finally { fixture.dispose(); }`. **Inside cleanup scope.**
10. `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` — helper `fixture()` called in 3 tests, all 3 immediately followed by `try { ... } finally { root.dispose(); }` (enforced by `fixture-dispose.test.ts`). **Inside cleanup scope.**
11. `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — 3 call sites:
    - module-top `siteFx`: `try/catch` around top-level `await` + `afterAll(..., 60_000)`. **Inside cleanup scope.**
    - `scratchFx` in `reserved names in the map...`: immediately followed by `try/finally { scratchFx.dispose(); }`. **Inside cleanup scope.**
    - **`scratchFx` in `bootWithStaticBuild()` (called by 3 tests): NEVER disposed anywhere — LIVE LEAK of 3 fixture roots on every green run.** **Outside cleanup scope (FIX).** (Dispose `scratchFx` in `finally` right after `bootWorker(scratch)` returns, matching the `reserved names` test above it, or track it alongside `extraBoots` in `afterAll`.)
12. `.claude/skills/dev-build-astro/test/version-migration/helper-loading.test.mjs` — 1 call, immediately followed by `try { ... } finally { fixture.dispose(); }`. **Inside cleanup scope.**
13. `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` — 3 calls:
    - first test `fx`: `try/finally`. **Inside cleanup scope.**
    - **second test `green` + `red`: both created before `try` — if `red` throws, `green` leaks.** **Outside cleanup scope (FIX).**
14. `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — **module-top `fixtureFx` followed by 4 top-level `await` worker boots (`bootReviewWorker`, `bootUploadWorker`, `bootMediaWorker`, `bootAssetsOracle`) with NO `try/catch` before `afterAll(cleanup)` — if any boot throws, `fixtureFx` leaks.** **Outside cleanup scope (FIX)** (mirror `upload-review-rejection.test.ts` and `cache-response.test.ts` with `try/catch` calling `fixtureFx.dispose()`).
15. `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` — module-top `fixtureFx` with `try/catch` around top-level `await bootReviewWorker()` + `afterAll`. **Inside cleanup scope.**

The caller-fix list is short and complete: **3 defective sites** (`worker-response.test.ts` `bootWithStaticBuild`, `emdash-build-site.test.ts` `green`/`red`, `media-range.test.ts` top-level `await`s) + 1 minor helper guard (`local-dev-deadline.test.ts` `slowFixture`), plus correcting the misleading comment in `fixture-install/index.mjs`. Note on `using`: `[Symbol.dispose]: dispose` is a harmless 1-line addition for `emdash-build-site.test.ts`, but `worker-response.test.ts` and `media-range.test.ts` still need standard `try/finally` / `try/catch` anyway, so keeping plain `try/finally` across all 3 avoids introducing `using` + cast changes for a single call site.

### Strongest fact against my former side (preload `afterAll` drain)

`.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` (163 s observed `rmSync` of a 55,000-file fixture install) and `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` (explicitly banning `afterAll` fixture removal after the 2026-10-29/2026-11-03 5 s hook-timeout flakes, and asserting `d-no-dispose` leaves 1 root under `bun test`).

### What would change my mind

Evidence that async test timeouts in `emdash-kit` / `emdash-build-site` are actively filling `/tmp` in practice (rather than green-run leaks like `worker-response.test.ts` `bootWithStaticBuild`) *and* that `spec-sandbox-preload.ts` can safely carry a 300 s `afterAll` timeout without masking real teardown hangs.

---

## D3 · Q2 scope of the ceiling (sites and env handling)

### Position now: **Partially changed** — keep the **6-file verification scope** and **preserve/append to existing `GIT_CEILING_DIRECTORIES`**, but **drop adding the redundant un-resolved `os.tmpdir()` path** (use `fs.realpathSync(os.tmpdir())` only)

- **Why:**
  - **Symlink path (changed toward A/C):** My new D3 probe on real `git` tested all 4 combinations of `cwd` (`sym_tmp/fix-1` vs `real_tmp/fix-1`) and `GIT_CEILING_DIRECTORIES` (`real_tmp` vs `sym_tmp`). Every combination exited `128` (`not a git repository`). Git canonicalizes paths internally, so `fs.realpathSync(os.tmpdir())` alone suffices — no need to add both paths.
  - **Append vs overwrite (kept):** Preserving any caller-supplied `GIT_CEILING_DIRECTORIES` is a 1-line ternary (`const ceiling = fs.realpathSync(os.tmpdir()); process.env.GIT_CEILING_DIRECTORIES = process.env.GIT_CEILING_DIRECTORIES ? `${process.env.GIT_CEILING_DIRECTORIES}${path.delimiter}${ceiling}` : ceiling;`) and avoids silently clobbering an outer harness or shell ceiling.
  - **6-file scope (kept, zero extra production code):** All 4 additional plain non-git temp-dir files I identified (`posttool-skill.test.ts` `runHook`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`, and `repo-paths.test.ts` `runDetect`) spawn children via `node:child_process.spawnSync` with `env: { ...process.env, ... }`, so **all 6 files (7 test cases) automatically inherit the preload's `GIT_CEILING_DIRECTORIES`**. Counting them adds zero code to the fix and ensures the leaf verifies the full exposed surface (including `posttool-skill.test.ts`, which is the renamed second failure from #984's lesson history).

### Strongest fact against the other side (A/C's single assignment and 2-file scope)

1. Live source inspection of `.claude/hooks/tests/posttool-skill.test.ts` (`normal completion closes the window` via `runHook`), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (`a non-git cwd fails...`), `.claude/hooks/tests/run-with-checkout-guard.test.ts` (`a failed git read on the checkout...`), and `.claude/hooks/tests/repo-paths.test.ts` (`env naming a non-git dir...` via `runDetect`) shows all four create plain non-git temp dirs under `os.tmpdir()` and spawn `git` through `node:child_process.spawnSync` inheriting `process.env` — so #984's exposed set is 7 cases in 6 files, not 3 cases in 2 files.
2. Overwriting `process.env.GIT_CEILING_DIRECTORIES = ...` silently drops any existing ceiling already present in the caller's environment, whereas appending with `path.delimiter` costs one ternary expression.

### What would change my mind

Nothing on the 6-file list (it is a direct observation of live tests and costs zero extra production code). On append vs overwrite, only if a repo convention explicitly wanted tests to discard caller-supplied `GIT_CEILING_DIRECTORIES` (unlikely, since an outer ceiling can only add safety).
