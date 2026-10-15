# Plan: flaky-test-fixes

Direct synthesis (`debate: "no"`). Evidence base: the named runs' check logs under `issues/closed/`, live surfaces in the worktree, and the C recount (`issues/chart/leaf-speed/slots/final-check-C.md`).

## Decisions

- **D1 — Playback waits: in-page polling is the root cause, remove it.** The recorded failures are `Timeout: Runtime.evaluate` (15 s CDP) and `click did not pause the video`. In-page `setTimeout`/`__ppPoll` loops inside `Runtime.evaluate` stall far past their wall-clock deadline when Chrome throttles the hidden/re-hidden tab under `framework:verify:core`'s parallel lanes — the comment at `playback-probe.test.ts:127` already names this window. Changes:
  - `motion-probe.mjs` `POLL_HELPER`: replace `setTimeout(r, 100)` with a `MessageChannel` post cycle (tasks, not throttled timers); signature and `wait_ms` accounting unchanged. Single edit fixes every `__ppPoll` consumer (`SCROLLED_SNAP_EXPR`, `PLAY_PROBE_EXPR` post-polls, `PAUSE_PERSIST_EXPR`, caption poll).
  - `playback-probe.test.ts` `pagePoll`: drop the in-page 5 s `while` loop; Node-side loop of `activateTab` + instant-condition `evalOnPage` rounds (mirroring `waitForState` in playback-probe.mjs), wall-clock deadline 30 s.
  - Click robustness: after `click_xy`, poll `v.paused === true`; on miss re-eval `TOGGLE_POINT_EXPR` and click again, up to 2 retries (transient IO exit-pause → toggle-into-play, layout shift). Same bounded retry in `probeBackground`'s click→`waitForState(paused)` sequence (`playback-probe.mjs:535-541`).
  - `PAUSE_PERSIST_EXPR` is consumed by both the probe and the test's `__ioCalls` window. Convert its in-page `__ppPoll(1200)` to the fixed POLL_HELPER; its wall-clock bound (1.2 s) is honored exactly by the new helper; the test's `exprStart/exprEnd` wrap stays.
  - Launch: `page-measure.mjs` `launchBrowser` retry once on `exited <n> during launch` / `timeout after 15000 ms waiting for DevToolsActivePort` diagnostics before reporting `BrowserUnavailableError` (precedent: `spine.test.ts` retries `browser_launch_failed`).
- **D2 — `git-ops.test.ts` lock poisoning: isolate the killer test.** Observed: `gitCommitOnly` fails `add failed: index.lock: File exists` (probe-waits `selftest-first.log:1905`). The `gitStageFiles: timeoutMs is honored` test kills `git add` at 1 ms in the file's one shared tmp repo; the surviving `index.lock` poisons the next test. Fix: the timeout test gets its own tmp repo (same `setupTmpRepo` shape) and removes `.git/index.lock` in `finally`. Siblings stay on the module repo.
- **D3 — `schema-spine` astro build: raise the per-test timeout with measured evidence.** Observed 83029 ms vs the 30 s floor; passing selftest logs show ~0.5 s quiet-time. The test does a real `bunx astro build` inside a scratch repo. Unit U6 measures the build under `hooks:selftest --parallel=8` (timing lines in the run logs), records med/p90, then sets `{ timeout: 240000 }` on the `stages 8-9` describe's tests (`csp-spine.test.ts` uses the same 240 s). If measured load runtime lands under ~15 s, U6 instead reports the spike cause (parallel CPU contention on a real build) and keeps the raise — criterion 2 requires the measured citation either way.
- **D4 — In-checkout scratch writers move to `os.tmpdir()` (issue #208 completion owner).** Observed causes of `checkout-guard` violations and `expectNoNewEntries`/`worktreeDirty` flakes across `capture-failure-mode`, `driver-failure-mode`, `record-mockup-video`. The committed `scratch-root-inventory.test.ts` audit names the full violation set (red at base); each entry is a write root anchored inside the checkout:
  - `review-variants.mjs` `SELF_TEST_OUT` (`.temp/homepage-variant-process/rendered-variant-review`) → `mkdtempSync(join(tmpdir(), 'rendered-variant-review-'))`; printed path keeps artifacts discoverable.
  - `run-fixture-network.ts` `RUNS_DIR` (`.temp/fixture-network-runs`) → tmpdir mkdtemp root.
  - `run-context-acceptance.ts` `EVIDENCE_BASE` (`.temp/context-acceptance`) → tmpdir root; call sites that read it updated together.
  - `run-internal-gate-function-proof.ts` `DEFAULT_OUT_DIR` (`.temp/internal-gate-function-proof`) → tmpdir root.
  - `motion-runtime-fixtures.js` `resultsDir` (`kit/fixtures/motion-runtime/test-results/`, written into the checkout by `test:sb-motion-astro`/`test:sb-motion-pitch`) → `mkdtempSync(join(tmpdir(), 'motion-runtime-results-'))`, cleaned on exit; console line keeps the path.
  - `dev-build-emdash` `route-cli.test.ts:132-133` and `launch-sequence.test.ts:63` repo-`.temp` mkdtemps → `os.tmpdir()` prefixes.
  - `test:e2e:emdash-kit`, `test:e2e:declared-surfaces`, `test:e2e:emdash-conversion` package scripts' `--output=.claude/.../.e2e-evidence` → `--output` under a per-run `mktemp -d` root (same shape as `test:e2e:satellite-*` env-pinned outputs, defaulting to a fresh tmp dir).
  - Playwright `--output=test-results/...` in `dev-build-astro/test/hero-small-h1/run.js:101` and `action-activation/run.js:96` (relative to the committed test cwd) → tmpdir output root; `findTraces` calls updated to read it; sibling `lead-trigger`/`mpa-navigation` `test-results` dirs reviewed in the same pass (the audit lists any residue).
  - `lens-closure-proof.test.ts:55` `path.join(process.cwd(), '.temp')` and sibling `artifactDir` uses confirmed: if the cwd root is the checkout it moves to mkdtemp; if it is a fixture repo it is re-pointed at the fixture root explicitly (audit review-tier line).
- **D5 — `run-fixtures.ts` synthetic write: real scratch-local `skills` dir.** `validateSyntheticEnumDiscovery` writes `.claude/skills/_enum-inventory-synthetic/` through the `.claude` symlink into the real checkout; the `transient-fs` walker tolerates the vanish but it dirties the live tree. Fix: `scratchRoot/.claude` becomes a real dir; each checkout `.claude` child is symlinked in; the synthetic dir then lives in the scratch repo where `discoveredClosedSetSurfacePaths` still finds it. `node_modules` symlink unchanged.
- **D6 — `capture-review`/`capture-*` "claude result missing session_id": already repaired, confirm only.** The recorded failure (`parallel-selftest/check-selftest-1791740843180`, 2026-10-11 19:47) is the exit-0-empty-stdout bug fixed by `caf930e8a` (grace-poll `proc.exitCode` on a reaped child), which postdates the failing base. No new code; C3 confirmation run covers it. The dirty-tree assertion failures are D4 collateral, not a driver defect.
- **D7 — `verify-script-execution` `open_tab` retry.** `test:mpa-navigation` failed on `browser_launch_failed` (Chrome exited code=1 before DevTools, retryable per blepsis's own error). Add one retry on `browser_launch_failed`/`DaemonStart`/timeout-class adapter errors in `verify-script-execution.js` before reporting `SCRIPT_EXECUTION_ADAPTER_FAILED`.
- **D8 — Criterion-4 proof = inventory + a live audit test.** `.claude/hooks/tests/scratch-root-inventory.test.ts` (committed red): expands `framework:verify:core` and `hooks:selftest` to entry files, plus their transitive local imports (1055 files scanned at base); classifies `.temp`/`test-results`/`.e2e-evidence`/`--output` sites by anchor binding (`mkdtemp|tmpdir`-bound ids and sanctioned fixture names pass; `REPO|ROOT|REPO_ROOT|here|cwd`-anchored or checkout-output sites fail); ignores template-literal/stub sources, expect/assert blocks, skip-dir sets, and env-or-arg-overridable roots (those land in a printed review tier); plus a dedicated check that `run-fixtures.ts` does not symlink `.claude` wholesale into a scratch. Fails naming every violation; green when D4–D5 land. `scratch-writer-isolation.test.ts` gains writer cases for `review-variants.mjs --self-test` (480 s lane) and `test:sb-motion-astro` proving TMPDIR routing + unchanged checkout `.temp`.
- **D9 — Guard stays strict.** No `snapshotIgnoredEntries` exceptions for `.temp/` or `test-results/`: the flake is writers inside the checkout, and exempting them would let new writers re-create the same race silently (check `transient-fs` already tolerates vanished files).

## Read-first paths

- `docs/reference-index.md` → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `learnings/LESSONS.md` (env-pin fixture lesson 2026-10-10; leaf-artifact location rule 2026-09-13)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`, `playback-probe.test.ts`, `playback-launch-failure.test.ts`; `motion-probe.mjs` `POLL_HELPER`; `_shared/libraries/page-measure.mjs`
- `.claude/hooks/tests/git-ops.test.ts` + `.claude/hooks/infrastructure/git-ops.ts`
- `.claude/hooks/tests/schema-spine.test.ts` (`stages 8-9`, `buildSite`)
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (`open_tab` path, `--self-test` adapter stub)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (`SELF_TEST_OUT`, `selfTest`)
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` (`resultsDir`) + `verify-motion-coverage.js`, `dev-create-pitch/scripts/verify-pitch-motion-coverage.js`
- `.claude/skills/dev-build-emdash/test/{route-cli,launch-sequence}.test.ts` + `helpers/index.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (symlink setup `:74-82`, synthetic `:277-283`) + `test/transient-fs.ts`
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` (WriterCase shape), `.claude/hooks/tests/capture-failure-mode.test.ts`
- `.claude/hooks/scripts/{run-with-checkout-guard.ts,checkout-guard-shared.ts}`; `.claude/workflow/scripts/run-test-changed.ts` (selection → `framework:verify:core`)
- `package.json` (`hooks:selftest`, `test:playback-probe`, `test:mpa-navigation`, `test:emdash-launch`, `test:e2e:*` outputs, `framework:verify:core`)
- Failure evidence: `issues/closed/merge-flow/parallel-selftest/implementation/check-selftest-1791740843180-99826.log` (capture-review), `merge-flow/probe-waits/implementation/selftest-first.log` (gitCommitOnly), `phase-lifecycle/checkpoint-skip/skip-advances-phase/implementation/{check-selftest-1791829209965-2086466.log,check-test_changed-1791829333677-2084078.log}` (guard + playback), `shared-promotion/promotion-without-git/implementation/check-selftest-1791820861425-1440607.log` (guard), `step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-first.log` (guard + dirty-path), `formspark-source-url/source-fields/implementation/check-verify-1791724766575-1577427.log` (schema-spine 83 s), `formspark-api/formspark-build-wiring/implementation/check-verify-1791712283317-2285694.log` (mpa browser launch), `merge-flow/motion-probe-lane/implementation/logs-r2/core-{before-2,after-1}.invalid-1.log` (CDP timeout + click miss).

## Interfaces needed

- `motion-probe.mjs` `POLL_HELPER` — internal string; MessageChannel yield keeps `{ hit, wait_ms, state }` shape.
- `playback-probe.mjs` — export nothing new; `runPlaybackProbe` record fields unchanged.
- `playback-probe.test.ts` — `pagePoll(cond, scroll)` becomes Node-side; same return `{ hit }`.
- `page-measure.mjs` — `launchBrowser` retry inside existing diagnostics contract; `launchIsolatedBrowser` signature unchanged.
- `verify-script-execution.js` — `runAdapter` retry wrapper; `SCRIPT_EXECUTION_ADAPTER_FAILED` output contract unchanged.
- `review-variants.mjs` — `SELF_TEST_OUT` becomes a mkdtemp constant; no CLI change.
- `motion-runtime-fixtures.js` — `runMotionRuntimeFixtures(kitDir)` unchanged signature; results root tmpdir-side.
- `run-fixtures.ts` — module-scope `.claude` link logic only; case names/output unchanged.
- `scratch-root-inventory.test.ts` — new selftest file; no product interface.

## Checklist (waves)

### Wave 1

- **W1-U1 Playback lane** — owns `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/{motion-probe.mjs,playback-probe.mjs,playback-probe.test.ts}`, `.claude/skills/_shared/libraries/page-measure.mjs` (launch retry). D1. Shared resource: Chrome via page-measure/blepsis (owns it exclusively this wave).
- **W1-U2 git-ops lock** — owns `.claude/hooks/tests/git-ops.test.ts`. D2.
- **W1-U3 mpa browser retry** — owns `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (+ its `--self-test` stub path if the retry needs a self-test hook). D7.

### Wave 2

- **W2-U1 checkout-.temp writer moves** — owns `review-variants.mjs` `SELF_TEST_OUT`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `RUNS_DIR`, `.claude/workflow/scripts/run-context-acceptance.ts` `EVIDENCE_BASE` (+ readers), `.claude/workflow/scripts/run-internal-gate-function-proof.ts` `DEFAULT_OUT_DIR`. D4a.
- **W2-U2 motion-runtime scratch move** — owns `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` (consumers `verify-motion-coverage.js`, `verify-pitch-motion-coverage.js` unchanged unless signature forces it). D4b.
- **W2-U3 emdash test roots + e2e/playwright outputs** — owns `.claude/skills/dev-build-emdash/test/{route-cli,launch-sequence}.test.ts`, the three `test:e2e:*` script lines in `package.json`, `dev-build-astro/test/{hero-small-h1,action-activation}/run.js` `--output` targets (+ `findTraces` readers; `lead-trigger`/`mpa-navigation` `test-results` dirs reviewed in the same pass), and `integrations/tests/lens-closure-proof.test.ts` cwd-`.temp` triage. D4c-d.

### Wave 3

- **W3-U1 run-fixtures synthetic move** — owns `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. D5. (Separate wave only because it shares the test-audit skill dir namespace with W2-U1 by convention; files are disjoint — may fold into W2 if review permits.)
- **W3-U2 schema-spine timeout + evidence** — owns `.claude/hooks/tests/schema-spine.test.ts`; measurement logs land in the leaf's `implementation/`. D3.
- **W3-U3 writer-case extensions** — owns `.claude/hooks/tests/scratch-writer-isolation.test.ts`. D8b.

### Wave 4

- **W4-U1 residual inventory** — report section listing the resolved-root inventory the audit test emits; any newly flagged site fixed in place or reported. Requires W2+W3 landed (audit test green).

## Done-criteria → proof

- **C1** Each open unit passes under suite load at final commit: `test:playback-probe` ×20 inside `bun run framework:verify:core` (parallel lanes live), `bun test --isolate --parallel=8 --timeout=30000 ./.claude/hooks/tests/git-ops.test.ts` ×20, `bun run hooks:selftest` full runs (capture-review, dirty-path siblings, guard), `bun run test:mpa-navigation` under `test:changed` lane repetition. Failure it catches: regression of the named flake. Size: hours. Rerun trigger: any commit touching the unit's paths after its reps pass.
- **C2** Timeout raise cites measurement: `schema-spine.test.ts` `{ timeout: 240000 }` + `implementation/` evidence file with load-vs-quiet runtimes. Failure it catches: unmeasured timeout inflation. Size: minutes. Rerun: on schema-spine edit.
- **C3** Already-repaired units pass: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`a9253998a`), `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` + driver-failure-mode (session-trace `caf930e8a`), `bun test ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts` (`7100f918c`) — commits cited in report. Size: minutes. Rerun: on adjacent edits.
- **C4** Resolved-root inventory outside checkout: `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts` (red at base → green at final) + report's inventory table. Failure it catches: any new in-checkout scratch root, including through symlinks. Size: seconds. Rerun: on any test-runner script edit.
- **Suite gates**: existing `checks` (`test_changed`, `selftest`, `cheap`) — no merge_checks added.

## Planned tests (red before product code)

- `scratch-root-inventory.test.ts` — new file; red at base on `.temp` writers, `test-results` writer, `.e2e-evidence` outputs, symlinked `.claude` synthetic write. Committed before any product change on the leaf branch.
- `scratch-writer-isolation.test.ts` — new writer cases (`review-variants --self-test`, `verify-motion-coverage --self-test`); red until D4 lands (fails "checkout .temp gained entries" / owned-root-under-TMPDIR assertions). Existing-file change → `Test-Change` trailer.
- Playback, gitCommitOnly, mpa-launch, guard flakes: reproduction is probabilistic; recorded failing logs are the red evidence (limitation stated in report per design), green proven by the C1 repetitions.

## Implementation notes

- 2026-10-13 — W3-U3 (scratch-writer-isolation writer cases) is A-owned, committed red at `e15c9e61c` before wave 1: workers write no tests, and reproduction tests are A's reproduction exception. Six cases added with a `timeoutMs` WriterCase field; three were run and are red at base (`route-cli launch fixture`, `launch-sequence fixture`, `lens-closure-proof`), the three 480 s lanes are red by the same mechanism (`checkout .temp gained entries` / no owned root under TMPDIR).
- 2026-10-13 — `scratch-root-inventory.test.ts` shipped in this plan is committed red at `65f4e8e03`; it names 9 violation sites. Review-tier lines (env/arg-overridable roots like `run-satellite-live-replay` `evidenceArg ??`, `run-docs-identity-proof` `--out`, `dispatch-costs` `TAMDOMA_CAPTURE_DIR`, `_runner.ts` parameter roots, `formspark-provision` fixture dirs, `csp-spine` relative rel paths) are out of scope unless a worker finds them written at verify time.
- 2026-10-13 — check.fix F4 plan correction: D3's "keep the raise if loaded runtime lands under ~15s" clause contradicts the binding design (a raised limit counts only when measured runtime shows the old limit too short). Measured evidence (`implementation/schema-spine-measurements.md`): quiet ~2042ms, suite-load max ~2493ms vs the 30000ms floor — the old limit is not too short. The 83029ms incident is a starvation outlier, not normal runtime; its cause class (in-checkout scratch interference, per-lane git/asset contention) is the one D4/D5 removed. Corrected D3: **revert the `{ timeout: 240000 }` additions on the five stages 8-9 tests; the 30s floor stands.** Corrected report attribution: the 88475ms figure is the scratch-root-inventory audit, not a schema-spine run. Executable check for the corrected rule: `bun test --timeout=30000 ./.claude/hooks/tests/schema-spine.test.ts` passes under the suite floor at the final head; if the incident class recurs under the repaired scratch roots, the recurring run becomes a comparison record instead of a ceiling raise.

## Restart boundaries (slow-run)

Per-unit restart points: after each wave's unit commit; verification reps checkpoint per unit (a rep set is redoable independently; a post-pass change reruns only that unit's reps). `hooks:selftest` full-run repetitions are the long pole (~2 min each); the `test:mpa-navigation` rep lane is minutes per run.

## Notes / limitations

- `promotion-without-git`, `skip-advances-phase` selftest reds (validator fixture fails, `record-mockup-video` gained-entries) are D4 collateral — same `!!`/`worktreeDirty` race; no separate fix units.
- `playback-launch-failure.test.ts` must keep passing: launch retry preserves `BrowserUnavailableError` on persistent failure (two failures still throw).
- `playback-lane.test.ts` pins: no selftest file may import `page-measure.mjs`/`launchIsolatedBrowser` — the audit test must not reference them by literal path.
- The `akrogon status` `red:` entries (`capture-stage-4-pitch --case accept` ×2) are the known baseline defect this leaf does not own; they will appear red during selftest runs and are out of done-criteria scope.
- Env: `env_names: []` — no credentials needed; `akrogon status` shows no `Missing:` lines.
