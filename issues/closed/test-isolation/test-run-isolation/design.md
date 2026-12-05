# Design: test-run-isolation

## Binding decisions, verbatim

From issues/chart/test-isolation/forks/test-isolation.md:

### Taken

A's picks under Full autopilot, 2026-12-02. Signposts 1a (fix live defects by changing or deleting code), 2a (block only on deterministic invariants) and the 3a correction (every multi-file run is isolated, no new shared fixture/temp/cleanup primitive) decided them.

- Q1 c. The test preload re-runs a non-isolated `bun test` as `bun test --isolate --no-orphans <same args>` and exits with the child's status. It acts only when `test` is bun's subcommand (the first non-flag argument in `/proc/self/cmdline`) and none of `--isolate`, `--no-isolate`, `--parallel*`, `--test-worker` is present. It runs before the preload's `mkdtempSync`. Without `/proc` the run behaves as today. Reason: the cause is a missing runner default that config cannot set, and re-exec gives the default with no habit, doc or veto (3a). Rejected: a (no codex seat reads the doc), b and the refusal (misses module-top leaks, costs a seat turn on valid intent, 2a). `--no-orphans` stays: a kill must not leave a runner running, and a test whose child must outlive the run is itself a leak. The leaf shows the three detached-child sites pass under the re-exec. Dissent: none standing (C moved). Follow-up outside this repo: `BUN_OPTIONS=--isolate` on akrogon seat launch, recorded only (signpost 5).
- Q2 b. The test preload sets `GIT_CEILING_DIRECTORIES` to `fs.realpathSync(os.tmpdir())` in one assignment. Reason: one line covers 7 cases in 6 files and every later fixture under the temp folder. Rejected: a (misses 5 files), c (changes git's message and does not apply to plain non-git folders). Standing dissent B: append to an existing value. Not taken, because nothing sets it.
- Q3 a. Fix each bun-test caller whose root has a throw path that skips its disposal, with plain `try`/`finally`/`catch` or the file's existing `afterAll`. Keep the library's exit handler and correct its comment to say it serves node and plain-bun callers and never runs under `bun test`. Reason: removes the live leaks with no new mechanism (3a). Rejected: b and the preload drain (a shared cleanup set is the primitive 3a rules out, and hook removal already timed out at 5 s). Accepted residue: a bun test case that times out leaves its root. Dissent: none standing (C accepts under A's 3a reading, B moved).
- Q4 a. One standalone issue with one leaf. Reason: Q1 and Q2 edit the same preload, and three lifecycle runs for about 30 lines cost more than one. Rejected: b.
- Lessons: none retires. Subfolder runs skip the preload (#974, #988 lines). A default `Bun.spawnSync` git child does not inherit the ceiling (#984 line). The timeout residue stays (#987 line).

### Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md

- 3a (recommended) One fix at the runner layer: every multi-file run is isolated, plus one shared fixture/temp/cleanup primitive. Per-leak reports the fix covers close with it. Accept slower isolated runs, measured before and after. Steers: about 15 reports, and whether bun quirks get code or nothing.
- Correction 2026-12-02 (A, after the opening map): signpost 3a keeps its first half, every multi-file run is isolated. It drops its second half, "one shared fixture/temp/cleanup primitive". Evidence (C, map-C.md C2): three fixture helpers already exist with 130, 27 and 16 users, and no kept report needs a fourth. B did not object in its rebuttal.

### Operator 2026-12-02, verbatim

"test in the backgroun" and "this is annoying". A's reading: no probe or test opens a visible window.

Exclusions: the fork's follow-up `BUN_OPTIONS=--isolate` on akrogon seat launch belongs to the akrogon repo and is not this leaf's. No decision here touches lessons: none retires.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Each done-criterion is proven by its cheapest real boundary, a `bun test` child process started by a test at the repo root over scratch test files written outside the checkout (a root `bun test` loads the root preload for a file given by absolute path outside the root, C probe). Each bug fix shows red on the base and green after.
- (C) Every proof that starts a `bun test` child lives under `.claude/hooks/tests/`. `write-satellite-content/test/no-test-respawn.test.ts` fails on any test under `.claude/skills` or `.claude/workflow` that spawns `test`, except the files it names. That scan is not this leaf's.
- The repo's own test runner, the preload and temporary folders inside a test are not machinery, so no prerequisite leaf exists.
- Criterion 5 is read by the reviewing seat and gets no test.
- Every child run is headless and opens no window.
- No hand-copied list of the cover or site files goes into a test. The lists below are the plan's work list, not test data.
- Signpost 3a's cost line: the implementation report records the wall time of one plain multi-file `bun test` over the same files on the same host, before and after. It is a record, not a bound.
- (A,C) Runs of named real suites (the recorded failing order, the cover list, detached-child sites, worker-response) are observations in the implementation report, not criteria.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` (comment only)
- the bun-test caller files in the site list
- new or extended tests that prove the criteria

### Q1 re-exec (criteria 1, 2)

- The block runs first in the preload, before `mkdtempSync` and before any hook registration. Otherwise the outer runner leaks a `tamdoma-hooks-spec-*` folder, because `process.exit` under `bun test` runs no `afterAll`.
- Reading: split `/proc/self/cmdline` on NUL. The block acts only when the first argument after the bun binary that does not start with `-` is `test`, and no argument is `--isolate`, `--no-isolate`, `--test-worker`, `--parallel` or starts with `--parallel=`.
- Action: spawn `process.execPath` with the same arguments plus `--isolate --no-orphans` right after `test`, with inherited stdio and env. Then exit with the child's status, or 1 when it has none.
- Without `/proc/self/cmdline` the preload runs as today.
- Consumers of the changed state:
  - Every `bun test` at the repo root.
  - `package.json` scripts, which all carry `--isolate` or `--parallel`, so the block is skipped.
  - Nested callers that skip the block: `rerun-named-failures.ts` (`bun run <script>`), `parallel-selftest-exit.test.ts` (scratch cwd, no bunfig), and `fixture-dispose.test.ts`. (B) Its three children pass `--isolate`. Two of them run at the repo root and load the preload, and one asserts its `TMPDIR` scratch is empty afterwards, so the preload's teardown path stays a consumer. `context-acceptance-consumer-lock.test.ts` and `chain-timeout.test.ts` pass `--isolate` (C).
  - Nested single-file callers at the repo root that are re-run: `late-case.test.ts`, whose JUnit output was proven intact in charting, and (C) `scratch-root-inventory.test.ts` "coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees". It runs `verify-fixtures.test.ts` with no `--isolate`, and its fixture-tree assertion is timing-sensitive.
  - Plain `bun --preload` callers: `temp-project-root.test.ts`, `verification-gates.test.ts`, `gate-input-sources.test.ts`. Their first non-flag argument is not `test`.
- Detached-child sites to observe under a plain multi-file run, because `--no-orphans` kills descendants at exit: `run-with-root-state-guard.test.ts`, `_shared/libraries/browser-owner/browser-owner.test.ts`, and tests that drive `dev-build-astro/kit/emdash/local-dev.ts`.
- Open for the plan: how the proof test kills the outer runner and confirms no runner child survives, with no window.
- A run started from a subfolder skips the root bunfig and stays outside this change. It is the stated limit that keeps the #974 and #988 lessons open.

### Q2 ceiling (criterion 3)

- One assignment in the preload, after the re-exec block: `process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())`.
- Consumers: git children started through `node:child_process` with the inherited env, or with `{ ...process.env }`. `git-ops.ts` `gitRun` uses `execFileSync` with no `env`.
- A default `Bun.spawnSync` child does not see a value set after startup. The cover list holds no such site.
- Cover list, 7 cases in 6 files under `.claude/hooks/tests/`:
  - `step-commit.test.ts`: forced git failure.
  - `held-files.test.ts`: two C1 enumeration-failure cases.
  - `posttool-skill.test.ts`: normal completion closes the window.
  - `run-with-root-state-guard.test.ts`: non-git cwd.
  - `run-with-checkout-guard.test.ts`: failed git read on the checkout.
  - `repo-paths.test.ts`: env naming a non-git dir.
- Git commands inside the checkout itself are unaffected while `TMPDIR` is a subfolder of the worktree, never its root.
- Open for the plan: the red-first form. The fork reproduced 3 of the 7 cases on 538f99ce31.

### Q3 fixture roots (criteria 4, 5)

Site list: every bun-test `createFixtureRoot` site with a throw path that skips disposal, from the fork `## Findings`. Each is fixed with plain `try`/`finally`/`catch` or the file's existing `afterAll`. No `using`, no new hook kind, no library change beyond the comment.

1. `dev-build-astro/test/emdash-kit/worker-response.test.ts` `bootWithStaticBuild`: the root is never disposed. Dispose it in the existing `afterAll`, which carries `60_000`, after its worker stops. `teardown-timeout.test.ts` refuses an `afterAll` in this file without an explicit timeout.
2. Same file, module-top `siteFx`: the top-level imports, `Bun.serve` and the awaits before its `try` sit outside the catch that disposes it.
3. `dev-cf-workers-deploy/test/emdash-build-site.test.ts` second test: `green` and `red` are created before `try`.
4. `dev-cf-workers-deploy/test/media-range.test.ts`: module-top create, then top-level awaits with no `try/catch` before `afterAll(cleanup)`.
5. `dev-cf-workers-deploy/test/upload-review-rejection.test.ts`: the sync `requireFromFixture` runs between the create and its `try`.
6. `dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` `slowFixture`: the config edit after the create has no dispose on throw.

Rules for this work:

- `fixture-dispose.test.ts` bans hooks that remove fixture folders in `local-dev.test.ts` and asserts a no-dispose child leaves one root. Neither changes.
- Accepted residue: an async test that times out runs no `finally`, so its root stays.
- Open for the plan: the cheapest proof per site shape. One deliberate throw after the create per shape, and a temp-folder count around a green worker-response run.
