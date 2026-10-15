# Implementation report: scratch-lifetime

Base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77` (origin/main at pass start; refresh found the branch already current — no rebase needed). Committed head: `5b37540bf41de1e86ccf8564335d92c11451a2f3`.

Delegated run (`implement: subagents`): wave 1 = U1/U2/U3 in parallel worker worktrees, wave 2 = U4/U5; U6 observation run by A. U2 and U4 each took a follow-up worker pass (plan corrections below).

## Changed files and reasons

| Commit | Files | Reason |
|--------|-------|--------|
| `593e0340b` (planning) | csp-spine.test.ts, capture-failure-mode.test.ts, scratch-repo-lifetime.test.ts (new), spec-root-exit-probe.test.ts (new) | red proofs for criteria 1–3; probe input for criterion 4 |
| `40d6e56ec` (U1) | harness/scratch-repo.ts | criterion 2: try/catch removes mkdtemp root when symlinkSync/git-init throws, rethrows |
| `29c979160` (U2) | csp-spine.test.ts | criterion 1: runSpinePrep removes scratch on throw (cleanup + rethrow); callers register roots in pending drained in finally; freshness test embedDir in finally |
| `e4bf1dbb8` (U3) | capture-failure-mode.test.ts | criterion 3: prepareRun gains `pending`/`preSpawn`; scratch pushed at creation; main test drains pending in nested finally after expectNoNewEntries; comment corrected |
| `491cfcef3` (A) | capture-failure-mode.test.ts | corrected the committed criterion-3b planned test (see Corrections) |
| `22ea19093` (U5) | apply-change-routes, direct-variant-route, context-pages, audit-routes, context-delivery test files | criterion 5: afterAll removal of five module-scope roots |
| `74e87484f` (U2 follow-up) | csp-spine.test.ts | criterion 1 passing arm: `afterAll(() => fx.dispose())` — createFixtureRoot's `process.on('exit')` never fires under bun test |
| `d3b5ab3a7` + `83da68fba` (U4) | harness/spec-sandbox-preload.ts, spec-sandbox-paths.test.ts | criterion 4: `afterAll` removes tamdoma-hooks-spec-* root (exit handler was dead code under bun test); criterion 5: four tamdoma-spec-* roots removed in finally |
| `5b37540bf` (A) | csp-spine.test.ts | lint repair: forEach drain → for..of splice(0) |

## Worker returns (folded)

- U1 (`2ad2b486`): try/catch wrap; targeted test + typecheck green.
- U2 (`8a275f32`, `6620c04b`): prep cleanup + pending registration + freshness finally + `afterAll(fx.dispose)`; lifetime case green.
- U3 (`3debea96`): pending/preSpawn params + nested-finally drain; all three file tests green.
- U4 (`6d3e3c05`, `46b43b12`): preload afterAll + four finally removals; probe observations empty both arms. U4's first return flagged the dead `process.on('exit')` — verified independently by A and corrected via plan D5 (see Corrections).
- U5 (`77fa5f36`): five afterAll removals; all five files green.

## Commands and results

| Proof | Command | Commit | Result |
|-------|---------|--------|--------|
| Criterion 1 (throwing prep) | `akrogon run-check --name 'crit1' -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'` | 83da68fba | 1 pass, 0 fail (was red: leaked `csp-spine-bkZVzq`) |
| Criterion 1 (passing run) | `TMPDIR=$(mktemp -d) bun run test:csp-spine; find $D -mindepth 1` | 83da68fba | 19 pass 0 fail, leftovers 0 (wall ~1 s: fixture dist was warm; the run exercises every stage) |
| Criterion 2 | `akrogon run-check --name 'crit2' -- bun test ./.claude/hooks/tests/scratch-repo-lifetime.test.ts` | 40d6e56ec | 1 pass, 0 fail (was red: leaked `scratch-repo-life-jKyRuy`) |
| Criterion 3 | `akrogon run-check --name 'crit3' -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'removes'` | e4bf1dbb8 + 491cfcef3 | 2 pass, 0 fail (was red: unthrown preSpawn + 4 leaked `cfm-*`) |
| Criterion 3 (full file) | `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` | e4bf1dbb8 | 3 pass, 0 fail |
| Criterion 4 | `TMPDIR=$D bun test spec-root-exit-probe.test.ts` and `SPEC_ROOT_EXIT_PROBE=fail` arm; `find $D -name 'tamdoma-hooks-spec-*'` | d3b5ab3a7 | green run exit 0, red run exit 1, both leftovers 0 |
| Criterion 5 | `TMPDIR=$D bun test <file>` per named file; `find $D -mindepth 1` | 22ea19093 + 83da68fba | apply-change-routes 15 pass, direct-variant-route 6, context-pages 8, audit-routes 3, context-delivery 31, spec-sandbox-paths 11 — all exit 0, all TMPDIRs empty |
| Kept holders | `find /tmp /var/tmp/akr-1000 -name 'slot-scratch-artifact-*' -o -name 'effort-guard-artifact-*'`; `git diff 176e96f2d...HEAD \| grep` | 5b37540bf | no such dirs present; diff contains 0 references — untouched |
| Typecheck | `bun run hooks:typecheck` (in each worker + lane) | head | clean |
| Lint | `bun run lint` | 5b37540bf | clean of errors (2109 warnings/infos pre-existing baseline) |
| Verify | `akrogon verify` | 5b37540bf | `verify cheap: 0` — green; receipt written |

Check artifacts: `implementation/check-cheap-1792053429669-2490764.log` (green), `check-cheap-1792053353691-2450683.log` (the earlier lint red).

## Corrections during implement

1. **Plan D5 mechanism** (`process.on('exit')` → `afterAll` in the preload): `bun test` 1.4.3 never emits `exit`/`beforeExit` — proven by preload marker writes across green/red/`--isolate`/multi-file runs; `afterAll` fires in all of them. Criterion text unchanged; mechanism refined. Same evidence drove D2's `afterAll(() => fx.dispose())` addition (createFixtureRoot's exit-handler dispose is equally inert). Recorded in plan.md Implementation notes.
2. **Committed criterion-3b test** (test-proof exception): the planned form spawned real `prepareRun` children and planted the checkout marker while they ran — children hit the dirty-worktree refusal, orphaned `cfm-*` roots, and the marker dirtied the main test's tree. Corrected to `pending.push(mkdtempSync(...))` + marker + catch/drain with no children; commit `491cfcef3` carries the `Test-Change:` trailer citing real output.
3. **Lint repair**: U2's `pending.forEach(r => rmSync(...))` tripped `useIterableCallbackReturn` (the arrow returns rmSync's value); replaced with `for..of splice(0)` drain in `5b37540bf`.

## Known limitations

- SIGKILL leftovers stay with run-check run-root removal and akrogon reconcile (brief B) — by design.
- Other mkdtemp callers without removal remain under design 2a ("fix the known sites only"); notably `createFixtureRoot`'s `process.on('exit')` dispose is inert under `bun test` for every other caller too — flagged for a future leaf in plan.md Open limitations.
- Criterion 1's freshness-throw arm is proven structurally (same register-early pattern, now finally-scoped) plus by the full-run observation; no injection point exists inside a committed test body.
- A lesson is worth recording: `bun test` runs no `process.on('exit')` handlers — end-of-process cleanup needs `afterAll`. Left to A's lesson step if warranted.

## Unverified criteria

None — all five criteria proven with the listed commands and observations.

## check.fix (2026-10-15, repairs for review-B F1/F2)

Before: `06805b5d4eef58fde75815b84b8b25e7639938ed`. After: `81715a4b3bd83b680d2cf498ce5d1cb22b82e1b0`. Base unchanged at `176e96f2d`.

B handed two missing-proof-case Fixes. Repair: shared-function extraction so each lifetime case runs the exact cleanup code its main test runs, with red shown against pre-fix shapes:

- **F1 (criterion 1)**: `runFreshnessScenario(freshForms)` at module scope holds the freshness test's `scratchDir` + embed work + `finally` removal verbatim; the stage-4 test calls it with the real forms path; the new lifetime case feeds an unreadable forms path — real `verify-csp-freshness.ts` exits 1, `expect` throws after `embedDir` exists. Red on pre-fix shape (`rmSync` out of `finally`): leaked `csp-spine-fresh-embeds-SXU6Od` (`- Expected - 1 + Received + 3`). Green after restore. Note: an earlier draft nested the function inside `describe('stage 4')` — a `ReferenceError` masqueraded as the scenario throw and the test passed spuriously; moved to module scope after a debug probe caught it.
- **F2 (criterion 3)**: `runCapturePair(spec, assertions, preSpawnSecond?)` extracts the main test's control flow verbatim: `pending`/`statusBefore`/`dirty` snapshots, both `prepareAndRegister` calls inside `try`, `expectNoNewEntries` in `finally` then `drainPending` in a nested `finally`, spawned children awaited in an outer `finally` before drain. The main test passes its real assertions; the second-setup case forces the throw via `preSpawnSecond`; the new-entries case writes the checkout marker inside assertions after both children exit — no dirty-tree race (children never see the marker). Red shown against both pre-fix regressions: sequential `check; drain` leaked `cfm-tJ6DOE, cfm-fAXGpv`; setup calls outside `try` leaked 8 roots (2 caller roots across runs). Green after restore.

Commands (on `81715a4b3`):
- `akrogon run-check --name 'crit3-fix' -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` → 3 pass, 0 fail (real children now awaited: 6.5 s/12.7 s/12 s).
- `akrogon run-check --name 'crit1-fix' -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'scratch lifetime'` → 2 pass, 0 fail.
- `TMPDIR=$(mktemp -d) bun run test:csp-spine` → 20 pass, 0 fail, leftovers 0.
- `akrogon verify` → `verify cheap: 0`, green receipt on `81715a4b3` (`implementation/check-cheap-1792054305428-2904313.log`).
- `bun run hooks:typecheck` → clean; `bun run lint` → no errors.

Earlier red evidence recorded per run above; red-demo `cfm-*`/`csp-spine-fresh-embeds-*` leftovers were created inside run-check run roots and removed afterward.

## check.fix (2026-10-15, repairs for review-B F3/F4 from red merge attempt 3e0c72e5)

Before: `81715a4b3bd83b680d2cf498ce5d1cb22b82e1b0`. After: `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`. Base unchanged at `176e96f2d`.

- **F3**: the criterion-3 new-entries proof wrote `cfm-proof-marker.txt` inside the checkout; `scratch-root-inventory.test.ts` flags the write and the full merge verify failed. Replaced the marker with a `statusBefore` override on `runCapturePair`: a baseline missing the `!! node_modules/` line every checkout reports makes the real `expectNoNewEntries` observe one gained entry — same check-before-removal ordering, no checkout write. 3a call shape updated to the options object.
- **F4**: `spec-sandbox-preload.ts` now owns its spec root in both preload modes — `afterAll` inside `bun test` (exit handlers never fire there) and `process.on('exit')` when the `afterAll` registration throws in a plain `bun --preload` child. Fixes the `verification-gates.test.ts` spawned posttool runner (it exited 1 on `Cannot use afterAll() outside of the test runner`) and removes a per-process spec-root leak the unconditional `afterAll` left for every non-test consumer.

Red on rejected head `81715a4b3` (checked out before repair):
- `bun test ./.claude/hooks/tests/verification-gates.test.ts -t 'satellite token'` → `(fail)` with the afterAll error.
- `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts -t 'no scratch root'` → `(fail)` naming the two `cfm-proof-marker.txt` write sites.

Green on repaired head `f9c3599ff`:
- `akrogon run-check --name 'crit3-fix2' -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` → 3 pass, 0 fail.
- `akrogon run-check --name 'f4-fix' -- bun test ./.claude/hooks/tests/verification-gates.test.ts` → 34 pass, 0 fail; `spec-sandbox-paths.test.ts` → 11 pass, 0 fail.
- Plain-child mode observation: `TMPDIR=$(mktemp -d) bun --preload spec-sandbox-preload.ts -e 1` exits 0 and leaves zero `tamdoma-hooks-spec-*` roots; `bun test --preload` mode also leaves zero.
- Merge-command replay on `f9c3599ff`: `akrogon run-check --name 'verify' -- sh -c 'flock ... bun install ... && akrogon guard own-modules && sh -c '''bun run framework:verify'''` → `verify-stage framework:verify:fast exit_code=0`, `verify-stage framework:verify:core exit_code=0` (`implementation/check-verify-1792055144338-3578605.log`).
- `akrogon verify` → green receipt on `f9c3599ff` (`implementation/check-cheap-1792054834050-3475966.log`).
- `bun run hooks:typecheck` → clean.
