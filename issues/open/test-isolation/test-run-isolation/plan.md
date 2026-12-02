# Plan: test-run-isolation

## Read-first paths

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the only preload; re-exec block and ceiling land here.
- `docs/reference-index.md` — repo area map.
- `.claude/guides/testing.md` — cheaper-proof rule; merge-cost duty.
- `learnings/LESSONS.md` plus `learnings/history/2026-10-17-bun-multifile-env-race.md` (#974), `2026-09-26-bun-test-shared-process-ordering.md` (#988), `2026-09-30-git-fixture-temp-parent.md` (#984), `2026-10-15-bun-test-never-runs-exit-handlers.md` (#987) — the four lessons this leaf addresses but does not retire (design: none retires; subfolder runs skip the preload, `Bun.spawnSync` git children do not inherit the ceiling, timeout residue stays).
- `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` — the harness conventions these proofs reuse: scratch child files, `Bun.spawnSync` child `bun test` with pinned `TMPDIR`, leftover counting. Banned from change by design.
- `.claude/hooks/tests/parallel-selftest-exit.test.ts` — scratch-cwd child spawn convention.
- `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` — pins `afterAll` timeouts in `worker-response.test.ts`; the fix there must keep `afterAll(..., 60_000)`.
- `issues/chart/test-isolation/forks/test-isolation.md` — findings the implementation report must re-observe.
- `.claude/hooks/infrastructure/git-ops.ts` — `execFileSync` with inherited env (Q2 consumer).
- `bunfig.toml`, `package.json` — preload wiring and script flags.

## Probed runtime facts (this checkout, bun 1.4.5, verified 2026-12-02 at plan time)

These are the load-bearing behaviors the proofs and implementation rely on; each was observed live, not assumed:

1. `bun test` non-isolated runs files in one process in lexicographic file order, not argument order: with `y-set` polluting `POLLUTE_Y` / `z-set` polluting `POLLUTE_Z` at module top and each asserting the other's absence, `z-set` fails in both argument orders. Under `--isolate` both pass in both orders.
2. A scratch preload reading `/proc/self/cmdline` and re-running `spawnSync(process.execPath, ['test', '--isolate', '--no-orphans', ...rest], { stdio: 'inherit' })` then `process.exit(status)`: green run exit 0, failing-file run exit 1, `-t` filter reaches the rerun (only the matching case runs).
3. Killing (SIGKILL) the outer `bun test` process of that re-exec chain leaves no `bun ... test` process matching the scratch paths: zero survivors observed. `--no-orphans` in the re-run makes bun a subreaper, so the killed waiter's orphan dies with it.
4. Plain `--isolate` (no `--parallel`, no `--no-orphans`) spawns no `--test-worker` children in a simple run; isolation still holds (per-file fresh global). Workers (`bun test --test-worker ...` cmdline) appear under `--parallel`. Either way, worker cmdlines carry `--test-worker`, which the re-exec skip-list covers — no recursion.
5. `afterAll` DOES run when a test throws, both non-isolated and isolated (probe wrote a marker). `process.on('exit')` never runs under `bun test` (no marker written) — the #987 mechanism. A module-top throw in a test file exits the child non-zero.
6. `GIT_CEILING_DIRECTORIES=/x` blocks discovery for cwd strictly below `/x`; a cwd AT `/x` itself still scans the ceiling directory. `createFixtureRoot` roots are `mkdtemp` children of `os.tmpdir()`, strictly below the ceiling — semantics fit.
7. `bun --preload <p> script.ts test`: first non-flag argument in `/proc/self/cmdline` is the preload path, never `test` — the design's test-vs-script discrimination holds without parsing flag values. `bun --preload <p> test` errors before preload.
8. `os.tmpdir()` reads `TMPDIR` per process; a child spawned with `env.TMPDIR` overridden sees it in the preload.
9. `bunfig.toml` `[test] preload` applies only when cwd is at/under the bunfig root — a root `bun test` run loads the root preload for files given by absolute path outside the checkout (C probe, confirmed by the fork).

## Decisions

- D1 (Q1 re-exec, locked by design Q1-c): the re-exec block runs first in `spec-sandbox-preload.ts`, before `mkdtempSync` and before any hook registration. Reading: split `/proc/self/cmdline` on NUL; act only when the first argument after the bun binary that does not start with `-` is exactly `test`, and no argument is `--isolate`, `--no-isolate`, `--test-worker`, `--parallel` or starts with `--parallel=`. Action: `spawnSync(process.execPath, ['test', '--isolate', '--no-orphans', ...argsAfterTest], { stdio: 'inherit', env: process.env })` where `argsAfterTest` is everything in cmdline after the first `test` element, then `process.exit(child.status ?? 1)`. Without `/proc/self/cmdline` (read throws) the preload runs as today. Answers design open question "how the proof test kills the outer runner": see criterion-2c proof below (SIGKILL the direct child, scan `/proc` for survivors).
- D2 (Q2 ceiling, locked by design Q2-b): one assignment after the re-exec block: `process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())`. Overwrite, not append — fork established nothing sets it (standing dissent B recorded in design). Answers design open question "the red-first form": the proof test asserts the git error text; on base (no ceiling in preload) the assertion fails because git discovers the enclosing worktree — shown red at planning.
- D3 (Q3 site fixes, locked by design Q3-a): per-site minimal restructure, no library change beyond the comment:
  - S1 `worker-response.test.ts` `bootWithStaticBuild`: wrap create+boot so a `bootWorker` throw disposes the scratch root; disposal of every `bootWithStaticBuild` root happens in the file's existing `afterAll(..., 60_000)` after worker stops (collect `scratchFx` in a module-scope list the afterAll drains). The premature-throw path (between create and list push) disposes inline.
  - S2 `worker-response.test.ts` module-top `siteFx`: hoist the module boot region (`Bun.serve`, requires, awaits) inside the existing protective `try` so a throw before `mf` boots still reaches the catch that disposes `siteFx` and stops `control`.
  - S3 `emdash-build-site.test.ts` second test: move the `green`/`red` `createFixtureRoot` calls inside the `try` as its first statements (object-literal assignment in one step, then `finally` disposes both).
  - S4 `media-range.test.ts`: hoist binding of `fixtureFx` into a module-top protective region — assign inside a `try` whose `catch` disposes any created root/boots before rethrow; the region covers the top-level `bootWorker`/`bootAssetsOracle` awaits through `afterAll(cleanup)` registration.
  - S5 `upload-review-rejection.test.ts`: same hoist — the sync `requireFromFixture` block and the boot `try` move inside the protective region covering `fixtureFx` creation.
  - S6 `local-dev-deadline.test.ts` `slowFixture`: wrap the config edit in `try`/`catch` that disposes the root before rethrow.
  - Criterion-4 "one deliberate throw per shape" is discharged by copy-patch probes (proof section below): copy the real file into scratch, rewrite its relative imports to absolute checkout paths, inject `throw new Error('test-run-isolation-probe')` at the shape's unprotected point, run the copy as a child `bun test`, count leftover fixture roots. Shapes: module-top (S2/S4/S5 share the shape; probe one file per site), in-test creates-before-try (S3), helper-create-edit (S6), helper-create-boot (S1).
- D4 (criterion 5, locked): edit only the comment at `fixture-install/index.mjs` above `process.on('exit', dispose)` to state the handler's real scope: runs under node and plain `bun`, never under `bun test`. No test (design: read by the reviewing seat).
- D5 (proof architecture, from standing-design): every proof that starts a `bun test` child lives under `.claude/hooks/tests/` in three new files:
  - `test-run-isolation.test.ts` — criteria 1 and 2 (fast scratch children).
  - `test-run-isolation-git-ceiling.test.ts` — criterion 3.
  - `test-run-isolation-fixture-roots.test.ts` — criterion 4 copy-patch probes.
  Scratch test files are written outside the checkout (per-probe `mkdtemp` under a probe-owned temp dir, itself under `os.tmpdir()`), run by absolute path with `cwd` at the checkout root so the real preload loads. No hand-copied list of cover or site files goes into a test.
- D6 (proof child configuration): proof children run `Bun.spawnSync`/`spawnSync` with `cwd` = checkout root, `env` = `{ ...process.env, TMPDIR: <probe scratch> , ...per-probe overrides }`, captured stdio. Each child run is headless, opens no window (operator constraint). Timeouts on outer spawn calls bound hangs; a child exceeding its spawn timeout is a failure, never a pass.
- D7 (detached-child and consumer observations): the implementation report records the five brief-mandated observations (see "Implementation-report observations" below). They are observations, not criteria.
- D8 (conflict note for review): none — brief and design agree. The design's `--no-orphans` retention with its detached-child consequence is recorded: tests whose child must outlive the run are themselves leaks per design; the three detached-child sites are observed under a plain multi-file run in the report.
- D9 (implementation of S4/S5 hoist shape): to keep "no nullable variable populated through branching" the hoisted region assigns the fixture binding inside the `try` via object-literal expression, and the existing `const` consumers read through a small module-scope holder object created empty and filled in the `try`'s first statement. The catch disposes whatever was created (`fixtureFx` if present, any booted workers) before rethrowing. Exact shape is implementer's within this constraint: no `using`, no new hook kind, no library change.
- D10 (argv passing in re-exec): `argsAfterTest` = all cmdline elements after the first element exactly equal to `test`. Elements before `test` (bun runtime flags such as `--preload`) are dropped from the re-run: none can exist meaningfully in a real `bun test` invocation (probed: `bun --preload ./probe.ts test` errors "Script not found test" before preload logic matters), and `--preload` after `test` is test-legal, so it survives in `argsAfterTest`. This preserves `-t`, `--timeout`, reporter flags and file paths unchanged.
- D11 (criteria red-at-planning): every new proof test is run red at planning against the base preload/unfixed sites. For criterion-4 probes the red is the leftover count > 0 on the copied unmodified file (or copy probe failure exit) — the deliberate throw IS the planned temporary edit, so no further temporary product edit is needed; the probe run on the unmodified base file is the recorded red. For criteria 1/2/3 the red is the assertion failure on base, recorded below.

## Done-criterion proofs

### Criterion 1 — fresh global per file in either order (A,C)

Observation: a plain multi-file `bun test` child started at the repo root over two scratch files outside the checkout, where `y-set` sets `POLLUTE_Y` at module top and asserts `POLLUTE_Z` absent and `z-set` the mirror — plus a third pair element asserting cwd and a global. Because non-isolated bun runs files lexicographically (probed fact 1), the mirrored pair is order-dependent regardless of argument order: one file always fails non-isolated. Proof: child exits 0 with all-pass output in both argument orders.
Boundary: real child `bun test` process, real preload, scratch files only as inputs.
Command: `akrogon run-check --name crit1-isolation -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "fresh global"`
Size: seconds (child runs are ~10 ms of tests plus bun startup).
Rerun trigger: preload or bun version change. Model-facing inputs: none (no model). Recording: the run-check log; replayed by the reviewing seat reading the log.
Product failure it catches: re-exec missing, mis-detecting `test`, or `--isolate` not passed.
Condition tracing (criterion states "changes nothing a later file sees, in either file order"):
- The decision that can break it: D1's guard logic — if re-exec fires but drops `--isolate`, or fires for only some shapes. Case: the mirrored-pair child run in both argument orders fails whenever either order shares state. Red at planning: on base both orders exit non-zero (the `z-set` assertion fails).
- The pollution is set at module top (not inside a test) because the lesson evidence shows module-load order decides which value live code reads.

### Criterion 2 — the isolated rerun keeps the run's meaning (A,B,C)

Sub-criteria and cases, all in `test-run-isolation.test.ts`:

- 2a failing file exits non-zero: scratch file with one deliberately failing case; assert child exit non-zero AND output shows the failure (so a runner that never ran tests cannot pass). Red at planning: base non-isolated also exits non-zero — the discriminating half is 2a-green combined: exit 1 AND the failing test name appears in output AND the passing case in the same file also ran (proves the run executed isolated, not just failed early). Recorded red: output lacks isolated-runner shape — judgement note below.
- 2b `-t` filter and other arguments reach the rerun unchanged: child run with `-t` over a two-case file; assert exactly the matching case ran (pass/fail counts in output) and a marker-file argument case (a `--timeout` value small enough to kill a sleeping case is NOT used — instead the argument-passing proof asserts the `-t` filtering plus one positional-path variant: run the same file by absolute path with a trailing argument order permutation). Red at planning: on base the filter still applies (filtering is main-runner behavior in both modes) — this case's discriminating assertion is that the run took the re-exec path at all, checked jointly with 2e's single-runner witness; standalone red recorded as the joint witness failing on base.
- 2c killing the outer runner leaves no test runner process alive: spawn (async) a plain `bun test` over scratch files whose test sleeps 30 s and writes a ready marker; wait for the marker; SIGKILL the direct child pid; after a settle window scan `/proc` cmdlines for any `bun`/`test` process referencing the probe's scratch paths or `--no-orphans` inheritance chain; assert none. Red at planning: on base there is no inner runner, so the kill trivially leaves nothing — the discriminating assertion is the presence of the re-exec'd runner DURING the run (sampled before the kill): a mid-run scan must find exactly one process whose cmdline contains `--no-orphans` and the scratch path. On base that scan finds zero — recorded red. Green: mid-run exactly one, post-kill zero.
- 2d a run already carrying `--isolate`, `--no-isolate`, `--parallel` or `--test-worker` starts one runner only: for each flag shape, spawn the child over the slow scratch file, sample `/proc` mid-run, assert no process exists whose cmdline contains both `--no-orphans` and the scratch path (the re-exec signature — user invocations never carry `--no-orphans` in these proofs), and exactly one `bun test` process matches the scratch path. Red at planning: vacuous on base (no re-exec exists) — joint witness with 2c: the mid-run `--no-orphans` sighting. Recorded as such; this is the criterion's guard against double-runner regression and cannot be red on base independently. The traced reason it cannot break red-first: the behavior (skip) only exists after the fix; the violation case is proven green-after by the scan, and the mechanism it guards (re-exec firing when it must not) is shown red-at-planning by the inverted witness in 2c.
- 2e a plain `bun --preload` run of the preload is never re-run: child `bun --preload <preload> -e "<code>"` printing a marker line; assert exit 0, the line printed exactly once, and no re-exec signature process appears. Second shape: script file taking `test` as an argument (`bun --preload <preload> script.ts test`); same assertions. Red at planning: passes on base trivially (no re-exec) — same traced reasoning as 2d; the mechanism-red is 2c's inverted witness. The green-after violation case: if the re-exec block mis-fires on the `script.ts test` shape (the B/C final-shape trap: `indexOf('test')` matching a script argument), the child would spawn a runner or error — caught by exact-once marker and exit 0.

Condition tracing for criterion 2's "keeps the run's meaning": each sub-criterion IS a stated condition; each got a case run in the child process where the decision's kept state lives (the re-exec'd runner chain), or the traced reason above. The kill case additionally covers the "between" condition: no runner may survive the outer's death — scanned post-kill in the same invocation.
Command: `akrogon run-check --name crit2-rerun-meaning -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "failing file|filter|killing the outer|one runner|test-worker|never re-run"`
Size: seconds-to-a-minute (each flag-shape probe sleeps a few seconds by design). Rerun trigger: preload change. No model-facing inputs; the recording is the run-check log read by the reviewing seat.

### Criterion 3 — git ceiling with TMPDIR inside a worktree (A,C)

In `test-run-isolation-git-ceiling.test.ts`:
- Build in a probe temp dir: `git init` a scratch repo (the "worktree"), create `<repo>/tmp` (the in-worktree TMPDIR) and `<repo>/tmp/nogit` (no `.git`).
- Spawn a child `bun test` (plain, no flags — re-exec fires after fix) at the checkout root over a scratch test file that runs `git rev-parse --show-toplevel` with cwd `<repo>/tmp/nogit` and asserts the "not a git repository" error. Child env carries `TMPDIR=<repo>/tmp`.
- Control arm in the same file: with `TMPDIR` pointing at a plain non-git temp dir, the same assertion holds (it does today — this arm is green on base and guards the test itself).
- Red at planning: the worktree arm fails on base because git discovers `<repo>` — recorded. Green after: the ceiling blocks discovery.
- The realpath leg: when `/tmp` is symlinked on a host the ceiling is the realpath; the probe's TMPDIR is mkdtemp-real so no symlink leg is needed on this host — recorded as a limitation if the host's tmp is already real.
Condition tracing ("holds when TMPDIR sits inside a git worktree"): the decision that can break it is D2's value — wrong directory (a parent, a non-realpath) re-enables discovery. Case: the worktree arm above is exactly that violation. The at-the-ceiling edge (probed fact 6) cannot occur because fixture roots are strict children of tmpdir — traced, no case needed.
Command: `akrogon run-check --name crit3-git-ceiling -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation-git-ceiling.test.ts`
Size: seconds. Rerun trigger: preload change. No model-facing inputs.

### Criterion 4 — fixture roots removed on throw paths (A,B,C)

In `test-run-isolation-fixture-roots.test.ts`, one probe per site. Probe mechanics (D3): copy the real test file into a probe scratch dir; rewrite relative imports (`./`, `../`) to absolute paths into the checkout so the copy runs the real libraries and fixtures; inject `throw new Error('test-run-isolation-probe')` at the shape's unprotected point by anchored string splice (the probe fails loudly if the anchor is absent — a drift signal, not a silent pass); run the copy as a child `bun test` at the checkout root with `TMPDIR` pinned to the probe dir; count `createFixtureRoot` leftovers (directories matching the fixture basename prefix) in the pinned TMPDIR after the child exits. Assert zero leftovers and the expected non-zero exit.
Sites and injection points:
- S1 worker-response `bootWithStaticBuild`: copy `worker-response.test.ts`; inject after the `writeFileSync(static-build.json)` inside `bootWithStaticBuild` (before `bootWorker`); run with `-t` naming the always-slash redirect test. Cost: boots one Miniflare worker, seconds-to-minutes. NOTE: injection inside the helper means the throw happens inside the test — `afterAll` runs (probed fact 5); green requires the fixed disposal list.
- S2 worker-response module-top: same copy; inject after the `createFixtureRoot` line at module top (before `Bun.serve`); module dies before tests — no Miniflare boot cost.
- S3 emdash-build-site: copy; inject between the `red` create and the `try`; run with `-t` on the second test's name. Cost: installs are skipped for `red` but `green` carries `installs: ['.']` — the green create completes before the injection point; minutes. Budget accordingly.
- S4 media-range: copy; inject after the `fixtureFx` create line at module top (before the requires/boots).
- S5 upload-review-rejection: copy; inject after the sync `requireFromFixture(...)` block, before the boot `try`.
- S6 local-dev-deadline `slowFixture`: copy; inject after the config `writeFileSync` inside `slowFixture`; run one test with `-t`.
Red at planning: each probe run against the unmodified file leaves ≥1 root (or the copy exits without running the disposal) — recorded per site below. Because the deliberate throw is itself the violation trigger, the "temporary edit" of the red-first rule is the injection; the base file is the unmodified product.
Green proof obligation per fixed file: the same probe over the fixed file leaves zero roots. Plus the brief-mandated observation: a temp-folder count around one green worker-response run (no injection) — also proving the green-path leak (never-disposed `bootWithStaticBuild` roots) is gone.
Boots-worker helper clause ("a root created by a helper that boots a worker is gone after its file ends"): covered by S1's probe and the worker-response count observation.
Command: `akrogon run-check --name crit4-fixture-roots -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts`
Size: minutes (S1/S3 install+boot costs dominate). Rerun trigger: any change to the six site files or the fixture-install library. No model-facing inputs.
Condition tracing ("removed when a throw lands after the create and before the test's own cleanup"): the decisions are the per-site protection shapes; each shape's violation is exactly the injected throw; each is run where the kept state lives (the disposal path executes in the child process itself). The accepted residue (async test timeout leaves its root) is outside the criterion — documented, no case.

### Criterion 5 — exit-handler comment (no test, design-locked)

Read by the reviewing seat. The comment at `fixture-install/index.mjs` above `process.on('exit', dispose)` states: the handler runs under node and plain `bun` callers, never under `bun test`. The existing comment block above it (module-scope throws) is corrected, not extended into a second mechanism.

## Implementation-report observations (brief-mandated, recorded by implementer)

1. The 538f99ce31 failing order — `phase-advance-decisions`, `checkpoint-skip`, `declared-output-window` — run plainly in both orders at the repo root; record exit codes and pass/fail counts for both.
2. The design's Q2 cover list (`step-commit.test.ts`, `held-files.test.ts`, `posttool-skill.test.ts`, `run-with-root-state-guard.test.ts`, `run-with-checkout-guard.test.ts`, `repo-paths.test.ts`) run with `TMPDIR` inside a git worktree: create a scratch git repo, set `TMPDIR` inside it, run each file plainly; record results. These runs are observations; a failure here is investigated as a signal, not a criterion.
3. One plain multi-file run including the detached-child sites `run-with-root-state-guard.test.ts` and `browser-owner.test.ts` (+ note: `local-dev.ts` is driven through its test files, which the same run or the site probes cover) — or a statement per site that its child is killed at run end by design. Record survivors-scan outcome.
4. Temp-folder count around one green worker-response run: count `site-*` fixture roots in the pinned TMPDIR before and after; record both numbers. On the unfixed base this count grows by 3 per green run (the fork's #987 evidence); after the fix it is zero-delta.
5. Signpost 3a timing: wall time of one plain multi-file `bun test` over the same file set on this host, before the preload change (base) and after; recorded as a record, not a bound.

## Waves

All four units are mutually independent: disjoint owned paths, no shared test resource (each verifies through its own child processes and per-run temp state), and no unit's code depends on another's. Wave packing caps at 3 per wave, so the smallest unit moves to wave 2.

Wave 1 (three units):
- U1: `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — D1 re-exec + D2 ceiling. Owns: the preload. Verification: criteria 1/2/3 proof commands green.
- U2: `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (S1, S2), `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` (S6). Verification: the criterion-4 probes for its three sites plus the worker-response green-run count.
- U3: `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (S3), `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (S4), `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` (S5). Verification: the criterion-4 probes for its three sites.

Wave 2 (one unit):
- U4: `.claude/skills/_shared/libraries/fixture-install/index.mjs` — comment only (D4). No verification command (reviewing seat reads it); a wave-2 trivial unit avoids overpacking wave 1.

Proof files (`test-run-isolation*.test.ts` plus `harness/test-run-isolation-helpers.ts`) were committed on the leaf branch before any product code (commit ce281a2e68) with their red outputs recorded above; they are not wave units.

## Needed interfaces

- No new exported interface. The preload gains no exports.
- `createFixtureRoot` signature unchanged.
- Proof-test internal helpers (scratch writer, child runner, `/proc` scanner) are file-local; if shared between the three proof files they live in `.claude/hooks/tests/harness/` as a small module — implementer's call, no new product surface.

## Docs affected

- `.claude/hooks/AREA.md` line 29 (`The root bunfig.toml [test] preload installs the spec sandbox … bun test must run from the repo root`) stays true as written; the preload's behavior change is internal to that statement. No doc line anywhere instructs seats to pass or omit isolation flags for ad-hoc runs — grep over `.claude/README.md`, `.claude/guides/`, AREA files, `CLAUDE.md`, `README.md`, `docs/` found only the AREA.md usage lines above, which describe scripts, not habits. One line: no doc is affected.

## Credential check

`akrogon status test-run-isolation` shows no `Missing:` lines; the design names no credential variables. No human-only blocker. All proofs are local and free — no paid launches, no live external services (Miniflare boots are loopback-only).

## Red-at-planning record

Each criterion test was run once through `akrogon run-check` against the unfixed base; every failure below is the missing or intentionally broken behavior the leaf fixes. Logs cited by their run-check lines.

- Criterion 1, `check crit1-isolation: 1 .../check-crit1-isolation-1796208997318-3148581.log`: both child orders exit non-zero; `z sees no pollution from y` receives `"set-by-y"` because the non-isolated run shares one process. Confirmed probe fact 1: non-isolated bun runs files lexicographically, so argument order never mattered — the mirrored pair is the stable red.
- Criterion 2a, `check crit2-rerun-meaning: 1 .../check-crit2-rerun-meaning-1796209165702-3200816.log`: red as designed — the green file's no-pollution case fails non-isolated (`Received: "polluted"`), so "a failing file still exits non-zero" cannot be told apart from a shared-process casualty on base.
- Criterion 2b, same log: red — the `-t`-matched case sees the polluter's module-top env write non-isolated (`filtered run exit` 1).
- Criterion 2c, same log: red — mid-run scan finds zero `--no-orphans` signature runners on base (`Expected: 1, Received: 0`).
- Criteria 2d/2e, same log: pass vacuously on base, as traced in the plan — the skip behavior only exists after the fix; their violation witness is 2c's inverted scan. One probe correction: the `--test-worker` shape cannot use the mid-run direct-runner scan because a bare worker invocation parks forever on its IPC channel with no output and no file argument visible in worker cmdlines (probed). The proof is the protocol-park witness: after 4 s there must be no `--no-orphans` signature process and no ordinary test output. Recorded under the implementation-notes rule as a proof-shape correction inside the same observation, not a means replacement.
- Criterion 3, `check crit3-git-ceiling: 1 .../check-crit3-git-ceiling-1796210427448-4179052.log`: red — the TMPDIR-in-worktree arm's `git rev-parse` succeeds (discovers the scratch worktree) where the probe requires the not-a-repository error; the control arm passes, guarding the probe.
- Criterion 4 module-top shapes: `check crit4-module-top-reds: 1 .../check-crit4-module-top-reds-1796210460651-38544.log` (upload-review-rejection: `upload-review-miniflare-oAj2Ep` left), `check crit4-media-range-red: 1 .../check-crit4-media-range-red-1796210492777-95204.log` (`upload-review-miniflare-tpwDHn` left), `check crit4-worker-response-moduletop-red: 1 .../check-crit4-worker-response-moduletop-red-1796210498392-101965.log` (`site-uBHzZu` left).
- Criterion 4 helper shapes: `check crit4-bootwithstaticbuild-red5: 1 .../check-crit4-bootwithstaticbuild-red5-1796210632149-228029.log` (throw surfaced at `bootWithStaticBuild` line inside the copied file, `site-motVcU` left), `check crit4-emdash-build-site-red: 1 .../check-crit4-emdash-build-site-red-1796210659888-260810.log` (both creates leak: `site-aC4e1K, site-5ovJyF` left), `check crit4-local-dev-deadline-red: 1 .../check-crit4-local-dev-deadline-red-1796210667502-266192.log` (`site-NQd1sy` left).
- Criterion 4 green-path leak: `check crit4-worker-response-green-red: 1 .../check-crit4-worker-response-green-red-1796210671804-267540.log` — one green worker-response run leaves exactly 3 `site-*` roots, reproducing the fork's #987 finding on this checkout.

## Implementation notes

- 2026-12-02 (check.fix, redone recorded model choice): design Q1-c's `--no-orphans` means is redone with review-B F1's named harm as new evidence. New fact the original decision did not weigh: under `--no-orphans` a detached grandchild dies within 500 ms of its parent's death *mid-run* (probed on bun 1.4.5 with a 15 s test file still executing: `$TMPDIR/noorphans-probe2` timeline, dead at the first sample), not only at run end. Consequence: browser-owner's real integration lanes — whose detached reaper must outlive its owner lane during the still-running test to sweep the browser — cannot ever pass under the re-exec (`check-obs3-detached-multifile` 3 fails, each burning a 120 s timeout; `check-obs3-browser-isolate-only` green under plain `--isolate`), and the swept-away reaper leaves real browser runtime dirs — the mechanism produces the leaks it exists to prevent. The decision's stated result "the leaf shows the three detached-child sites pass under the re-exec" is contradicted. Redone means: the re-exec drops `--no-orphans` (keeps `--isolate`) and the outer runner's death is enforced by one detached watchdog process scoped to the outer runner's direct children (`pkill -9 -P <outer>` when the outer pid dies) — the criterion-2c guarantee "no test runner survives the outer's kill" is preserved exactly, since the re-run inner runner is always the outer's direct child and `--parallel` invocations skip the re-exec entirely. Every other stated result of Q1-c stands: re-exec shape, exact-`test` guard, skip list, `/proc` fallback, first-in-preload placement, exits with child status. The means replacement is authorized by review-B's Handed-to-A routing of F1 ("A must weigh that evidence and resolve the conflict, preserving the brief's outer-runner kill guarantee").

- 2026-12-02 (planning): the criterion-2d `--test-worker` probe shape changed from a mid-run direct-runner scan to the protocol-park witness (no `--no-orphans` signature process, no ordinary test output) after probing showed a bare `--test-worker` invocation parks on IPC with the file argument absent from worker cmdlines. Same observation target, same violation it catches; the scan variant could never observe a positive.
- 2026-12-02 (planning): criterion-2a/2b gained polluter files after the first red run showed the unfixed base already exits non-zero on a failing file — without a cross-file pollution assertion those cases could not go red for the right reason.
- 2026-12-02 (planning): the copy-patch probe's import rewrite was restricted to the leading static import block after `worker-response`'s `WORKER_OBSERVER` template literal (which carries `import KitWorker from "./kit-worker.mjs"` as worker source text) was corrupted by a broader rewrite. Template-carried import strings are worker code, not module specifiers.

## Cost notes

- S3's probe pays one `green` install (`installs: ['.']`) per run; the copy probe runs once per verification, minutes-scale — accepted as the cheapest real boundary for the create-before-try shape.
- The worker-response count observation pays one full worker-response run (minutes). No restart boundaries needed: every probe is a single bounded child invocation.
