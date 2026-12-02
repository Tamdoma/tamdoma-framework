# Test isolation

## Question

### Q1 · Where does isolation for ad-hoc multi-file `bun test` runs live (#997, #974, #988)?

Seats type `bun test <file> <file>` in leaf worktrees. Without `--isolate` every file shares one process, and results change with file order. Options on the table:

- a. A `package.json` `test` script (`bun test --isolate`) plus one instruction line in the repo's agent docs telling seats to run `bun run test <paths>` (C, map).
- b. a, plus the bunfig test preload refusing a run without `--isolate` and printing the rerun command (B, map rebuttal).
- c. The bunfig test preload itself makes every `bun test` started at the repo root isolated, with no script, doc line or refusal.

### Q2 · Where does the git ceiling for git-negative fixtures live (#984)?

A fixture that renames its `.git` away expects a git error. When `TMPDIR` sits inside a git worktree, git finds that worktree instead.

- a. In the one step-commit fixture (C, map).
- b. In the bunfig test preload, once, for every git-negative fixture under the temp folder (B, map).
- c. Per fixture, replacing the `.git` rename with an invalid gitfile.

### Q3 · How do `createFixtureRoot` roots stop leaking under `bun test` (#987)?

`process.on('exit')` never runs under `bun test`. The library at `.claude/skills/_shared/libraries/fixture-install/index.mjs` registers one anyway, and is also imported by scripts run under node and Playwright.

- a. Leave the library's exit handler, correct its comment, and fix the caller paths that create a root before their `try` (C, map rebuttal R8).
- b. The library registers `afterAll` under bun test, with the exit handler as fallback (B, map rebuttal).

### Q4 · One leaf or several?

The three outcomes are independently checkable and share the framework destination.

- a. One standalone issue with one leaf holding all three outcomes.
- b. One leaf per outcome (three leaves, parallel).

### Carries

- Signposts (A's under Full autopilot), forks/signposts.md: 1a keep only live defects, fix by changing or deleting code; 2a blocking authority only for deterministic invariants; 3a corrected 2026-12-02: every multi-file run is isolated, no new shared fixture/temp/cleanup primitive.
- Operator 2026-12-02 door message 2 (every chart), verbatim: "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants."
- Operator 2026-12-02 (every chart and every leaf test), verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.
- Shared map positions: issues/chart/issue-loops/slots/map-merged.md `### Chart 3 test-isolation`, rebuttals issues/chart/issue-loops/slots/map-rebuttal-B.md and map-rebuttal-C.md.
- Lessons traced by the sources: learnings/history/2026-10-17-bun-multifile-env-race.md (#974), 2026-09-26-bun-test-shared-process-ordering.md (#988), 2026-09-30-git-fixture-temp-parent.md (#984), 2026-10-15-bun-test-never-runs-exit-handlers.md (#987).

## Findings

Blind notes slots/test-isolation-A.md, -B.md, -C.md. Merge slots/test-isolation-merged.md. Rebuttals slots/test-isolation-rebuttal-B.md, -C.md. Final-shape check slots/test-isolation-final.md, with returns -final-B.md and -final-C.md. All probes ran on bun 1.4.5 in scratch folders outside the checkout, with no window.

- Bun has no repo-side isolation default. bunfig `[test] isolate`, `parallel` and similar keys are ignored silently. `--parallel` implies `--isolate`. A preload sees raw args only in `/proc/self/cmdline` (A,B,C). `BUN_OPTIONS=--isolate` in the process env isolates every run (B,C).
- Reproduced on 538f99ce31: plain `bun test` over phase-advance-decisions, checkpoint-skip and declared-output-window, in that order, gives 2 fails. In the reverse order it passes. With `--isolate` it gives 189 pass. A scratch preload re-exec gives 189 pass with exit 0 (A). The #988 pair and set give 0 fails on head (A).
- A `beforeEach` refusal misses module-top `uv_cwd`, `beforeAll` env reads and `-t` filtered runs (B probe). C moved to re-exec.
- Re-exec without `--no-orphans` leaves the child running when the parent is killed. With it, the child dies (B,C probes). With it, a detached child is also killed when the run ends normally, unlike a typed `--isolate` (C final F1). Exposure: `run-with-root-state-guard.test.ts`, `browser-owner.test.ts`, `kit/emdash/local-dev.ts`.
- `indexOf('test')` matches a script argument under plain `bun --preload <p> s.ts test` (B,C final). No live caller passes one.
- Nested `bun test` callers are not affected by either Q1 option. rerun-named-failures runs `bun run <script>`. parallel-selftest-exit and fixture-dispose run in a scratch cwd. late-case runs one file and passes under re-exec (A,B,C).
- #984 reproduced with `TMPDIR` inside a git repo: step-commit fails 1 case and held-files 2. A preload `GIT_CEILING_DIRECTORIES` = realpath(`os.tmpdir()`) gives 14/14 and 16/16 (A). Cover: 7 cases in 6 files (B, confirmed by C). Either the plain or the real path alone works with a symlinked temp folder (B,C). Nothing sets the variable today (C grep).
- `finally` and `using` do not run on a bun test timeout. A preload `afterAll` does (B,C). fixture-dispose.test.ts header records afterAll fixture removal timing out at bun's 5 s hook deadline (2026-10-29, 2026-11-03). cache-response.test.ts records a 163 s dispose.
- bun-test `createFixtureRoot` sites with a throw path that skips disposal (B audit, C audit, A spot-checks):
  - worker-response `bootWithStaticBuild` never disposes (lines read by A).
  - worker-response module-top root before its `try`.
  - emdash-build-site `green`/`red`.
  - media-range top-level awaits.
  - upload-review-rejection sync `require` before its `try`.
  - local-dev-deadline `slowFixture`.
  teardown-timeout.test.ts requires an explicit timeout on every worker-response `afterAll` (C final F3).

## Taken

A's picks under Full autopilot, 2026-12-02. Signposts 1a (fix live defects by changing or deleting code), 2a (block only on deterministic invariants) and the 3a correction (every multi-file run is isolated, no new shared fixture/temp/cleanup primitive) decided them.

- Q1 c. The test preload re-runs a non-isolated `bun test` as `bun test --isolate --no-orphans <same args>` and exits with the child's status. It acts only when `test` is bun's subcommand (the first non-flag argument in `/proc/self/cmdline`) and none of `--isolate`, `--no-isolate`, `--parallel*`, `--test-worker` is present. It runs before the preload's `mkdtempSync`. Without `/proc` the run behaves as today. Reason: the cause is a missing runner default that config cannot set, and re-exec gives the default with no habit, doc or veto (3a). Rejected: a (no codex seat reads the doc), b and the refusal (misses module-top leaks, costs a seat turn on valid intent, 2a). `--no-orphans` stays: a kill must not leave a runner running, and a test whose child must outlive the run is itself a leak. The leaf shows the three detached-child sites pass under the re-exec. Dissent: none standing (C moved). Follow-up outside this repo: `BUN_OPTIONS=--isolate` on akrogon seat launch, recorded only (signpost 5).
- Q2 b. The test preload sets `GIT_CEILING_DIRECTORIES` to `fs.realpathSync(os.tmpdir())` in one assignment. Reason: one line covers 7 cases in 6 files and every later fixture under the temp folder. Rejected: a (misses 5 files), c (changes git's message and does not apply to plain non-git folders). Standing dissent B: append to an existing value. Not taken, because nothing sets it.
- Q3 a. Fix each bun-test caller whose root has a throw path that skips its disposal, with plain `try`/`finally`/`catch` or the file's existing `afterAll`. Keep the library's exit handler and correct its comment to say it serves node and plain-bun callers and never runs under `bun test`. Reason: removes the live leaks with no new mechanism (3a). Rejected: b and the preload drain (a shared cleanup set is the primitive 3a rules out, and hook removal already timed out at 5 s). Accepted residue: a bun test case that times out leaves its root. Dissent: none standing (C accepts under A's 3a reading, B moved).
- Q4 a. One standalone issue with one leaf. Reason: Q1 and Q2 edit the same preload, and three lifecycle runs for about 30 lines cost more than one. Rejected: b.
- Lessons: none retires. Subfolder runs skip the preload (#974, #988 lines). A default `Bun.spawnSync` git child does not inherit the ceiling (#984 line). The timeout residue stays (#987 line).
