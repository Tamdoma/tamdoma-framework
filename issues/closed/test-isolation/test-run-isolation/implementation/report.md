# Implementation report: test-run-isolation

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc` (origin/main at implement-end refresh). Committed head: `7c9bb7657be74257f209aa8c783b12c6319ad3bf`.

Refreshes: one at pass start (53cb97a4ca base c87d6f386f → 569416dd11 base 6c2384f51f, clean) and one at implement end (base 6c2384f51f → d26110e937, clean rebase of 6 commits, head e0baebad35 before the lint repair).

## Changed files and reasons

| commit | file(s) | why |
|---|---|---|
| 17fcd86c04 | `.claude/hooks/tests/test-run-isolation.test.ts` | A's correction of one wrong expectation in the planned test (worker mismatch evidence): the z-set scratch fixture chdir'd itself at module top and asserted cwd unchanged in its own test body; bun 1.4.5 never resets cwd between module evaluation and test execution in any mode (probed single-file isolated: `CWD-IN-TEST: /`), so the assertion was impossible even under perfect isolation. The cwd leg is now cross-file — y chdirs, z (which never chdirs) asserts — same criterion-1 condition. Shown red on the unfixed base (`set-by-y` crosses file boundaries non-isolated) before commit. Carries `Test-Change:` trailer. |
| 6e26d7d89d | `.claude/hooks/tests/harness/spec-sandbox-preload.ts` | D1+D2: re-exec block first (plain `bun test` re-runs as `bun test --isolate --no-orphans <args after test>`, exits with the child status; skip list `--isolate`/`--no-isolate`/`--test-worker`/`--parallel`/`--parallel=*`; silent no-op without `/proc/self/cmdline`), then `GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())` overwrite. |
| 3e463418fc | `dev-cf-workers-deploy/test/emdash-build-site.test.ts`, `media-range.test.ts`, `upload-review-rejection.test.ts` | D3 sites S3/S4/S5: roots created before their protection now sit inside it (nested-try + holder for S3 keeping the probe anchor; bootModule hoist for S4/S5). Three `Test-Change:` trailers. |
| bc7c915794 | `dev-build-astro/test/emdash-kit/worker-response.test.ts`, `local-dev-deadline.test.ts` | D3 sites S1/S2/S6: bootModule hoist over the module-top boot region; `bootWithStaticBuild` roots drain in the existing `afterAll(..., 60_000)` after worker stops with inline dispose in the create-to-push window; `slowFixture` edit wrapped. Two `Test-Change:` trailers. |
| e0baebad35 | `_shared/libraries/fixture-install/index.mjs` | D4: the exit-handler comment now states its real scope — runs under node and plain `bun` callers, never under `bun test`. Comment-only. |
| 7c9bb7657b | `dev-cf-workers-deploy/test/emdash-build-site.test.ts` | Repair of the cheap-verify lint red (`noAssignInExpressions` at lines 132/135): the object-literal holder fill became plain statements, same protection order, probe anchor and test body unchanged, probe re-verified green before commit. `Test-Change:` trailer. |

No empty commits. All worker worktrees removed (`git worktree remove` on u1/u2/u3/u4).

## Commands run with results

Done-criterion proofs, final runs on committed head `7c9bb7657b` after the implement-end rebase (re-run per the rerun rule; the pre-rebase green runs are cited where noted):

- Criterion 1: `akrogon run-check --name crit1-final -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "fresh global"` → `check crit1-final: 0 .../check-crit1-final-1796220696005-700362.log`. Wall: seconds.
- Criterion 2: `akrogon run-check --name crit2-final2 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "failing file|filter|killing the outer|one runner|test-worker|never re-run"` → `check crit2-final2: 0 .../check-crit2-final2-1796220711406-700477.log`. Wall: ~15 s.
- Criterion 3: `akrogon run-check --name crit3-final2 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation-git-ceiling.test.ts` → `check crit3-final2: 0 .../check-crit3-final2-1796220711578-701600.log`. Wall: seconds.
- Criterion 4: `akrogon run-check --name crit4-final2 -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts` → `check crit4-final2: 0 .../check-crit4-final2-1796220715561-701719.log`. All 7 probes pass (6 inject sites + green-run count). Wall: ~4 s — verified non-vacuous: the worker-response green run inside it runs 14 real tests (a direct plain run of the same file passes 14/14 in 4.6 s wall).
- Criterion 5: no test (design-locked); the comment is in `.claude/skills/_shared/libraries/fixture-install/index.mjs` above `process.on('exit', dispose)`.

Earlier green runs folded in: `crit1-green-u1` (0), worker-reported `u1-crit2`/`u1-crit3` (0), `u2-*` (8/8 exit 0 incl. selftest 14 pass), `u3-*` (6/6 exit 0 incl. both selftests).

Checks: `akrogon verify` → first run red on `lint` (`noAssignInExpressions` ×2 in emdash-build-site.test.ts, caused by the leaf diff — repaired at 7c9bb7657b as above); second run `verify leaf 7c9bb7657be74257f209aa8c783b12c6319ad3bf: green`, receipts `check-setup-1796220806047-738658.log` (0) and `check-cheap-1796220844097-738658.log` (0). Cheap wall: ~6 min. Notably `test:browser-owner` passes inside cheap verify because the script carries `--isolate` explicitly (no re-exec, no `--no-orphans`).

No paid launches, no live external services: no `env AKROGON_SESSIONS` budgets needed (all proofs local, Miniflare loopback-only).

## Implementation-report observations (brief-mandated)

1. **538f99ce31 failing order, both orders, plain runs.** Pre-fix (unfixed preload, at lane head before U1 landed): forward order `phase-advance-decisions checkpoint-skip declared-output-window` → exit 1, **187 pass / 2 fail** (`check-obs1-order-forward-1796215119817-2389810.log`); reverse order → exit 0, **189 pass / 0 fail** (`check-obs1-order-reverse-1796215134056-2397634.log`). Post-fix: forward → exit 0, **189/0** (`check-obs1-order-forward-fixed-1796215498443-2516091.log`); reverse → exit 0, 189/0 (`check-obs1-order-reverse-fixed-1796215511966-2518112.log`). The order-dependent failure reproduces on the pre-fix head and is gone after. Wall ~11 s each.
2. **Q2 cover list with TMPDIR inside a git worktree** (scratch repo `$TMPDIR/obs2-worktree-repo`, TMPDIR pinned inside the run command because `akrogon run-check` overwrites TMPDIR with its own scratch — see known limitations): all six files pass — `step-commit` 0, `held-files` 0, `posttool-skill` 0, `run-with-root-state-guard` 0, `run-with-checkout-guard` 0, `repo-paths` 0 (`check-obs2-real-*` logs). An earlier pair of runs that set TMPDIR only outside run-check was invalid evidence (never reached the test) and is discarded.
3. **Detached-child sites under one plain multi-file run** (`run-with-root-state-guard.test.ts` + `browser-owner.test.ts`, `check-obs3-detached-multifile-1796215927916-2532281.log`, wall 373 s): root-state-guard 30/30 pass. browser-owner: 50 pass, **3 fail** — the three cases whose lane is SIGKILLed or exits while a detached reaper must survive it. Mechanism probed: under `--no-orphans` a detached grandchild dies when its spawning lane dies *mid-run* (probe: alive before lane kill, dead 1.5 s after; not just at run end), so the reaper cannot survive to sweep, and each case waits out its 120 s runtime-dir timeout. The same file passes fully green under plain `bun test --isolate` (no `--no-orphans`; `check-obs3-browser-isolate-only-1796216821695-2665825.log`, wall 855 s) and inside the cheap verify (scripted `--isolate`, 16 s lane time). Consequence: the design's detached-child trade-off reaches further than charting recorded — it kills detached children at parent death mid-run, not only at run end. `local-dev.ts`: driven through its test files; its children are killed at run end by design.
4. **Temp-folder count around one green worker-response run**: before 0 `site-*` roots, after 0 (`check-u2-green-count-1796219852580-163255.log` green; the delta assertion is inside the test). Independently reproduced: plain run of the file with a pinned TMPDIR passes 14/14 and leaves 0 `site-*` directories. On the unfixed base the same count grew by exactly 3 (red-first `check-crit4-worker-response-green-red`).
5. **Signpost 3a timing.** Same three files as observation 1, same host: pre-fix wall 11 s (exit 1) / 12 s (reverse); post-fix wall 11 s and 10 s. No measurable slowdown for this file set — the process-per-file cost is dominated by bun startup of the outer run for a three-file set; larger sets will scale roughly linearly with file count, which this record does not bound (it is a record, not a bound, per design).

## Known limitations and unverified criteria

- **`akrogon run-check` overwrites TMPDIR** (`scratchEnv` in its source) with the run folder, so any observation needing a pinned TMPDIR must set it inside the checked command (`sh -c 'TMPDIR=... bun test ...'`). The obs2 evidence does exactly that; two earlier discarded runs did not.
- **Mismatch recorded for review (locked-decision conflict):** design Q1-c records "the leaf shows the three detached-child sites pass under the re-exec." browser-owner's SIGKILL/SIGTERM-lane cases do not pass under the re-exec chain (observation 3) because `--no-orphans` kills detached children at parent death mid-run, not only at run end. The leaf ships the locked `--no-orphans` re-exec unchanged — the failure exists only on ad-hoc plain `bun test` invocations of that file; the scripted lane (`test:browser-owner`, `--isolate`) never re-execs and stays green in cheap verify. Repairing the ad-hoc shape would require dropping or weakening `--no-orphans`, which violates criterion 2c's kill guarantee — a locked-decision change this seat does not make. The brief's per-site-statement fallback covers it: the children are killed by design.
- **`ponytail.md` read-first:** workers could not find it in the repo (it lives in the implement-issue skill folder, not the checkout). Non-blocking; A holds it.
- **bootWorker-internal half-created workerDir leak** (noted by U3): a `Bun.build` failure inside `bootWorker` after its own mkdtemp still leaks — pre-existing, outside the design's site list, untouched per scope.
- No unverified criteria. All done-criteria proven on the committed head; criterion 5 is review-read per design.

## Test files

All test edits carry `Test-Change:` trailers: 17fcd86c04 (proof correction), 3e463418fc (3 files), bc7c915794 (2 files), 7c9bb7657b (lint repair). No existing expectation changed in any of them; the trailers state sources and reasons per commit.

## check.fix round 1 (2026-12-02, review-B F1)

Finding: review-B F1 — `--no-orphans` in the re-exec kills detached grandchildren mid-run, breaking browser-owner's real cleanup (three existing tests fail with 120 s timeouts under plain `bun test` vs a green 14.6 s explicit-`--isolate` run).

Repair (handed to A as a recorded model choice in conflict with locked Q1-c; redone with the named harm as new evidence, recorded in plan.md `## Implementation notes` dated 2026-12-02): the re-exec drops `--no-orphans` (keeping `--isolate`) and re-implements criterion 2c's outer-death guarantee as a supervisor shell (`sh -c` script inside the same `spawnSync`) that births the inner runner as its own child (exact pid from `$!`, no scan, no scan race), kills exactly that pid when `/proc/<outer>/task/<outer>/children` reads empty (empty at death for zombie and reaped outer alike — `kill -0` is zombie-blind and a post-mortem `pkill -P` is a proven no-op because reparenting precedes any scan), and exits with the inner's status on normal completion. Probed mechanism facts: detached grandchild dies within 500 ms of parent's death mid-run under `--no-orphans` (the harm); `kill -0` succeeds on zombies; `pkill -9 -P` after parent death never reaches reparented children; `/proc/<pid>/task/<pid>/children` reads empty at death; scan-and-track watchdogs race the proof's ~950 ms kill.

Repair commits: before (reviewed head) `f95cdf5818` on base `d26110e93704474a205e8c2e7d4213433b8c2ebc`; after (pre-rebase) `1002668e52` = test-witness correction `cbb910970d` (A, red evidence below) + worker repair `1787afcb23` (U5, brief-5). The witness correction re-witnesses the re-exec signature as the parent chain (no `--no-orphans` string anywhere): its red evidence is the four consecutive red `u5-crit2-kill` runs (`check-u5-crit2-kill-1796225822753-3308757.log` and the three following) — the corrected witness correctly detected the broken intermediate watchdog implementations ("survivor" invariants caught in every run before the supervisor form landed).

Proof on the final rebased head `e836573aa5` (base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, refreshed from prior base `d26110e937`):
- F1 acceptance boundary: `check u5-browser-owner-f1: 0` (`check-u5-browser-owner-f1-1796229148144-193741.log`) — plain `bun test` of the three SIGKILL/SIGTERM-lane browser-owner cases passes in ~14 s wall (previously three 120 s timeouts). Ran pre-rebase on `1002668e52`; the rebase touched nothing under the browser-owner surface.
- Criterion 1: `check fix-crit1-final2: 0` (`check-fix-crit1-final2-1796229606607-237117.log`).
- Criterion 2 full file: `check fix-crit2-full: 0` (`check-fix-crit2-full-1796229555025-234216.log`, 9/9 pass) plus two extra consecutive green kill-test confirmations `fix-crit2-kill-confirm{,2}` (0) on the pre-rebase head.
- Criterion 3: `check fix-crit3-final3: 0` (`check-fix-crit3-final3-1796229606883-237242.log`).
- Criterion 4: `check fix-crit4-final3: 0` (`check-fix-crit4-final3-1796229610989-237380.log`).
- `akrogon verify` on the committed rebased head: `verify leaf e836573aa5d6505f46e3420391affae64e6e9bd2: green` (`check-cheap-1796229532240-220393.log`, 0).

Refresh record: prior reviewed base `d26110e93704474a205e8c2e7d4213433b8c2ebc`, prior reviewed head `f95cdf5818`; handed-off base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, handed-off head `e836573aa5`. Rebase clean, no conflicts.

Notes: the implement-era limitation about `--no-orphans` breadth is resolved by this repair — the re-exec no longer carries the flag. The supervisor's argv carries no standalone `test` element, so no runner scan counts it; the parent-chain witness sees exactly one re-executed runner (proven green in `fix-crit2-full`). Orphaned `--test-worker` grandchildren of a SIGKILLed inner remain outside the kill scope; they match no runner scan since their cmdlines carry no scratch path.

## check.fix round 2 (2026-12-02, review-B F2)

Finding: review-B round-1 F2 — the round-1 supervisor killed only the immediate inner runner (`kill -9 $inner`), so nested descendant test runners survived the outer's death; brief 2c says no test runner process survives. B's red scenario: `check-b-nested-runner-1796229786292-244010.log`, script retained at `implementation/b-nested-runner-proof.sh`. (F3, the missing preload Test-Change trailer, was repaired by B in `0bcbb91713` during the same review round.)

Repair, per the repair split (A owns code plus its acceptance proof):
- A added the nested-descendant case to `test-run-isolation.test.ts` using the existing child-runner tools — commit `ca6aeee52e` with `Test-Change:` trailer citing review-B round-1 F2 — shown red on the then-current head before any product repair: `check crit2-nested-red: 1` (`check-crit2-nested-red-1796230321699-266710.log`), two survivor runners after the kill, with both pre-kill witnesses (nesting started, nested runner alive) passing, so the red is the mechanism, not a vacuous scan.
- First product iteration (worker U6, brief-6: setsid the inner, group kill) returned a mismatch with mechanism-level evidence: process groups are flat, every nesting level's inner is itself setsid'd by the same preload, so the upper group kill structurally cannot reach deeper inners, and nested watchers die atomically inside the upper sweep (`check-u6-crit2-nested-1796230453840-270768.log`, one survivor: the nested chain's inner). U6's diff was discarded uncommitted; its browser-owner lane stayed green, confirming the group kill itself was safe for F1.
- Corrected mechanism (worker U7, brief-7, validated first in an end-to-end two-level shell simulation: both inner levels dead after the outer's kill, detached lane alive): the supervisor itself runs in its own session — `spawnSync('setsid', ['sh', '-c', supervisorScript, 'sup', ...])` — so each level's watcher survives the upper level's sweep and independently kills its own inner's process group when its own outer dies; the watcher repeats the kill over ~1 s to cover the first-milliseconds spawn race. Landed in `3622c9e835` (round-1 setsid/group-kill shape included, since U6 never committed). Mechanism record corrected in `plan.md` implementation notes (two 2026-12-02 entries superseding the original watchdog record).

Proof on the committed head `3622c9e835` (base `f9ecb3e6ba38990ae8cc820eca295789b5089093`, unchanged — no refresh needed this round):
- Nested case (F2 acceptance): `check u7-crit2-nested: 0` and post-merge `check f2-nested-confirm: 0` (`check-f2-nested-confirm` log).
- Criterion 1: `check f2-crit1: 0`. Criterion 2 full file: `check f2-crit2-full: 0` (10 pass, incl. the original kill test and both skip-shape cases). Criterion 3: `check f2-crit3: 0`. Criterion 4: `check f2-crit4: 0`.
- F1 acceptance boundary re-verified: `check f2-browser-owner-final: 0` — plain `bun test`, the three SIGKILL/SIGTERM lanes pass (detached lanes still escape every inner's group).
- `akrogon verify` on the committed head: `verify leaf 3622c9e83511b115096b61bd71aa02795162a3b6: green` (`check-cheap-1796231731933-321505.log`, 0).

Round-2 commits: `ca6aeee52e` (A, nested proof case), `3622c9e835` (U7 repair). Handed-off base/head: `f9ecb3e6ba38990ae8cc820eca295789b5089093` / `3622c9e83511b115096b61bd71aa02795162a3b6`.

Known limitations: a runner spawned detached by a test (browser-owner's lane shape) intentionally survives the outer's death — that is the F1 acceptance requirement, and each such lane carries its own reaper; the leaf's guarantee covers non-detached descendant runners. The repeated kill covers outer death within the first ~1 s before/around the inner spawn; a kill landing exactly at outer spawn before the supervisor starts leaves nothing to sweep (no inner exists yet).
