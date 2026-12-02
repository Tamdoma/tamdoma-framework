# Intake: test-isolation

## Scope

Ad-hoc multi-file bun test runs give the same result in any file order (#997, with #974 and #988), and the step-commit and fixture-install traps are fixed (#984, #987).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#997
- GitHub: Tamdoma/tamdoma-framework#974
- GitHub: Tamdoma/tamdoma-framework#988
- GitHub: Tamdoma/tamdoma-framework#984
- GitHub: Tamdoma/tamdoma-framework#987
- Operator: 2026-12-02 door session message 2 (verbatim in issue-loops/INTAKE.md and below)

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Source: Tamdoma/tamdoma-framework#997

# Multi-file bun test runs without --isolate share one process, so module state, env and cwd set by one test file reach later files (suspected root cause)

Source: Tamdoma/tamdoma-framework#997
URL: https://github.com/Tamdoma/tamdoma-framework/issues/997

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Two open reports describe order-dependent reds from `bun test` runs over more than one file without `--isolate`. Each file passes alone or under `--isolate`:

- Tamdoma/tamdoma-framework#974: hook test files assign `process.env.CLAUDE_PROJECT_DIR` at module top (for example `.claude/hooks/tests/checkpoint-skip.test.ts:34`). A root-overriding file that runs later fails with "no active blueprint phase sequence (unreadable-blueprint)". Swapping the file order flips the result. (env)
- Tamdoma/tamdoma-framework#988, case 1: `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` fails `malformed skill frontmatter cannot grant a log lane`, and the reverse order passes. The report attributes this to a module-scope cache. (module state)
- Tamdoma/tamdoma-framework#988, case 2: one run over `.claude/skills/dev-render-satellite/test/` and three e2e files failed 14 tests with `ENOENT: process.cwd failed ... uv_cwd`. The same set passed 395 of 395 under `--isolate`. (cwd)

## Location

Ad-hoc multi-file `bun test` commands that seats run during plan, implement and review, plus `package.json:233` `test:render-satellite`, which runs `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` without `--isolate`. Shared state: `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (loaded by `bunfig.toml` `[test] preload`), `.claude/skills/dev-render-satellite/test/fixture-ctx.ts:160-165` and `.claude/hooks/infrastructure/paths.ts:36`.

## Reproduction

See Tamdoma/tamdoma-framework#974 and Tamdoma/tamdoma-framework#988. No test was run in either filing or in this one. Frequency: reported deterministic for a given file order in the recorded cases (2026-09-26, 2026-10-17, 2026-11-25).

## Expected behavior

A test's result does not depend on which other test files share the `bun test` invocation or their order.

## Urgency

A red with no cause in the diff sends a seat into a debugging detour and can be misread as a leaf or product defect. A retry of the same command, args and scope repeats the same order, and a base run of the same ad-hoc command can fail the same way, so an order-dependent red can be filed as a base red. Each new leak so far became its own report. Known workaround: rerun under `--isolate` or file by file.

## Suspected cause

Supported hypothesis, limited to source reading. No test was run. Main condition: a multi-file `bun test` without `--isolate` runs every selected file in one process, so state one file sets while loading or running stays there for later files. That state includes module-level caches (`.claude/hooks/infrastructure/paths.ts:36` `cachedWorkspace`), `process.env` (module-top `CLAUDE_PROJECT_DIR` assignments in hook tests and `activateRunRoot` in `fixture-ctx.ts:160-165`) and the process cwd (`process.chdir(ctx.runRoot)` in the same function). Contributing conditions: the preload's `beforeEach`/`afterEach` in `spec-sandbox-preload.ts:22-29` saves and restores `CLAUDE_PROJECT_DIR` per case, using a baseline taken after module load, so it does not undo module-top assignments or cwd. Also, only `hooks:selftest` (`package.json:8`) and the configured `test:*` scripts pass `--isolate`, `test:render-satellite` does not, and nothing found refuses an ad-hoc multi-file run without it.

Whose view: reporter and agent.

Files read: the bodies of Tamdoma/tamdoma-framework#974 and Tamdoma/tamdoma-framework#988, `package.json:8` and `:233`, `bunfig.toml`, `.claude/hooks/tests/harness/spec-sandbox-preload.ts:20-30`, `.claude/skills/dev-render-satellite/test/fixture-ctx.ts:158-166` and `.claude/hooks/infrastructure/paths.ts:36`.

Not inspected: whether `--parallel=N` without `--isolate` separates files into processes, which module cache breaks `write-lane-reachability`, and whether any case reproduces on the current head. A green order-swapped run on the current head would disprove the cases for that head.

Related reports:
- Tamdoma/tamdoma-framework#974 (open): the module-top env case of this condition.
- Tamdoma/tamdoma-framework#988 (open): the module-cache and cwd cases of this condition.
- Tamdoma/tamdoma-framework#446 (closed): an earlier instance of the same condition, a stubbed `globalThis.fetch` left by one file. It is closed and does not cover the current cases.

Searched Tamdoma/tamdoma-framework, all states: the filing account's reports since 2026-11-29 (limit 80) and "bun test isolate" (limit 10). None covers the shared condition across these cases.

## Source: Tamdoma/tamdoma-framework#974

# Ad-hoc multi-file bun test runs over hook tests fail by file order: test files set CLAUDE_PROJECT_DIR at module top

Source: Tamdoma/tamdoma-framework#974
URL: https://github.com/Tamdoma/tamdoma-framework/issues/974

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-17-bun-multifile-env-race.md

Unverified intake.

## Observation

An ad-hoc `bun test <file1> <file2> <file3>` over hook test files, run without `--isolate`, fails when a file whose tests override the repo root runs after a file that sets `process.env.CLAUDE_PROJECT_DIR` at module top. In the history case, `decide refuses a close when no current phase is recorded` failed with "no active blueprint phase sequence (unreadable-blueprint)", and another order gave transient `dispatch-outcome` failures. The same failure appeared on a tests-only head with zero product diff. Every file passed solo and under `--isolate`, and swapping the order of the same three file arguments flipped the result.

That setup is still in place:

- 35 files under `.claude/hooks/tests/` assign `process.env.CLAUDE_PROJECT_DIR` at column 0 (44 when indented assignments are counted, and the lesson sort counted 39). Examples: `.claude/hooks/tests/checkpoint-skip.test.ts:34` and `.claude/hooks/tests/declared-output-window.test.ts:15`.
- The preload `.claude/hooks/tests/harness/spec-sandbox-preload.ts:22-29` (loaded through `bunfig.toml` `[test] preload`) saves `CLAUDE_PROJECT_DIR` in `beforeEach` and restores it in `afterEach`. Its baseline is the env after module load, so a value a test file sets at module top becomes the baseline and is not undone.
- The blocking run `hooks:selftest` (`package.json:8`) passes `--isolate`. A multi-file `bun test` run outside that script does not.

## Location

Hook test suite `.claude/hooks/tests/*.test.ts`, run as ad-hoc multi-file `bun test` without `--isolate`. Seats hit this during leaf work and review.

## Reproduction

History case: run `bun test` on three hook test files where a root-overriding file follows a file that sets `CLAUDE_PROJECT_DIR` at module top. Reported deterministic for that order, and reversing the order passes. Exact file names beyond the failing test titles: Not provided.

## Expected behavior

A hook test's result does not depend on which other test files share the `bun test` invocation or their order.

## Urgency

A red with no cause in the diff costs a seat a debugging detour and can be misread as a leaf or product defect. The akrogon retry rule (installed copy `~/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/lifecycle-rules.md:40`) retries "that same command, args and scope". For this race that repeats the same file order, so the red stays red. Under the same rule, a seat's base run of the same ad-hoc command can fail the same tests in the same order, which would be filed as a base red. Known workaround: rerun the file solo or under `--isolate`.

## Suspected cause

Supported hypothesis: test files assign the shared `process.env.CLAUDE_PROJECT_DIR` while their modules load, and bun loads each file's module in the same process when it reaches that file. Unpinned root lookups in live code then read whichever file loaded last. Contributing condition: the preload's per-case save and restore runs after module load, so it does not cover module-top assignments. Only `--isolate` separates them, and only the configured blocking scripts pass that flag.

Whose view: agent, from the lesson history and the files read.

Files read: `learnings/history/2026-10-17-bun-multifile-env-race.md`, `.claude/hooks/tests/harness/spec-sandbox-preload.ts:1-38`, `.claude/hooks/tests/checkpoint-skip.test.ts:28-37`, `.claude/hooks/tests/declared-output-window.test.ts:10-17`, `package.json:1-15`, `bunfig.toml`. `lifecycle-rules.md` was read as the installed akrogon release copy, not this repo's source.

Not inspected: which live root lookups ignore `TAMDOMA_TEST_SPEC_ROOT`/`setTestSpecRoot` and read `CLAUDE_PROJECT_DIR` directly. Whether the race reproduces on the current head was not checked, since this pass ran no tests.

Related reports: none found. #958 (NODE_ENV=test leaking into builds spawned inside bun test) is a different env leak with a different mechanism. Searched Tamdoma/tamdoma-framework, all states: own reports created >= 2026-11-29 (limit 60), "CLAUDE_PROJECT_DIR bun test", "isolate multi-file", "load order env" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#988

# Multi-file bun test runs without --isolate give order-dependent reds (hook batch-scripts/write-lane-reachability, dev-render-satellite uv_cwd); test:render-satellite runs this way

Source: Tamdoma/tamdoma-framework#988
URL: https://github.com/Tamdoma/tamdoma-framework/issues/988

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-26-bun-test-shared-process-ordering.md

Unverified intake.

## Observation

A `bun test` over more than one file without `--isolate` runs all selected files in one process in argument order, and results change with file order. Two recorded cases:

1. batch-lane-module check.review (2026-09-26): `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` failed `malformed skill frontmatter cannot grant a log lane` (1 fail). The reverse order passed. The same pair failed the same way at base `e12399723`.
2. contact-forms-take-a-message plan.synthesis (2026-11-25): one `bun test` over `dev-render-satellite/test/`, `page-records-e2e.test.ts`, `appended-page-records-e2e.test.ts` and `site-design.test.ts` failed 14 tests in a few milliseconds each with `ENOENT: process.cwd failed ... uv_cwd`. The same file set under `bun test --isolate` passed 395 of 395.

Still in place:

- `package.json:233` `test:render-satellite` runs `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` without `--isolate`. Every other multi-file `test:*` script read in `package.json` passes `--isolate`. Whether `--parallel` alone separates files into processes was not checked (low confidence).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts:160-165` `activateRunRoot` sets `CLAUDE_PROJECT_DIR`, calls `resetRepoRootCache()` and `process.chdir(ctx.runRoot)` into a per-run temp root.
- `.claude/hooks/infrastructure/paths.ts:36` holds a module-level `cachedWorkspace`, filled once at `:161-186` and not keyed on input (reset only at `:311`).
- Only `hooks:selftest` (`package.json:8`) and the configured `test:*` scripts pass `--isolate`. Nothing found refuses an ad-hoc multi-file `bun test` without it.

## Location

- `package.json:233` (`test:render-satellite`)
- `.claude/skills/dev-render-satellite/test/` (`fixture-ctx.ts:160-165`)
- `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`
- `.claude/hooks/infrastructure/paths.ts:36`
- Ad-hoc multi-file `bun test` commands that lifecycle seats run during plan, implement and review.

## Reproduction

From the history file (not rerun in this filing):
- `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts`: 1 fail. Reverse order: all pass.
- The 2026-11-25 file set above without `--isolate`: 14 fails with `uv_cwd`. With `--isolate`: 395 pass. The cited logs (`issues/open/contact-forms-take-a-message/contact-forms-take-a-message/implementation/check-plan-draft-consumers-*.log`) are not present in the current checkout.

## Expected behavior

A test's result does not depend on which other test files share the `bun test` invocation or their order.

## Urgency

A red with no cause in the diff sends a seat into a debugging detour and can be misread as a leaf or product defect. The akrogon retry rule (installed copy `~/.akrogon/current/skills/lifecycle-rules.md:40`) retries "that same command, args and scope", which repeats the same file order, and a base run of the same ad-hoc command can fail the same way, so an order-dependent red can be filed as a base red. Known workaround: rerun under `--isolate` or file by file.

## Suspected cause

Supported hypothesis (agent): state set at module scope or by one test file outlives that file inside the shared process. For case 2, `activateRunRoot` moves the process cwd into a temp run root; when a file removes its run root while the cwd still points there, later files in the same process fail `process.cwd()` with `uv_cwd` ENOENT (inferred from source and the recorded error, not reproduced). For case 1, the history file attributes the fail to a pre-existing module-scope cache in tested code. `paths.ts:36` `cachedWorkspace` is one such cache found by the lesson sort, but which cache caused the `write-lane-reachability` fail was not confirmed. Contributing condition: only the configured scripts pass `--isolate`, and `test:render-satellite` does not.

Whose view: agent, from the lesson history, the /learn-issues sort evidence and the files read.

Files read: `learnings/history/2026-09-26-bun-test-shared-process-ordering.md`, `package.json` (lines 8-78, 233), `.claude/hooks/infrastructure/paths.ts` (lines 25-50, cache references at 161-186, 311), `.claude/skills/dev-render-satellite/test/fixture-ctx.ts:150-185`, `process.chdir` call sites in `.claude/skills/dev-render-satellite/test/`. `lifecycle-rules.md` was read as the installed akrogon release copy, not this repo's source. A grep for `isolate` in `/home/ivan/Work/infra/akrogon/src` found no run-check rule.

Not inspected: no test was run. Whether `--parallel=4` isolates files, and which module cache breaks `write-lane-reachability`, would confirm or disprove the case-1 and script parts.

Related reports: Tamdoma/tamdoma-framework#974 (open, same shared-process condition, different mechanism: hook test files assign `CLAUDE_PROJECT_DIR` at module top). Tamdoma/tamdoma-framework#446 (closed completed, same condition, different instance: a stubbed `globalThis.fetch` left by `launch-sequence.test.ts`). Searched Tamdoma/tamdoma-framework, queries "bun test isolate order" and "write-lane-reachability", state all, limit 10 each, plus the filing account's reports since 2026-11-29, limit 50.

## Source: Tamdoma/tamdoma-framework#984

# step-commit "forced git failure (.git removed)" test reports a skip instead of the expected Git error when TMPDIR is inside a Git worktree

Source: Tamdoma/tamdoma-framework#984
URL: https://github.com/Tamdoma/tamdoma-framework/issues/984

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-30-git-fixture-temp-parent.md

Unverified intake.

## Observation

During `offer-join-deploy` review B at `741503e845db9e021e441994adf31cb0d5fb1f31` (2026-09-30), system `/tmp` had only 77 free inodes, so the review ran `hooks:selftest` with an owned `TMPDIR` inside the repo. The run returned 1,972 pass and two failures:

- `normal completion sets the pending entry and closes the window`
- `forced git failure (.git removed): prints command + exit code + stderr, work uncommitted`

The expected Git-error output was replaced by `[step-commit] ... no changed outputs, skipping`. With the fixture's `.git` renamed away, Git found the surrounding leaf worktree instead of failing. The same selftest passed (1,974 pass, 0 fail) once `TMPDIR` pointed under `/home/ivan/.cache`, which is outside any repository. No hook or test source changed.

The same setup is still in place: a Git-negative fixture under `os.tmpdir()` whose outcome depends on where `TMPDIR` points.

## Location

- `.claude/hooks/tests/step-commit.test.ts:20`: fixture root `fs.mkdtempSync(path.join(os.tmpdir(), 'step-commit-test-'))`.
- `.claude/hooks/tests/step-commit.test.ts:344-365`: the forced-failure test renames `.git` to `.git.bak` and expects a `git status` failure line containing `not a git repository`.
- `.claude/hooks/tests/scratch-root-inventory.test.ts`: requires test scratch under `os.tmpdir()` or `process.env.TMPDIR` (:2-5, :106) and flags writes anchored at the checkout. It does not look at where `TMPDIR` itself resolves.
- Command: `hooks:selftest`.

## Reproduction

Run `hooks:selftest` (or `bun test .claude/hooks/tests/step-commit.test.ts`) with `TMPDIR` set to a directory inside a Git worktree. Expected per the history: the forced-failure case fails because step-commit prints a skip line instead of a Git error. Frequency: every run with such a `TMPDIR`. Not re-run for this report.

## Expected behavior

The Git-negative cases give the same result regardless of where `TMPDIR` points, or fail in a way that names the scratch location rather than reporting a missing Git error.

## Urgency

Low to medium. Impact is false reds in `hooks:selftest` whenever a runner moves `TMPDIR` into a worktree, which happens when system `/tmp` is short on space or inodes. Workaround: point `TMPDIR` at a directory outside any Git repository (the history used `/home/ivan/.cache`, checked with `git -C <dir> rev-parse --show-toplevel` returning not-a-repository).

## Suspected cause

Supported hypothesis. Main condition: after `.git` is renamed, Git's repository discovery walks up from the fixture root, and when `os.tmpdir()` is inside a worktree it finds that worktree, so `git status` succeeds and step-commit sees no changed outputs. Contributing conditions: no `GIT_CEILING_DIRECTORIES` is set anywhere under `.claude/hooks` (grep: no match), and nothing checks that `TMPDIR` resolves outside a worktree before the run.

Whose view: reporter (lesson) and agent.

Files read: `.claude/hooks/tests/step-commit.test.ts` (10-30, 335-372), `.claude/hooks/tests/scratch-root-inventory.test.ts` (header and anchor-class lines), the lesson history file.

Not inspected: the test runner script behind `hooks:selftest`, and how `stepCommit` resolves the repo root. The second failing case named in the history (`normal completion sets the pending entry and closes the window`) was not found by name under `.claude/hooks` today, so whether it is still exposed is unknown.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "step-commit .git" and "TMPDIR worktree", limit 10, plus the filing account's reports since 2026-11-29, limit 60).

## Source: Tamdoma/tamdoma-framework#987

# createFixtureRoot relies on process.on(exit) as its only automatic cleanup, which bun test never runs

Source: Tamdoma/tamdoma-framework#987
URL: https://github.com/Tamdoma/tamdoma-framework/issues/987

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md

Unverified intake.

## Observation

Lesson-triggered report. Under `bun test` no `process.on('exit')` or `beforeExit` handler runs, because the runner exits natively (lesson probe on Bun 1.4.3 across green, red, `--isolate` and multi-file runs). `afterAll` does run, including in preload files and on failing runs.

The spec preload was moved to `afterAll` (`.claude/hooks/tests/harness/spec-sandbox-preload.ts:21-33`). The shared fixture library was not:
- `createFixtureRoot` in `.claude/skills/_shared/libraries/fixture-install/index.mjs:57-66` registers `process.on('exit', dispose)` as its only automatic cleanup. Its comment says this covers "module-scope throws in callers [that] can exit before any afterAll hook is registered", which is the case bun test does not cover.
- 15 `*.test.ts` files call `createFixtureRoot`. Five have no `afterAll` and depend on explicit `dispose()` in `finally` blocks: `.claude/hooks/tests/fixture-install.test.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`, `local-dev-deadline.test.ts`, `local-dev-replace.test.ts`, and `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`.
- One path that is not covered by a `finally`: `emdash-build-site.test.ts:122-125` creates the `green` root, then the `red` root, before the `try`. If the second `createFixtureRoot` throws (for example an install failure), `green` is only cleaned by the exit handler, so its root stays on disk.

Not every caller was traced, so other paths that skip `dispose()` may exist.

## Location

- `.claude/skills/_shared/libraries/fixture-install/index.mjs` (`createFixtureRoot`)
- bun test files that call it, listed above

## Reproduction

Not run in this pass. From the lesson: register a marker-writing `process.on('exit')` handler in a file run by `bun test` and the marker is never written. For the path above: make the second `createFixtureRoot` call in `emdash-build-site.test.ts` fail and check whether the first root is left in the temp folder.

## Expected behavior

Fixture roots made under `bun test` are removed when the test process ends, including when a test or fixture setup fails.

## Urgency

Not provided. Impact: fixture roots, some with full `bun install` trees, can be left in the temp folder after failing runs. The library's exit-handler cleanup gives a false sense that this is covered.

## Suspected cause

Supported hypothesis (agent view): `createFixtureRoot` uses an exit handler as its safety net, and that safety net never fires under `bun test`, so any caller path that throws before reaching its own `dispose()` leaks the root. The earlier repair for this lesson covered named test files and the spec preload, not this shared library.

`.claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts:198` also uses `beforeExit` cleanup, but it is a script with top-level `main()`, not a `*.test.ts` file. If it runs under plain `bun` and not `bun test`, the lesson does not apply to it. How it is run was not checked.

Files read: `fixture-install/index.mjs:40-72`, `local-dev.test.ts:13-40` plus its `finally` lines, `emdash-build-site.test.ts:55-62,115-130,169-171`, `local-dev-replace.test.ts` (dispose lines), `unit-runtime-proof.ts:190-202`, `afterAll`/`dispose` counts in each `createFixtureRoot` test file, `learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md`.

Not inspected: whether bun test runs `finally` blocks when a test times out, and the full control flow of every caller.

Related reports: Tamdoma/tamdoma-framework#671 (closed, completed; same lesson, but covered other test files and did not name `fixture-install/index.mjs`). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60; "createFixtureRoot" limit 10 (none); "exit handler bun test" limit 10 (#671).

## Agent findings

Shared opening map: issues/chart/issue-loops/slots/map-merged.md and the slot rebuttals beside it; dispositions in issues/chart/issue-loops/CHART.md `## Map`.
