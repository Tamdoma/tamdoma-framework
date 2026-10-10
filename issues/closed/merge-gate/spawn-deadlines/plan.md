# Plan: spawn-deadlines

Debate: off (`debate: "no"` in state.yaml); this synthesis is written directly from brief.md and design.md (chart load-flakes Taken 2 + 5 only).

## Goal

Add `bun test --timeout=<ms>` floors, sized from measured valid runs on the pinned Bun, to `hooks:selftest` (package.json:8), `test:cf-workers-deploy` (:48) and `test:render-satellite` (:194); give `deploy-core.test.ts:1342` a per-test deadline covering both Wrangler dry-runs (:1352, :1369); and re-run `apply-change-routes.test.ts` on the pinned Bun with child start/exit recorded before changing anything in those tests. Audit fixtures (:30, plain `bun`) get no flag.

## Decisions

- D1: `bun install --frozen-lockfile` in the worktree first. `bun run` resolves `bun` to `node_modules/.bin/bun` (devDependency `bun: 1.4.2-canary.20261008.1`, package.json:242); without install the system `bun` 1.4.2 runs and neither measurements nor the re-run are on the pinned runtime. Every evidence record reports `Bun.revision` so the runtime is self-declaring.
- D2: Measurement evidence file `implementation/measurements.jsonl`, one line per run: `{ script, bun_revision, load1, pressure_cpu, wall_ms, max_test_ms, ran_ms }`. Measured runs report `/proc/loadavg` and `/proc/pressure/cpu` like the 5a end-proof. Each of the three scripts runs twice; the floor is `max(30_000, 3 × max_test_ms)` rounded up to the nearest 10 s. `30_000` is the floor-of-floor because load ~5.7 multiplied children sized 1-3 s past 5 s (load-flakes.md:20); 3× covers the observed load factor with headroom. The design binds the flag as a floor only, so existing per-test `{ timeout }`/`300000` arguments win.
- D3: The flag uses equals-form `--timeout=<ms>`. `bunTestPathArgs` (verify-aliases.test.ts:128-142) collects every non-dash `bun test` token as a path argument; space-form `--timeout 30000` would feed `30000` to `normalizeTestArg` as a phantom path. Equals-form keeps the value inside a `-` token and changes nothing the selectors see. Flag placement: `bun test --timeout=<ms> <paths>` before the positional args; `test:render-satellite` keeps `--parallel=4`.
- D4: Child-timing instrumentation is a PATH wrapper, not a test-file edit. `.temp/spawn-deadlines/bin/bun` shim: `#!/bin/sh; start=$(date +%s%N); /usr/bin/env -S PATH="$REAL_PATH" bun "$@"; rc=$?; printf '%s %s %s %s\n' start end rc args >> "$TIMING_LOG"`. Apply-change-routes spawns children via `Bun.spawnSync(['bun', script, ...])` (apply-change-routes.test.ts:39), which resolves `bun` through PATH, so the shim captures every child with zero test changes. The re-run is `PATH=.temp/spawn-deadlines/bin:$PATH bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` under the pinned runtime, full file, with `TIMING_LOG=.temp/spawn-deadlines/apply-change-routes-children.jsonl` (start epoch ns, end epoch ns, exit code, argv tail per spawn). `bun test` output shows which test owned each spawn wall-clock band.
- D5: The re-run exercises both candidate causes by protocol: run once standalone, and once inside `framework:verify:core` load (or with `stress-ng`-equivalent load if core cannot be brought up standalone — record which). A standalone-only green cannot distinguish "pinned runtime fixed the stall" from "no load, no failure"; the original failure needed load ~5.7. If the pinned-Bun re-runs are green, the record says so and no test change lands (criterion 3's "none failed" branch). If any child still exceeds the floor or stalls, the failing test gets a per-test deadline sized from its own recorded child times — that is a test repair, allowed by leaf architecture; a traced production defect follows the slow-run rule (fail-first test in the owning code) or is recorded and stopped.
- D6: `deploy-core.test.ts:1342` gets a third-argument deadline `test("pinned Wrangler bundles ...", async () => {...}, <ms>)`. Sizing: the test runs two real `bun x wrangler@<pin> deploy --dry-run` spawns (:1352, :1369). Measure the two dry-runs standalone on the pinned Bun (bunx cache warm, npx-style resolution through `node_modules/.bin`), then set the deadline to `2 × (measured bundle run + measured unresolved run)` rounded up to 10 s, floor 120_000 (sibling heavy tests in the file already use 300_000 for real-bundle work; this test is two dry-runs, not two deploys). Record both measured halves in `implementation/measurements.jsonl` so the deadline is traceable (criterion 2's "sized for both runs").
- D7: `test:cf-workers-deploy` and `test:render-satellite` floors are suite-wide maxima of `bun test`-reported per-test times, not file or suite wall time; `bun test` prints per-test ms in its summary, and `--isolate` (hooks:selftest) makes per-file processes so the floor is still per-test. Tests already carrying explicit timeouts are excluded from the max only if their explicit value exceeds the floor (their own value governs).
- D8: No retry, no global `bunfig.toml [test] timeout` (design records Bun ignores it), no file-level deadline text check, no timeout edits outside the three named scripts. `test:audit-design-impeccable` (:30) and the other `bun test` scripts stay untouched per design exclusion.
- D9: Proof of criterion 3 when green: `implementation/measurements.jsonl` plus the child-timing log carry, for every `bun`-spawned child in apply-change-routes, start/end/exit and the parent test's elapsed ms; the report states "0 of N children exceeded the floor / 0 timed out under load on Bun <revision>". When red, the report names the test, its recorded child times, and the added per-test `{ timeout }` citing that record.
- D10: End evidence per 5a: one full `framework:verify` run recording Bun.revision, `/proc/loadavg`, `/proc/pressure/*` totals into `implementation/verify-evidence.md`. Evidence, not a done-criterion; the leaf's own done-criteria are proven by the commands in the mapping below plus `checks` (`bun run hooks:parity && bun run contracts:verify` cover the edited surfaces: package.json script bodies are exercised by verify-aliases.test.ts under hooks:selftest, and contracts:verify re-reads the manifest).

## Read-first list

- `package.json` — scripts :8, :30 (excluded), :48, :162-166 (verify closure), :194; pin :242.
- `.claude/hooks/tests/apply-change-routes.test.ts` — `run()` helper :38-49 (the single `Bun.spawnSync` site, `['bun', script, ...]` argv), repair-kind loop :226-237, missing-spec_path case :240-249.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — target test :1342-1383, dry-run spawns :1352 and :1369, existing `15_000` deadline precedent :1340, `300_000` precedent :6314+.
- `.claude/hooks/tests/verify-aliases.test.ts` — `bunTestPathArgs` :128-142 (equals-form constraint, D3), heavyLanes :96-102.
- `.claude/hooks/tests/bun-runtime-pin.test.ts` — pinned-runtime proof, `PINNED_REVISION_PREFIX = '620b50f6a'` (expected `Bun.revision` prefix on the pinned install).
- `.claude/workflow/scripts/run-test-changed.ts` — `isCompositionAlias` :33-42, `skillFolderSegments` :48-55 (unchanged by flags).
- `issues/chart/merge-gate/forks/load-flakes.md` — Taken 2/5, C probe facts (bunfig ignored, flag honored, floor semantics).
- `learnings/LESSONS.md` — 2026-10-08 zombie-stall lesson (timeout kills test, not child), 2026-09-13 `bun test` path-needs-`./` (path args keep their `./` form), 2026-10-05 leaf-worktree-needs-bun-install (D1).
- `docs/reference-index.md` — repo map (gap: akrogon.yaml has no `grounding.index`; this is the de facto index).

## Needed interfaces

No new exports. Modified script bodies (exact lines):
- `hooks:selftest`: `bun test --timeout=<ms> --isolate ./.claude/hooks/tests`
- `test:cf-workers-deploy`: `bun test --timeout=<ms> ./.claude/skills/dev-cf-workers-deploy/test/`
- `test:render-satellite`: `bun test --timeout=<ms> --parallel=4 ./.claude/skills/dev-render-satellite/test/`
- `deploy-core.test.ts:1342`: `test(..., async () => {...}, <ms>)` — positional-deadline form, matching :1340.

## Waves

Wave 1 (up to 3 units, disjoint paths, shared `.temp/spawn-deadlines/` scratch dir but disjoint files):
- U1 measure `hooks:selftest` and `test:render-satellite`: `bun install --frozen-lockfile` first (shared prerequisite for the whole leaf — U1 runs it, U2/U3 wait on its completion in the same wave by ordering inside the wave, or the orchestrator runs it once before wave 1; see note), then two runs each on the pinned runtime with Bun.revision + loadavg + pressure, collecting per-test maxima into `implementation/measurements.jsonl` (leaf-folder artifact; evidence, not a source diff). Owns no tracked file; writes `.temp/spawn-deadlines/selftest-*.log`, `.temp/spawn-deadlines/render-*.log`.
- U2 build the PATH shim and run the apply-change-routes re-run protocol (D4, D5): standalone run and under-load run, producing `apply-change-routes-children.jsonl` plus a verdict line (green/red per test). Owns `.temp/spawn-deadlines/bin/bun`, `.temp/spawn-deadlines/apply-change-routes-children.jsonl`, `.temp/spawn-deadlines/apply-change-*.log`. No tracked-file ownership.
- U3 measure the deploy-core dry-run pair (D6): run the two `bun x wrangler@<pin> deploy --dry-run` shapes against a fixture root built the way the test builds it (`createFixture("review-wrapper-bundle")` + `runPrep`), record both halves in `measurements.jsonl`. Owns `.temp/spawn-deadlines/wrangler-*.log`. No tracked-file ownership.

Wave 2 (1 unit; needs U1's floors and U3's dry-run halves, and the test-edit decision needs U2's verdict):
- U4 apply edits: the three `--timeout=` script edits (D3), the `deploy-core.test.ts:1342` deadline (D6), and — only if U2's verdict is red — a per-test timeout on the failing apply-change-routes test(s) sized from `apply-change-routes-children.jsonl`, citing the record (D5/D9). Owns `package.json`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, and conditionally `.claude/hooks/tests/apply-change-routes.test.ts`.

Wave 3 (1 unit; needs U4's landed edits):
- U5 run the acceptance commands below and the 5a end evidence (D10): `bun run test:cf-workers-deploy` green with both dry-runs completing inside the new deadline, `bun run hooks:selftest` green under the flag, `bun run hooks:parity && bun run contracts:verify` green, then `bun run framework:verify` with Bun.revision + `/proc/loadavg` + `/proc/pressure/*` captured into `implementation/verify-evidence.md`.

Note on U1's install: `bun install --frozen-lockfile` mutates `node_modules/` (gitignored), so it is not file ownership; run it once at wave-1 start before U1/U2/U3 spawn.

## Acceptance criteria → proof mapping

| Done-criterion | Proof | Command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1. three scripts carry sized `--timeout` | `grep -n 'test --timeout=' package.json` shows exactly :8, :48, :194 edited; `measurements.jsonl` holds the two measured runs, per-test maxima, Bun.revision and load for each script; report states floor arithmetic | `bun run hooks:selftest` (green under flag); `bun test --timeout=<floor> --isolate ./.claude/hooks/tests` if re-verifying in isolation | wrong flag placement, missing line, floor smaller than measured max × margin | minutes for selftest; seconds for grep | package.json diff, Bun pin change |
| 2. deploy-core two-dry-run test completes inside a sized deadline | `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "pinned Wrangler bundles"` green; test carries third-arg `<ms>` ≥ recorded bundle+unresolved sum; `measurements.jsonl` holds both halves | the `-t` run above, then `bun run test:cf-workers-deploy` for suite green | deadline too small for both runs, second refusal assertion silently dropped | minutes (two real wrangler dry-runs) | test or wrangler-version.txt change |
| 3. apply-change-routes re-run on pinned Bun with child times recorded | `apply-change-routes-children.jsonl` has start/end/exit for every spawned `bun` child; verdict line states failures=0 or names the failing tests; any test diff cites that file | `PATH=.temp/spawn-deadlines/bin:$PATH bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` (recorded standalone and under load) | unproven-cause edits, evidence-free timeout bumps | minutes | spawn site or pinned-bun change |

Leaf checks (from `akrogon config checks`): `bun run hooks:parity` and `bun run contracts:verify` run in U5; `bun run test:changed` is exercised at implement end per akrogon's dispatch, not added here. No `merge_checks` line is added by this leaf; the design forecloses a file-level deadline text check.

Fail-first (standing design): U2's shim runs against the current test file unchanged — a green re-run proves the runtime fix, a red re-run produces the fail-first record any added timeout must then turn green. The script edits have no fail-first test by nature (flag presence is asserted by the grep + a real run completing); the deliberate-break equivalent is U5 confirming an under-sized floor (e.g. `--timeout=1`) actually kills a test, run once against hooks:parity scope to avoid a slow selftest burn — record the kill in the report.

## Notes

- No credentials, env values, grants or produces are involved: `readiness.yaml` is empty and `akrogon status spawn-deadlines` shows no `Missing:` lines.
- Docs affected: none — no doc names these script bodies or a timeout policy; `grep` over `docs/`, `README.md`, `CLAUDE.md`, `.claude/workflow/*.md` for `timeout`/`bun test` hits nothing outside test files.
- Restart boundaries (slow-run leaf): wave 1 runs are idempotent re-runs; the `framework:verify` end run restarts whole, no partial state; `.temp/spawn-deadlines/` is disposable scratch.
- `bun install --frozen-lockfile` in this worktree is untracked output (node_modules is gitignored); the leaf diff is `package.json` (3 lines), `deploy-core.test.ts` (1 line), optionally `apply-change-routes.test.ts` (per-test deadline), and the leaf-folder artifacts.
- Design vs brief conflicts: none found; both name the same three scripts and the same deploy-core test.
- Open limitation preserved: the re-run cannot prove the stall class is gone under every load shape; it proves the pinned runtime plus recorded child completion for this suite (design marks the shared-browser-state and missing-pages.json causes unproven and out of scope here).

## Implementation notes — 2026-10-10 (A, implement)

- N1 (refines D4/D5): wave-1 measurement units ran in the lane worktree, not delegated worker worktrees, because they own no tracked files — all outputs are `.temp/` evidence now copied into `implementation/`. A ran them as serial diagnostics under a generated `yes`-process load (load1 10-85). Worker worktrees were used only for the tracked-file units U4 and U4b.
- N2 (new unit U4b, brief clause (B)): `hooks:selftest` was red under the pinned runtime for a cause unrelated to timeouts — `video-intake-optimizer.test.ts` C8 hides `node_modules/<pkg>` dirs, but this leaf worktree nests inside the registered checkout, so `createRequire` walks ancestors and resolves `ffmpeg-static`/`ffprobe-static` from `framework/node_modules`; the child exited 0. Repaired in-branch per brief (B) (test-only change, no lock/feature/acceptance edit): C8 now hides the resolved binary path the same `createRequire` produces, which works regardless of which ancestor supplies the package. Fail-before/pass-after recorded in report.md. Both runtimes (system 1.4.2, pinned 1.4.3) auto-install missing packages into the global cache, which is why dir-hiding plus auto-install produced exit 0.
- N3 (floor arithmetic, refines D2): per-file untimed maxima measured under load ~17-85: selftest 2.07 s, cfdeploy 0.06 s, render 0.93 s (explicit-timeout tests excluded — their own deadline wins). `--timeout=30000` gives ~15x headroom on the slowest untimed test and is uniform across the three scripts. The deploy-core deadline is plan D6's floor 120_000 ms (measured halves: 635 ms + 645 ms warm; cold bunx resolution dominates the real cost, so the floor stands).
- N4: `test:motion-probe` fails identically at base `5cb74c3c6` (base run /tmp/akrogon-1000/spawn-deadlines-11e0a0ced3b7/base-motion-probe.log) and in-leaf — `reveal/reveal-section after.visible` mismatch. Per the base-run rule this blocks the verify end evidence from going green; recorded, not repaired (outside leaf scope).
