# Plan: timed-out-case-keeps-its-root

Base `AKROGON_BASE` 6e5e7585493288c9f97d6b5825984a6186b0a403. Test commit on the leaf branch: `45b630f73` (tests only, no product code). Worktree `/home/ivan/.akrogon/worktrees/framework/timed-out-case-keeps-its-root`. Logs below sit under this leaf's `implementation/` folder.

No model stage, no paid or live call, no credential. `akrogon status` prints no `Missing:` lines and the design names no variable. `grants: []`, so no count lines. Brief and design do not conflict.

## Read first

- `docs/reference-index.md`, then `.claude/hooks/AREA.md` lines 23 and 28 (preload sandbox, root `bunfig.toml` `[test] preload`).
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (the `bun:test` mode guard is the `try { afterAll(...) } catch { process.on('exit', ...) }` block).
- `.claude/hooks/tests/harness/temp-project-root.ts` (`saveVariable`, `restoreVariable`, `createTempProjectRoot`).
- `.claude/hooks/infrastructure/paths.ts:160` `activeWorkspace`, `:310` `resetWorkspaceCache`, `:314` `setTestSpecRoot`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts:147-153` (`rootSpecDir` reads `TAMDOMA_TEST_SPEC_ROOT`).
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:105` `publishSnapshot`, `lib/network-paths.ts:4` `networkControlRoot`.
- `.claude/skills/admin-satellite-discard/test/fixture.ts:207-246` `buildSite`, `:347` `createFixture`.
- `learnings/LESSONS.md`: 2026-09-26 shared-process ordering (`--isolate` is the authoritative signal), 2026-09-28 repo-root cache reset where env is reassigned, 2026-11-18 `afterAll` inside a throwing `beforeAll`.
- Gap: `.claude/guides/testing.md` says nothing about the preload or `createTempProjectRoot`. No other doc found.

## Bun behaviour observed at planning (bun 1.4.4, scratch probe, not committed)

- A preload `beforeEach` runs before a file's `beforeEach`, and a preload `afterEach` runs after a file's `afterEach`.
- A preload `afterEach` runs after a timed-out case. The timed-out body keeps running, and its continuation runs when its awaited promise resolves.
- `beforeEach` outside `bun test` throws "Cannot use beforeEach() outside of the test runner", the same way `afterAll` does.
- `bun test <dir>` skips files without `.test`/`.spec`/`_test`/`_spec` in the name. `bun test ./x.fixture.ts` runs the explicit file.
- `spyOn(namespace, 'export').mockImplementationOnce` intercepts calls through the module's live binding.
- Console output hides `(pass)` lines when `CLAUDECODE` is set. The JUnit reporter (`--reporter=junit --reporter-outfile=`) lists every case in declaration order, and a timed-out case carries `<failure type="TimeoutError">`.

## Decisions

- **D1 Per-case baseline (design 1).** Inside the preload's existing `try` block, beside `afterAll(removeSpecRoot)`: a `beforeEach` saves `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`, and an `afterEach` puts both back and calls `resetWorkspaceCache()`. The preload reuses `saveVariable`/`restoreVariable`, exported from `temp-project-root.ts` (DRY: today they exist only there). In a plain `bun --preload` process the first registration throws and the existing `catch` keeps its `process.on('exit')` removal.
- **D2 Owner-checked cleanup (design 2).** `cleanup()` restores the values it saved at create time only when `process.env.CLAUDE_PROJECT_DIR === root` and `process.env.TAMDOMA_TEST_SPEC_ROOT === join(root, '.spec')`. It always removes its folder and stays idempotent. No stack. Dependency, stated in the leaf: D2 is safe only with D1, because D1 resets env before the next case.
- **D3 Workspace cache (design 3).** `createTempProjectRoot` calls `resetWorkspaceCache()` after binding, and `cleanup()` calls it after restoring (inside the owner branch).
- **D4 Snapshot core (design 4).** New `publishSnapshotIn(specRoot, networkId, siteId, siteRoot, meta)` holds today's body. `publishSnapshot(networkId, siteId, siteRoot, meta)` keeps its signature and returns `publishSnapshotIn(rootSpecDir(), ...)`, so `TAMDOMA_TEST_SPEC_ROOT` stays honoured for every other caller (`deploy-core.ts`, `run-network.ts`, the tests listed by `grep -rn publishSnapshot`). The path segments stay in one place: `network-paths.ts` gains `networkControlRootIn(specRoot, networkId)` and `networkControlRoot` delegates to it with `rootSpecDir()`. `deployed-snapshot.ts` gains `deployedSnapshotRootIn(specRoot, networkId, siteId)` and `deployedSnapshotRoot` delegates to it.
- **D5 Discard fixture (design 4).** `buildSite` takes `specRoot` as its first argument and calls `publishSnapshotIn(specRoot, ...)`. `createFixture` passes its existing `specRoot` (`join(project.root, '.spec')`).
- **D6 Proof shape (design 5).** `late-case.test.ts` spawns `bun test --timeout=1000 --reporter=junit --reporter-outfile=<tmp> ./.claude/skills/admin-satellite-discard/test/late-case.fixture.ts` with `cwd` at the repo root, so the root `bunfig.toml` preload applies to the child. The fixture's case 1 spies `treeHash` once so that `createFixture` blocks on a promise only case 2 resolves. Case 1 then times out mid-setup with its root bound. Case 2 asserts env at its start equals the file baseline, binds its own root, releases case 1 and awaits case 1's finish (a promise resolved in case 1's `finally`). It then asserts its env and that no `workspaces/seo/satellite-network/late-case-network` folder exists under its spec root. The parent asserts per-case JUnit results `['TimeoutError', null]` and child exit 1. No sleep decides a result. The 1000 ms timeout is never a race, because case 1 cannot finish before case 2 starts.
- **D7 Open question: files that bind env in one case and rely on it later.** The preload hooks wrap each case's own hooks (observed order above). So a bind at file scope, in `beforeAll` or in `beforeEach` stays inside the baseline. Only a bind inside one test body that a later test reads breaks. The plan does not hunt for these statically. U3's `framework:verify` run finds them. Repair rule: move that bind into the file's `beforeAll`/`beforeEach` (the narrowest hook that keeps the case meaning), committed with a `Test-Change:` trailer naming the path, D7 and the failing log. Never weaken D1. A repair that would change an expectation stops the pass under implement-issue's locked-decision rule.
- **D8 Test-file path rule.** `src/test-files.ts` matches every owned harness and fixture path (`tests/` and `test/` dirs): `spec-sandbox-preload.ts`, `temp-project-root.ts`, `fixture.ts`. Their edits are the product edits of design decisions 1 to 4, not proof tests. Every implement commit touching one carries `Test-Change: <path> design decision <N> (forks/temp-root-restore.md Taken); no expectation changed`. Note for review: this plan reads "workers write and edit no test" as covering proof tests, not these design-owned harness files.

## Units and waves

| Wave | Unit | Owns | Shared test resource | Lands first |
|---|---|---|---|---|
| 1 | U1 harness: D1, D2, D3 | `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, `.claude/hooks/tests/harness/temp-project-root.ts` | none (temp dirs only) | none |
| 1 | U2 snapshot: D4, D5 | `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`, `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, `.claude/skills/admin-satellite-discard/test/fixture.ts` | none (temp dirs only) | none |
| 2 | U3 doc + full verify: D7 | `.claude/hooks/AREA.md` line 23, plus any file D7 repairs | clean verify worktree (akrogon-owned) | U1, U2 |

The run is not serial-solo, because wave 1 holds two units. Criterion 1 is green only once both wave-1 units land. U1 alone turns criteria 2 and 3 green.

Interfaces:
- `createTempProjectRoot(prefix: string): TempProjectRoot` unchanged (`{ root, cleanup() }`).
- `export function saveVariable(name: string): SavedVariable` and `export function restoreVariable(name: string, saved: SavedVariable): void` from `temp-project-root.ts`.
- `export async function publishSnapshotIn(specRoot: string, networkId: string, siteId: string, siteRoot: string, meta: Omit<SnapshotMeta, 'tree_hash'>): Promise<SnapshotMeta>`. Its first argument is a spec root (what `rootSpecDir()` returns), not a repo root.
- `export function networkControlRootIn(specRoot: string, networkId: string): string` and `export function deployedSnapshotRootIn(specRoot: string, networkId: string, siteId: string): string`.

Docs:
- `.claude/hooks/AREA.md:23` gains: the preload also restores `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` and resets the workspace cache after every case.
- No other agent or human doc is affected.

## Criteria, observations and conditions

### C1: a timed-out case does not change the next case's environment (#705)

- Boundary: a child `bun test` process over `late-case.fixture.ts`, using the real root preload, the real `createFixture` and the real snapshot write.
- Before: the next case starts with the timed-out case's root bound. The late body publishes into the next case's `.spec`, and the late `cleanup()` rebinds stale env.
- After: the next case starts at baseline and keeps its env and files.
- Product failure it catches: #705 (`test:satellite-update-discard` red under load).
- Test: `.claude/skills/admin-satellite-discard/test/late-case.test.ts` with `late-case.fixture.ts`.
- Command (brief's proof): `akrogon run-check --name c1 -- bun run test:satellite-update-discard`.
- Size: seconds (the case takes about 1.1 s, the suite under a minute).
- Rerun trigger: any edit to the preload, `temp-project-root.ts`, `deployed-snapshot.ts`, `network-paths.ts` or `fixture.ts`.
- Red on HEAD: `check-c1-head-1795063913960-3789720.log`. Child case 2 failed at "env at case start" with `CLAUDE_PROJECT_DIR` still `…/discard-update-4CvEyL`, and the parent got `['TimeoutError','Error']`.
- Green with the temporary prototype of D1 to D5: `check-c1-proto-1795063935267-3793827.log`.

Conditions, each shown red by a temporary break of the prototype (discarded before `45b630f73`):

| Condition | Decision | Case | Red under break |
|---|---|---|---|
| the next case starts at baseline after a timeout | D1 env restore | child case 2 "env at case start" | `check-break-d1-env-c1-1795063958643-3796126.log` (preload restore removed) |
| a late `cleanup()` does not rebind env under the next case | D2 | child case 2 "project root env after the late cleanup" | `check-break-d2-owner-c1-1795063960274-3796414.log` (owner check removed) |
| the late body's snapshot write does not land in the next case's root | D4, D5 | child case 2 "late snapshot write into the current root" | `check-break-d4-fixture-c1-1795063962256-3796898.log` (fixture passes `rootSpecDir()`) |
| `publishSnapshot` still honours `TAMDOMA_TEST_SPEC_ROOT` | D4 env caller | traced: the wrapper is one call with `rootSpecDir()`, and `.claude/workspaces/seo/satellite-network/test/deployed-snapshot.test.ts` and the other `publishSnapshot` tests exercise it in C4's run | n/a |

### C2: thrown or missing cleanup, late cleanup and nested roots under `--isolate`

- Boundary: `bun test --isolate` over one file with the real preload and helper.
- Before: a thrown or missing cleanup leaks its root into later cases, and a late cleanup rebinds the baseline over the current root.
- After: each case starts at the file baseline, a late cleanup only removes its folder, and nested roots restore in order.
- Test: the new cases in `.claude/hooks/tests/temp-project-root.test.ts`:
  - `test.failing` throw after bind, followed by its baseline case
  - a missing cleanup with a workspace selection, followed by a baseline case that also runs a late cleanup under a current root
  - a describe-scope root with per-case roots, followed by a baseline case
- Command (brief's proof): `akrogon run-check --name c2 -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts`.
- Size: seconds.
- Rerun trigger: any edit to the preload or `temp-project-root.ts`.
- Red on HEAD: `check-c2-head-1795063906535-3788253.log` (6 pass, 4 fail: env after a thrown case, workspace after bind, env after a missing cleanup, env after the scope root). The earlier `check-c2-head-1795063901773-3787629.log` is a load error from missing `node_modules`, fixed by the configured `setup`, not a test red.
- Green with the prototype: `check-c2-proto-1795063933960-3793748.log` (10 pass).
- The nested-in-order case passes on HEAD, because the save-and-restore order already works there. It guards D2's owner branch (row below).

| Condition | Decision | Case | Red under break |
|---|---|---|---|
| a case after a throw or a missing cleanup sees the baseline env | D1 env restore | "the case after a throw…", "the case after a missing cleanup…", "after the scope root cleans up…" | `check-break-d1-env-c2-1795063958795-3796242.log` |
| the next case sees a fresh workspace cache | D1 cache reset | "workspace selection after a missing cleanup" | `check-break-d1-cache-c2-1795063958958-3796326.log` |
| a late cleanup leaves the current root's env | D2 owner check | "project root env after a late cleanup" | `check-break-d2-owner-c2-1795063960428-3796532.log` |
| an owning cleanup still restores (nested roots in order, existing tests) | D2 owner branch | "a per-case root inside the scope root…", the two existing cleanup tests | `check-break-d2-nested-c2-1795063960594-3796631.log` (owner check never matches) |
| bind gives a fresh workspace selection | D3 bind reset | "workspace selection after binding a root" | `check-break-d3-bind-c2-1795063960761-3796717.log` |
| restore gives a fresh workspace selection | D3 restore reset | "workspace selection after the current root cleans up" | `check-break-d3-restore-c2-1795063960926-3796808.log` |

### C3: plain `bun --preload` processes keep working

- Boundary: a real `bun --preload spec-sandbox-preload.ts -e …` process. `gate-input-sources.test.ts:417,486,514` spawns this same shape.
- Before and after: exit 0, the spec root exists while the process runs and is gone after exit.
- Test: "a plain bun --preload process loads the preload and removes its spec root on exit" in `temp-project-root.test.ts`.
- Command: the C2 command.
- Size: seconds.
- Rerun trigger: any edit to the preload.
- Green on HEAD (it is a guard).
- Condition: hooks register inside the guard (D1). Red under break `check-break-c3-guard-c2-1795063962428-3797211.log`, where `beforeEach` was registered before the `try`: "Cannot use beforeEach() outside of the test runner".

### C4: `bun run framework:verify` passes in a clean worktree

- Boundary: the whole verify suite, about 105 files that set these values themselves.
- Property no smaller test proves: no file relies on env set in one case carrying into the next.
- Before: base `b510c9faa`, akrogon verify run 9c22d192, exit 0, 710 s (`readiness.yaml` proofs).
- Command: `akrogon verify` on the committed head after wave 2. It runs `framework:verify` in a clean verify worktree, as the base proof did. A run in the main checkout is not evidence.
- Size: about 12 minutes.
- Restart boundary: rerun `akrogon verify` on the unchanged head. Not a slow-run leaf beyond that.
- Rerun trigger: any product or D7 edit.
- A red case in a file outside this diff goes through D7 when its cause is cross-case env, otherwise through the lifecycle red-check rule with `akrogon verify --known-red`.

## Residuals (stated, not fixed)

- R1: late file writes through env by other suites' timed-out bodies, outside the discard fixture (design exclusion).
- R2: a leaked `setRepoRootOverride` is not reset by the preload (design exclusion).
- R3: within one case, two roots cleaned out of order (outer first) leave the inner's saved values, the outer root's paths, bound until the case ends. D1 resets them before the next case. This is the "no stack" trade the design took.
- R4: D2 compares both values. A case that rebinds `TAMDOMA_TEST_SPEC_ROOT` inside a root, then expects that root's `cleanup()` to restore within the same case, now keeps the rebind until the case ends. C4 finds any such case. The repair is the test's own explicit restore, under D7's trailer rule.

## Verification at implement end

1. Run `akrogon run-check --name c1 -- bun run test:satellite-update-discard`.
2. Run `akrogon run-check --name c2 -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts` (covers C2 and C3).
3. Run the configured `cheap` check.
4. Run `akrogon verify` (C4).

## Implementation notes (2026-11-19)

- D7 refined: a repaired bind may also move into the single case that reads it, not only into `beforeAll`/`beforeEach`, when the old setup bound once with `??=` in the first case and later cases read it (`deliverable-verification.test.ts`, `context-paging-walk.test.ts`). `client-voice-spine.test.ts` builds its memoized consumer in `beforeAll`. No expectation changed.
- C1 refined: `late-case.test.ts` spawns `bun test`, which the standing guard `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` bans in `.claude/skills/`. The locked criterion 1 requires that child run, so the guard's `EXCLUDED` set gets one owned entry, as two other files already have. Mismatch for review: the plan missed this guard. The design and brief are unchanged.
- C4 proof command corrected (recorded in `implementation/report.md`): plain `akrogon verify` runs only `checks` (cheap). `bun run framework:verify` is the configured `merge_checks` command, run by the merge turn's `akrogon verify --attempt <id>`.
