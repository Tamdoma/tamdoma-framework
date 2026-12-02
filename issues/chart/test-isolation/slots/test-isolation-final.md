# Proposed final shape: test-isolation (A's picks under Full autopilot)

Corrections from the rebuttals are marked [corr].

## Q1 · c, re-exec under `--isolate` (A,B,C)

At the top of `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, before `mkdtempSync` and before any hook registration [corr B]: read `/proc/self/cmdline`. When it holds the `test` subcommand and none of `--isolate`, `--no-isolate`, `--parallel` / `--parallel=*`, `--test-worker`, re-run the same argv with `--isolate --no-orphans` inserted after `test` [corr B,C: `--no-orphans` is required, probed: without it a killed parent leaves the child running]. Exit with the child's status, or 1 when it has none. Where `/proc/self/cmdline` is absent the run behaves as today. Keep it small: `indexOf('test')`, no flag parser, no recursion env var (the child carries `--isolate`) [corr C].

Rejected: a (an instruction line reaches no codex seat), b and C's refusal (B's probe: a `beforeEach` refusal misses module-top `uv_cwd`, `beforeAll` env reads and `-t` filtered runs, and it costs a seat turn on valid intent).

Follow-up outside this repo, not this leaf: `BUN_OPTIONS=--isolate` on akrogon seat launch (B,C probed it works). It would let the re-exec block be deleted later. Under signpost 5 it gets its own report.

## Q2 · b, one preload line (A,B,C)

`process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())`, a single assignment [corr B: real path only, both symlink combinations probed]. Nothing in the repo or seat env sets the variable (grep), so no append. Dissent B: append with `path.delimiter`.

Cover list for the leaf's observation (B, confirmed by C): 7 cases in 6 files. `step-commit.test.ts` (forced git failure), `held-files.test.ts` (two C1 cases), `posttool-skill.test.ts` (normal completion closes the window), `run-with-root-state-guard.test.ts` (non-git cwd), `run-with-checkout-guard.test.ts` (failed git read), `repo-paths.test.ts` (env naming a non-git dir). All pass with `TMPDIR` inside a git repo subfolder.

## Q3 · a, caller fixes plus the comment (A,B; C accepts if A reads a preload set as the primitive 3a forbids, which A does)

- `fixture-install/index.mjs`: the exit handler stays. Its comment says it serves node and plain-bun callers and never runs under `bun test`. No `afterAll`, no runner detection, no `Symbol.dispose`, no preload cleanup set.
- Callers, every bun-test call site outside a cleanup scope (B's full audit, matched by C except `upload-review-rejection`, which already wraps its await at its top-level `try`):
  1. `worker-response.test.ts` `bootWithStaticBuild`: the root is never disposed, so 3 roots leak on every green run.
  2. `emdash-build-site.test.ts` second test: `green` and `red` are both created before `try`.
  3. `media-range.test.ts`: module-top create, then top-level awaits with no `try/catch` before `afterAll(cleanup)`.
  4. `local-dev-deadline.test.ts` `slowFixture`: the config edit after create has no dispose on throw.
- Plain `try/finally` or `try/catch` with the existing shapes. No `using` [corr B].
- Residue accepted: a bun test case that times out runs neither `finally` nor `using`, so its root stays (B,C probes). Reason against a hook drain: fixture-dispose.test.ts header records afterAll removal timing out under bun's 5 s hook deadline (2026-10-29, 2026-11-03), and a full install took 163 s to remove (cache-response.test.ts).

## Q4 · a, one standalone issue, one leaf (A,B,C)

## Lessons

None retires. Q1 leaves subfolder runs without the preload (#974, #988 lines). Q2 leaves a default `Bun.spawnSync` git child without the ceiling (#984 line). Q3 leaves the timeout residue (#987 line).
