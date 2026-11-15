# Plan: update-fixture-portability

Brief: `issues/open/portable-framework-tests/update-fixture-portability/brief.md`
Design: `issues/open/portable-framework-tests/update-fixture-portability/design.md` — locked; this plan carries its decisions D1–D7 into concrete interfaces. No open questions in the design; the one flagged gap (every child process honoring inherited TMPDIR) is resolved by readiness proof E5, carried in design.md "States the change alters" — recorded as D5's note, not reopened.

## Read-first

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `MARKER_PATH` (line 15), `topSegment`, `isProtected`, `reservedPaths` (~line 296), `import.meta.main` guard (line 1089). Import is side-effect free; `default-browser-policy.ts` and `run-with-genesis.ts` already import it.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `git`, `gitTry`, `configRepo` (private), `publishRelease` re-export, `WORKTREE_ROOT`, `MARKER`.
- `.claude/skills/admin-factory-update/test/release-publisher.ts` — `publishRelease(dir, { drops })` → `buildReleaseCommit`.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — `RELEASE_DROPS = ["issues", ".github/workflows/release-branch.yml"]`.
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the import-loop runner; proof test copies it alone (stays import-free of project modules).
- `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — existing proof test; new cases added at plan time (committed).
- `.claude/skills/admin-factory-update/test/{bun-pin-drop,project-wrangler,transition-single,transition-five}.fixtures.ts` — the four live-tree fixtures.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` — `section` runner + `workflowStep` to split.
- `learnings/LESSONS.md` — relevant: 2026-10-15 `process.kill(0, sig)` kills the whole process group (sweep must parse each dir's pid, never signal 0); 2026-09-26 spawnSync blocks the event loop (no signal handlers in the runner); 2026-09-13 `bun test <path>` needs `./` prefix.

## Decisions

- **D1** — `RESERVED_PATHS: readonly string[] = [MARKER_PATH, ".spec", "issues"]` exported once from `run-factory-update.ts`. `isProtected` becomes `p === MARKER_PATH || RESERVED_PATHS.indexOf(topSegment(p)) !== -1 || excluded.has(p)`; `reservedPaths` collects `p === MARKER_PATH` exactly or `RESERVED_PATHS.indexOf(top) !== -1` → `found.add(top)`. Identical output: verified by `refusals.fixtures.ts`, `protected-paths.fixtures.ts`, `reserved-marker.fixtures.ts` run green on the draft (checks `refusal-fixtures-baseline`, `refusal-fixtures-tail`, `protected-reserved-checks`: 0). No behavior change; `incomingReserved` untouched.
- **D2** — `fixture-harness.ts` gains: `class FixtureSkip extends Error` with `name = "FixtureSkip"` (the runner matches `error.name` by literal, so both sides carry the one name); `cloneShared(src, dest)` = `git clone -q --shared --no-checkout src dest` run from `path.dirname(dest)`; `cloneSharedFramework(frameworkDir, checkout)` = `cloneShared(WORKTREE_ROOT, …)` + `configRepo` + `git checkout -qB main <checkout>` (`"HEAD"` for bun-pin-drop/project-wrangler, the pinned `OLD_BASE` for transitions); `publishFixtureRelease(dir)` = `publishRelease(dir, { drops: [...RELEASE_DROPS, ...RESERVED_PATHS] })`; `requirePinned(dir, commits)` = `git cat-file -e <sha>^{commit}` per sha, throws `FixtureSkip("pinned commit absent: <sha>")` naming the first absent. Harness re-exports `RESERVED_PATHS` (identity, not a copy — proof test asserts `toBe` identity).
- **D3** — `run-fixtures.ts` resolves `logDir` and `systemTmp` before touching `process.env.TMPDIR`; sweeps `<systemTmp>/factory-update-run-<pid>` siblings whose parsed numeric pid is dead (`process.kill(pid, 0)` throws `ESRCH` → dead; any other code → alive; own pid and unparseable names skipped); creates `factory-update-run-<process.pid>`; sets `process.env.TMPDIR` to it before the import loop; `finally` removes the root after pass or fail. Catch branch: `error.name === "FixtureSkip"` (literal twin constant) → `SKIP <file>: <message>` to stdout and a skip count; anything else → existing FAIL path. Summary line `P passed, S skipped, F failed` always printed; `N fixture file(s) failed: …` kept when F > 0; exit 1 iff F > 0. Header gains the temp/skip contract and the line that nothing configured runs a fixture alone.
- **D4** — the four fixtures replace `git clone -q <LIVE> frameworkDir` (+ their `checkout`/`config` lines) with `cloneSharedFramework(frameworkDir, …)` and `requirePinned`; consumers clone `git clone -q --shared frameworkDir consumerDir` (plain clone of a shared clone copies nothing because all objects resolve through alternates). `publishRelease(frameworkDir)` → `publishFixtureRelease(frameworkDir)` in all four; bun-pin-drop additionally publishes the old chain's parent release identically via `update-ref refs/heads/release <PUBLISHED_RELEASE>` then `publishFixtureRelease` — wait, no: bun-pin-drop keeps `git update-ref refs/heads/release PUBLISHED_RELEASE` then calls `publishFixtureRelease` (builds on `main` = cloned leaf head with prev = that ref). bun-pin-drop passes `[PUBLISHED_RELEASE, RELEASE_GENESIS]`; project-wrangler `[OLD_BASE]`; transition-single `[OLD_BASE]`; transition-five `[OLD_BASE]`. bun-pin-drop's header line states full framework history as its supported environment. All later fixture code unchanged (assertions, remotes, installs).
- **D5** — `release-strip.fixtures.ts`: `class SectionSkip extends Error` (`name = "SectionSkip"`); `section` prints `SKIP <name>: <reason>` on `error.name === "SectionSkip"` and never pushes to `failures`. `workflowStep` splits into `workflowShape` (marker check first: `existsSync(WORKTREE_ROOT/.claude/installed-release)` → throw `SectionSkip`; then `existsSync(workflowAbs)` → named Error if missing; then the unchanged yaml assertions against `EXPECTED_RUN = "bun " + BUILDER_REL`) and `builderCheck` (disposable repo, runs `EXPECTED_RUN` literal; the copied workflow file is now written inline `name: release branch` since WORKTREE_ROOT may not hold it). Sections renamed `workflow-shape` and `builder-check`.
- **D6** — `run-fixtures-proof.test.ts` gains four cases (committed): skip-count, plain-error-still-fails, run-root/TMPDIR/log, failing-run removal. `runCopied` gains an `env` param. New `fixture-harness-proof.test.ts` (committed): RESERVED identity + contents, `cloneSharedFramework` alternates + checkout ref, `publishFixtureRelease` reserved-path absence, `requirePinned` FixtureSkip name + first-absent sha. Both committed at `fcf42d1847` with `Test-Change` trailers.
- **D7** — proof commands: `bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` (the `./` prefix is required, lesson 2026-09-13); the consumer-shaped and depth-1 suite runs are direct `bun run test:factory-update` invocations (the product behavior the criteria name).

## Checklist

| # | Path | Criterion | Wave |
|---|------|-----------|------|
| 1 | `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` | 2 | W1 |
| 2 | `.claude/skills/admin-factory-update/test/fixture-harness.ts` | 2,3,4 | W1 |
| 3 | `.claude/skills/admin-factory-update/test/run-fixtures.ts` | 4,6 | W1 |
| 4 | `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` | 5 | W1 |
| 5 | `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` | 1,2,3,4 | W2 |
| 6 | `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` | 1,2,3,4 | W2 |
| 7 | `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` | 1,2,3,4 | W2 |
| 8 | `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts` | 1,2,3,4 | W2 |

Waves: **W1 = U1 {run-factory-update.ts}, U2 {fixture-harness.ts}, U3 {run-fixtures.ts}, U4 {release-strip.fixtures.ts}** — four disjoint files, no shared test resource (U2's unit proofs committed already; W1 has 4 units but the skill caps a wave at 3 → split as W1a {U1, U2, U3} + W1b {U4}, or run all four serially; pick W1a {U1,U2,U3}, W1b {U4} since U4 is the least entangled). **W2 = U5–U8 {the four fixtures}** — all depend on U2's helpers; disjoint files, but each runs a real suite under the shared `test:factory-update` glob — path-disjoint, wave-able at 3 + 1. W1b {U4} and W2 can merge only if U2 lands first; simplest schedule: W1a {U1,U2,U3}, W2 {U4,U5,U6}, W3 {U7,U8}.

Doc lines: `bun-pin-drop.fixtures.ts` header gains the supported-environment sentence; `run-fixtures.ts` header gains temp/skip contract. No other doc or agent file is affected (checked `admin-factory-update/SKILL.md`, `docs/`, guides: nothing describes these fixtures).

## Done-criteria proofs

Each criterion's proof, size, rerun trigger, and its checked conditions (each condition got a case shown red at planning by a discarded violating edit; "traced" means the value cannot reach the violation).

### C1 — consumer-shaped suite exit 0; four pass or SKIP; framework checkout all pass

- Observation: real `bun run test:factory-update` at repo root. Boundary: the suite itself.
- Proof commands: (a) in the worktree `akrogon run-check --name suite-worktree -- bun run test:factory-update` — all four pass, no SKIP; (b) in the consumer shape below, same command — exit 0.
- Consumer shape build (scratch under `$TMPDIR`, path contains a space): `git clone -q --shared --no-checkout <worktree> "<scratch>/consumer shape/tree"`; `git checkout -q main`; add `.spec/state/x.md`, `.claude/installed-release`, `consumer/file.md`; `git rm .github/workflows/release-branch.yml`; commit; `bun install --frozen-lockfile --backend=copyfile`; then `bun run test:factory-update` from that dir.
- Size: hours (real installs in ~65 fixtures). Rerun trigger: leaf head changes.
- Red recorded: `check proof-tests-red-at-base: 1` (runner lacks skip/root features); R-A draft publish carried `.spec/state/x.md` + `.claude/installed-release` into release `8f71a90e` (would produce the reserved refusal the updater fixtures prove); R-C base run `FAIL workflow-step: ENOENT`.
- Conditions checked: *a fixture release must not carry reserved paths* → harness case "carries no reserved path", red V7 `check v7-no-reserved-drops: 1` (drops without RESERVED shipped the marker). *SKIP only when the commit is absent* → traced: `requirePinned` throws only on `cat-file -e` failure; in a full-history clone it cannot skip; the skip-name check is `error.name` equality (V8 `check v8-skip-wrong-name: 1` shows a wrong name degrades to FAIL, and V1 `check v1-skip-name-mismatch: 1` shows the runner literal must match).

### C2 — fixture releases carry no `.spec/`, `issues/`, marker; one exported record read by both sides

- Observation: `git ls-tree -r --name-only <release>` on a release built by `publishFixtureRelease` from a consumer-shaped clone, plus identity of the record.
- Proof: `fixture-harness-proof.test.ts` cases "reserved record is one object shared with the updater" (`toBe` identity + contents) and "fixture release … carries no reserved path". Command: `bun test ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`.
- Size: seconds. Rerun trigger: edits to helper or `run-factory-update.ts`.
- Red recorded: `check proof-tests-red-at-base: 1` (`Export named 'FixtureSkip' not found` — file dies at import); V7 (no reserved drops → marker shipped); V11 `check v11-reserved-dup: 1` (hardcoded duplicate list fails `toBe` identity — proves the one-record condition catches drift-by-copy).
- Conditions: *refusal behavior unchanged* → `isProtected`/`reservedPaths` semantics preserved (D1); proven by refusals/protected-paths/reserved-marker fixtures green on the draft; violation would be dropping `.spec`/`issues` — the refactor is textually equivalent and those suites would go red, run at implement end. *fixture release drops reserved* → case + V7. *one record* → identity case + V11.

### C3 — no fixture copies the object store; fixture root holds working trees, not `.git/objects`

- Observation: `.git/objects/info/alternates` exists in the helper clone and resolves real objects; a consumer clone of a shared clone inherits alternates.
- Proof: `fixture-harness-proof.test.ts` case "cloneSharedFramework shares objects and checks out main at the asked ref" (alternates exists, target exists, `cat-file -t HEAD` resolves, `main` == asked ref). Suite runs in C1 corroborate end-to-end.
- Command: same `bun test` file. Size: seconds.
- Red recorded: V10 `check v10-no-shared: 1` (clone without `--shared` → no alternates file).
- Conditions: *main resolves to the asked ref* → same case asserts `rev-parse main === OLD_BASE`; V9 `check v9-checkout-ignored: 1` (checkout arg dropped → main at source HEAD, fixture would silently test the wrong base). *shared clone of shared clone resolves* → readiness proof (0 local packs, 108 KB) + `git(cat-file)` through two alternates layers exercised by the suite run.

### C4 — absent pinned commit → named SKIP, counted separately; other errors still FAIL; depth-1 run reports all four

- Observation: runner stdout `SKIP <file>: <reason>`, summary counts, exit code.
- Proof: `run-fixtures-proof.test.ts` cases "a fixed-name skip reports SKIP counted apart from PASS and FAIL" (status 0, `SKIP a-skip…: pinned commit absent: deadbeef0123`, `1 passed, 1 skipped, 0 failed`) and "a plain error still reports FAIL and fails the run" (status 1, `1 passed, 0 skipped, 1 failed`). `fixture-harness-proof.test.ts` case "requirePinned throws FixtureSkip naming the first absent commit". Depth-1 command: `git clone -q --depth 1 file://<worktree> <scratch>` then `bun run test:factory-update` in it — output names `SKIP bun-pin-drop.fixtures.ts` etc. with their shas (no claim on exit code). Size: minutes.
- Red recorded: `check proof-tests-red-at-base: 1` (skip case exit 1, no SKIP line; fail case missing counts line); R-B depth-1 crash `git cat-file -t 16d679d841… failed (status 128)` at base.
- Conditions: *only `FixtureSkip`-named errors skip* → V1 (runner name constant wrong → FAIL, exit 1); V8 (harness name wrong → FAIL). *non-skip errors still fail* → V2 `check v2-broad-skip-catch: 1` (catch-all-as-skip → planted error skipped, exit 0). *first absent commit named* → `requirePinned` iterates in order, asserts message contains the planted zero sha (second commit `OLD_BASE` present, so the thrown sha is provably the first absent). *skip doesn't stop later files* → skip case asserts `PASS b-ok.fixtures.ts` after the skip. *depth-1 reaches the check before checkout* → `requirePinned` runs before `git checkout -qB main OLD_BASE` per D4; traced ordering inside the fixture (checkout at absent sha would itself fatal — the check must precede it).

### C5 — installed consumer → named SKIP for the shape check; builder check runs in both shapes; no-marker + missing workflow fails

- Observation: `release-strip.fixtures.ts` section output per shape.
- Proof commands (direct fixture runs in the built shapes): S1 marker + no workflow → `SKIP workflow-shape: installed consumer…` + `PASS builder-check`, no `PASS workflow-shape`. S2 marker + stale workflow copy → identical output. S3 no marker + no workflow → `FAIL workflow-shape: … missing in a framework checkout`. Size: minutes each (real update cycles in the other sections).
- Red recorded: base runs — S1 `FAIL workflow-step: ENOENT`; S2 `FAIL workflow-step: publish step with a run command not found`; S3 `FAIL workflow-step: ENOENT` (missing-workflow failure exists at base, kept by the split). Violation demos: marker-inverted → S2 produced `FAIL` not `SKIP`; missing-workflow-thrown-as-skip → S3 produced `SKIP` + overall `release-strip-ok` (exactly the forbidden report). Both scratch demos, discarded.
- Conditions: *stale copy must not be read* → marker checked before `existsSync(workflowAbs)` (order traced: the marker predicate is the first statement of `workflowShape`; both shape demos confirm SKIP on absent and stale). *builder runs in every shape* → `builderCheck` is its own `section`, unreachable from `workflowShape`'s throw. *no-marker missing → FAIL* → S3 violation demo (SectionSkip on missing → suite green: would let a release publish with no shape check). *stale-copy-skip equivalence* → the marker decision depends on no file contents (traced: only `existsSync` on the marker).

### C6 — per-run root under TMPDIR; removed on pass and fail; log outside; dead-pid sweep; live root never removed

- Observation: filesystem before/during/after a spawned copied-runner run, plus the runner's printed log path.
- Proof: `run-fixtures-proof.test.ts` cases "fixture temp dirs land under the run root, the root is removed, the log stays outside" (fixture's `tmpdir()` matches `factory-update-run-\d+`, planted dead root gone, planted live root + `kept.txt` intact, no leftovers but the live root, log under `<host>/factory-update-tests/` outside the root, `log:` line printed) and "a failing fixture's run root is removed too" (status 1, same tmpdir assertion, zero leftovers).
- Command: `bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts`. Size: seconds.
- Red recorded: `check proof-tests-red-at-base: 1` (fixture tmpdir = host root, no run root). Violation reds: V3 `check v3-no-tmpdir: 1` (no TMPDIR set → fixture temp outside root); V4 `check v4-no-fail-removal: 1` (remove-on-success-only → failing run leaves root + probe dir, 3 leftover entries); V5 `check v5-live-swept: 1` (alive-condition inverted → dead root survives / live root removed); V6 `check v6-log-inside-root: 1` (TMPDIR before logDir → log inside root, exit nonzero on assert).
- Conditions: *children inherit TMPDIR* → traced: `spawnSync`/`execFileSync` inherit `process.env` by default; fixtures never strip TMPDIR (checked: no fixture sets it — design D). *dead-pid sweep only* → pid parsed from name digits; `Number.isNaN` guard; own pid skipped; `process.kill(pid, 0)` per entry (never `kill(0)`, per the 2026-10-15 lesson); `ESRCH` is the dead test (EPERM/anything else → alive). *signals leave the root* → accepted by design: the next run's sweep removes it (design Q3 reasoning; no signal handler, fixtures block in `spawnSync`). *log outside root* → `logDir` computed from `tmpdir()` before TMPDIR assignment (D3); V6 red. *root of a live run never removed* → live-root case asserts `kept.txt` survives; V5 red.

## Implementation notes

- 2026-11-14 (check.fix, merge repair F2): verify-aliases flags any tracked `*.test.ts` new since `AKROGON_BASE` that no `framework:verify` step's `bun test` reaches. New criterion-proof files must be wired into the verify closure, not only invoked by leaf proof commands. `fixture-harness-proof.test.ts` was wired by adding `test:factory-update-proofs` to `framework:verify:rest-b` after `test:factory-update`: `bun test --timeout=30000 --isolate` over `run-fixtures-proof.test.ts` then `fixture-harness-proof.test.ts` as two sequential invocations. The single-invocation form ran the files concurrently and `fixture-harness-proof`'s shared-clone checkouts hit bun's 5s test timeout (12.7s observed sequential); sequencing matches the D7 proof command's shape and `--timeout=30000` covers lane load. `run-fixtures-proof.test.ts` predates the base so it stays leaf-run only outside this step, though the step includes it because the D7 command names both files.

## Env, grants, lessons

- `akrogon status`: `env_names: []`, `Missing:` none. No credentials. Fixtures use the real npm registry (free, design F1) — no grant needed.
- No lesson additions: the mechanisms fixed are covered by existing fixture proofs; nothing reusable beyond existing lines.
- Note for review: brief criterion 4's "no claim on that run's exit code" vs runner exit 1-on-fail: a depth-1 run may see unrelated FAILs (e.g. `release-strays` reads `WORKTREE_ROOT` fine, but fixtures needing non-head history behave as designed SKIPs); the proof records SKIP lines only, matching the criterion.
