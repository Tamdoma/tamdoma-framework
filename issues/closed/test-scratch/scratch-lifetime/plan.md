# Plan: scratch-lifetime

Debate off (`debate: "no"` in state.yaml): synthesized directly from brief/design. Design option 2a is binding: fix the known leak sites only, no guard test, no registering harness, no new allocation API, no repo-wide mkdtemp migration. SIGKILL leftovers stay with run-check run-root removal and akrogon reconcile (brief B). The brief's own tmp-sweep note stands: new leaks are caught by run-root removal under run-check and akrogon reconcile.

## Decisions

- **D1** `createScratchRepo` (harness/scratch-repo.ts) wraps the post-`mkdtempSync` steps (`symlinkSync`, `execFileSync('git', ...)`) in try/catch: on throw it removes `root` (`fs.rmSync(root, {recursive:true,force:true})`) and rethrows. Existing callers keep their `afterAll(() => scratch.cleanup())` registrations; the catch only covers the constructor gap. No signature change.
- **D2** `runSpinePrep` (csp-spine.test.ts ~:297-347) wraps everything after `createScratchRepo` in try/catch that removes `scratch.root` and rethrows, so a throwing prep cannot strand its repo. Callers register the returned fixture's root for removal the moment it exists (pending-drain or `fixture.root` rm in `finally`, implementer's choice) and `await runSpinePrep(...)` inside `try`. The freshness test (~:510-553) removes its `embedDir` (`scratchDir('csp-spine-fresh-embeds-')`) in a `finally`. Add `afterAll(() => fx.dispose())` after `const fx = createFixtureRoot(...)`: `createFixtureRoot`'s own `process.on('exit')` cleanup never fires under `bun test` (D5 correction evidence), so criterion 1's passing-run arm needs an explicit dispose; other `createFixtureRoot` callers stay out of scope under 2a.
- **D3** The criterion-1 test forces the prep throw at a real boundary with no new parameters: `runSpinePrep` is called with a `distRoot` directory whose `_headers` entry is itself a directory, so `loadBuiltHeaders` → `readFile` throws `EISDIR` inside the real `runPrep` (deploy-core.ts:1237-1246 rethrows non-ENOENT), after `createScratchRepo` ran. Any earlier real halt (e.g. `assertSitemapFinalizerPair`) also rejects; the test only requires that prep rejects, then asserts no `csp-spine-*` under `os.tmpdir()`. No mocked filesystem, no new surface.
- **D4** capture-failure-mode.test.ts: `prepareRun(variant, spec)` gains two optional params — `pending?: string[]` (its `scratch` is pushed immediately after `mkdtempSync`, i.e. registered for removal as soon as it exists) and `preSpawn?: () => void` (invoked after all dirs/files exist, immediately before `spawnChild` — the real "second setup throws after its root exists" point). The existing test restructures: both `prepareRun('caller', spec, pending)` calls run inside `try`, `finally` runs `expectNoNewEntries` first and drains `pending` inside a nested `finally`, so a failed check still removes roots while the check still runs first. The wrong comment ("bun:test expect failures do not abort") is dropped — `expect` throws; the `finally` still runs. (design D)
- **D5** spec-sandbox-preload.ts removes `specRoot` at test-process end. Original plan: `process.on('exit', ...)` — corrected at implement (see Implementation notes): under `bun test` 1.4.3 the runner exits natively and never emits `exit`/`beforeExit` (verified with preload marker writes across green, red, `--isolate` and multi-file runs), so the handler was dead code. Corrected mechanism: `afterAll(() => fs.rmSync(specRoot, {recursive:true,force:true}))` registered in the preload, which `bun test` does run across green/red/`--isolate`/multi-file runs (verified the same way; `createFixtureRoot`'s `process.on('exit')` has the same dead-handler limitation, tolerated there because fixture roots are few). Criterion unchanged: the `tamdoma-hooks-spec-*` root is gone when the `bun test` process ends, pass or fail. Spawned hook children keep the inherited root for their lifetime; SIGKILL stays with run-root removal (design).
- **D6** Five module roots get `afterAll` removal (batch-lane precedent): `apply-change-routes-` (apply-change-routes.test.ts:36), `direct-variant-route-` (direct-variant-route.test.ts:27), `context-pages-spec-` (context-pages.test.ts:35), `audit-routes-spec-` (audit-routes.test.ts:17), `context-delivery-` (context-delivery.test.ts:31).
- **D7** spec-sandbox-paths.test.ts removes its four roots in `finally` beside the existing env resets: `tamdoma-spec-setter-` (:98, :114), `tamdoma-spec-restore-` (:126), `tamdoma-spec-absent-` (:137). Env restore (`setTestSpecRoot(sandboxRoot)` / saved env write-back) stays first inside each `finally`; `rmSync` follows.
- **D8** Verification split per design: criteria 1–3 get tests forcing the real failure; criteria 4–5 are observed from ordinary runner invocations under a fresh `TMPDIR` and recorded in `report.md`. No new `scratch-writer-isolation` rows (it covers product-script children only); `slot-scratch-artifact-*` / `effort-guard-artifact-*` holders untouched. Criterion 4's failed-process arm uses a committed probe file `spec-root-exit-probe.test.ts` whose second test fails only when `SPEC_ROOT_EXIT_PROBE=fail` is set — so `bun test` red and green exits both fire the preload in a real child.
- **D9** No production code changes; every touched path is a test or test-harness file. Commits changing existing `src/test-files.ts`-matched files (`csp-spine.test.ts`, `capture-failure-mode.test.ts`, `spec-sandbox-paths.test.ts`, the five module-root files, `harness/scratch-repo.ts`, `harness/spec-sandbox-preload.ts` — all match via their `tests/` segment) carry `Test-Change:` trailers per the trailer rule.
- **D10** Freshness-arm note: criterion 1's "freshness step throws" arm cannot be injected into the existing `test()` body; its fix is the same register-early mechanism as the prep arm, proven for the throwing case by the prep-throw test and for the file level by the passing-run observation (fresh TMPDIR, zero `csp-spine-*` including `csp-spine-fresh-embeds-`).

## Read-first list

1. `.claude/hooks/tests/harness/scratch-repo.ts` — `createScratchRepo` :17-31.
2. `.claude/hooks/tests/csp-spine.test.ts` — `runSpinePrep` :297-347, callers :560-578, freshness test :510-553, `scratchDir` helper.
3. `.claude/hooks/tests/capture-failure-mode.test.ts` — `prepareRun` :106-137, single test :189-236.
4. `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — whole file (10 lines).
5. `.claude/hooks/tests/spec-sandbox-paths.test.ts` — roots :98, :114, :126, :137.
6. Module roots: `apply-change-routes.test.ts:36`, `direct-variant-route.test.ts:27`, `context-pages.test.ts:35`, `audit-routes.test.ts:17`, `context-delivery.test.ts:31`.
7. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runPrep` :1865-1933, `loadBuiltHeaders` :1237-1246 (D3's EISDIR throw point).
8. `bunfig.toml:2` — preload wiring. `os.tmpdir()` honors `TMPDIR` at call time.
9. `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test` needs `./` prefix.
10. `learnings/history/2026-09-13-fixture-shim-exec-bit.md` — shim scripts need `chmod 0755` (if a stub `git` script is used; the chosen missing-binary route needs no stub).

## Needed interfaces

- `afterAll` from `bun:test` — also usable inside a preload file; the only `bun test`-visible end-of-run hook (D5 correction).
- `process.env.PATH` / `TMPDIR` mutation in-test, restored in `finally` — drives `execFileSync` ENOENT and `mkdtempSync` placement.
- `expect.unreachable()` (bun:test) — asserting a forced check failure.

## File/criterion checklist (waves)

Wave 1 — disjoint owned paths, no shared test resource, ≤3 per wave:

- **U1** `.claude/hooks/tests/harness/scratch-repo.ts` (D1) + `.claude/hooks/tests/scratch-repo-lifetime.test.ts` (new file, criterion 2).
- **U2** `.claude/hooks/tests/csp-spine.test.ts` (D2 + criterion-1 case).
- **U3** `.claude/hooks/tests/capture-failure-mode.test.ts` (D4 + criteria-3a/3b cases).

Wave 2 — depend on nothing in wave 1, parallel with each other:

- **U4** `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (D5) + `.claude/hooks/tests/spec-sandbox-paths.test.ts` (D7) + `.claude/hooks/tests/spec-root-exit-probe.test.ts` (new, D8 probe input).
- **U5** `apply-change-routes.test.ts`, `direct-variant-route.test.ts`, `context-pages.test.ts`, `audit-routes.test.ts`, `context-delivery.test.ts` (D6 afterAlls).

Wave 3 — observation + report unit:

- **U6** runs criterion-4/5 observation commands (and criterion 1's passing half) under fresh `TMPDIR`s; records leftover listings in `report.md`. Needs waves 1–2 landed to observe the fixed behavior.

Docs: no agent or human doc affected — all changes sit inside test files/harness; no SKILL.md, AREA.md or docs/ page describes test scratch lifetimes. The wrong comment in capture-failure-mode and csp-spine's own header stay correct in place.

## Criteria → proof map

| # | Criterion | Proof | Boundary / what it catches | Command | Size | Rerun trigger |
|---|-----------|-------|----------------------------|---------|------|----------------|
| 1 | csp-spine prep/freshness throw → no `csp-spine-*`; passing run leaves none | In-file case "a throwing spine prep leaves no csp-spine-* scratch": `runSpinePrep(bogusDist)` where bogusDist/`_headers` is a directory → real `runPrep` rejects; assert zero `csp-spine-` under `os.tmpdir()`. Passing half observed: fresh-TMPDIR `bun run test:csp-spine`, list `csp-spine-*` before/after (also covers `csp-spine-fresh-embeds-`). | `loadBuiltHeaders` EISDIR in real runPrep; catches a prep that strands its scratch repo. | `akrogon run-check --name 'crit1' -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'`; observation `TMPDIR=$(mktemp -d); bun run test:csp-spine; find "$TMPDIR" -name 'csp-spine-*'` | test seconds (no build needed); observation minutes (astro build) | edits to csp-spine.test.ts prep/cleanup |
| 2 | `createScratchRepo` failing after `mkdtempSync` leaves no dir | New `scratch-repo-lifetime.test.ts`: `process.env.PATH` = empty stub dir (real exec ENOENT boundary, design's "missing binary on PATH") + `TMPDIR` = observed dir → `createScratchRepo` throws → assert zero `scratch-repo-life-` under the observed dir. | `execFileSync('git')` ENOENT after real mkdtemp; catches constructor leak. | `akrogon run-check --name 'crit2' -- bun test ./.claude/hooks/tests/scratch-repo-lifetime.test.ts` | seconds | edits to harness/scratch-repo.ts |
| 3 | second `prepareRun` failing, or failed `expectNoNewEntries`, leaves no `cfm-*`; check runs before removal | Two cases in capture-failure-mode.test.ts. (a) `prepareRun('default', spec, pending, () => { throw new Error('forced second-setup failure') })` → `toThrow` + zero `cfm-` under `os.tmpdir()` after drain. (b) marker file created in checkout after `gitStatus()` snapshot → `expectNoNewEntries` throws inside `finally` → nested `finally` drains `pending` → zero `cfm-`; marker removed. | Real setup-throw and real git-status check failure at the test's own finally ordering. | `akrogon run-check --name 'crit3' -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'cfm'` | seconds–a minute (two stub-claude children in 3b) | edits to prepareRun/finally ordering |
| 4 | `bun test` exit removes `tamdoma-hooks-spec-*` | Observation (design): fresh `TMPDIR`, run `bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts` (pass) and `SPEC_ROOT_EXIT_PROBE=fail bun test ...` (fail); assert zero `tamdoma-hooks-spec-*` each run. | Process-exit boundary; catches preload never unlinking its root. | `TMPDIR=$(mktemp -d); bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts; find "$TMPDIR" -name 'tamdoma-hooks-spec-*'` | seconds | edits to spec-sandbox-preload.ts |
| 5 | named files leave no root under fresh TMPDIR; kept holders untouched | Observation (design): per file — `TMPDIR=$(mktemp -d); bun test ./.claude/hooks/tests/<file>.test.ts; find "$TMPDIR" -mindepth 1 -maxdepth 1` shows none of that file's prefixes (`apply-change-routes-`, `direct-variant-route-`, `context-pages-spec-`, `audit-routes-spec-`, `context-delivery-`, `tamdoma-spec-setter/restore/absent-`; `tamdoma-hooks-spec-*` covered by crit 4). Separately list-only confirm `slot-scratch-artifact-*`/`effort-guard-artifact-*` under the default temp still exist. | afterAll/finally boundaries; catches module/spec-root leaks. | per-file `bun test` runs as above | seconds each (apply-change-routes slower) | edits to a listed file's root handling |

Restart boundaries: none — no long-running services; csp-spine's full run is the only multi-minute observation.

## Planned tests (committed red before product changes)

1. `csp-spine.test.ts` + "a throwing spine prep leaves no csp-spine-* scratch" — `runSpinePrep` with bogus `distRoot` (dir `_headers`) rejects; assert no `csp-spine-*` under `os.tmpdir()`. Red on current code: prep throws, scratch repo leaks → leftover non-empty.
2. `scratch-repo-lifetime.test.ts` (new) + "createScratchRepo removes its root when git init cannot run" — `PATH`→empty dir so `execFileSync('git')` throws ENOENT after `mkdtempSync`; `TMPDIR`→observed dir; assert no `scratch-repo-life-` inside. Red on current code: root leaks.
3. `capture-failure-mode.test.ts` + "a failing second prepareRun still removes the first scratch root" (preSpawn hook forces the throw; old code ignores the args → `toThrow` fails → red) and "a failed new-entries check still removes prepared roots" (marker file; old code ignores `pending` → roots unregistered → leftover `cfm-` → red). On the fixed tree both go green and exercise the real `prepareRun`/registration mechanism.
4. `spec-root-exit-probe.test.ts` (new, proof input for criterion 4 only — not itself a criterion test; passing by default, `SPEC_ROOT_EXIT_PROBE=fail` makes its second case fail).

New-test files are fresh paths (no trailer needed); cases appended to `csp-spine.test.ts` and `capture-failure-mode.test.ts` ride the fix commit or land in this planning commit with `Test-Change:` trailers naming the added cases and that no existing expectation changed.

## Verification

- Each planned test run red via `akrogon run-check`; outputs recorded below.
- `bun run hooks:typecheck` green on the final tree (the criterion-3 `pending`/`preSpawn` args are part of the fixed signature; on the pre-fix tree the new calls type-error — expected until the fix lands, runtime red is the recorded evidence).
- `checks.cheap` (`bun run framework:verify:cheap`) is the merge-covering check; no whole-suite requirement (brief names none).
- Observation listings → `report.md` at implement time.

## Implementation notes

- 2026-10-15 (D5 correction): `process.on('exit')` cannot satisfy criterion 4 — `bun test` 1.4.3 exits without emitting `exit`/`beforeExit` (probe: preload writing marker files in both handlers produced nothing across green/red/`--isolate`/multi-file runs; `bun -e` does emit `exit`). `afterAll` in the same preload fires in every one of those runs. Decision corrected to `afterAll`; criterion text and its pass/fail observation are unchanged, so this refines mechanism only, within plan scope. Same correction applied to D2 (`afterAll(() => fx.dispose())` for `createFixtureRoot`, whose `process.on('exit', dispose)` is equally inert under `bun test`).
- 2026-10-15 (planned-test correction): `capture-failure-mode` criterion-3b's first form spawned real `prepareRun` children and planted the checkout marker while they ran — the children hit the dirty-worktree refusal, orphaned `cfm-*` roots after drain, and the marker dirtied the following main test's tree. Corrected under the test-proof exception to `pending.push(mkdtempSync(...))` + marker + catch/drain, which exercises the same check-then-remove ordering without children. Commit `491cfcef3` carries the `Test-Change:` trailer citing real output.
- 2026-10-15 (check.fix, B F1): criterion 1's freshness arm gets a real failure case. `runFreshnessScenario(freshForms)` extracts the freshness test's scratch creation + finally + spawnSync body verbatim; the existing test calls it with the real forms path; a new lifetime case calls it with a nonexistent forms path — the real `verify-csp-freshness.ts` child exits nonzero, `expect(fresh.status).toBe(0)` throws after `embedDir` exists, and the test asserts no `csp-spine-fresh-embeds-` under `os.tmpdir()`. Shared function so the lifetime test exercises the freshness test's own cleanup, per B. Red shown against the pre-fix shape (rmSync moved out of finally), green after.
- 2026-10-15 (check.fix, B F2): criterion 3's cases exercise the main test's own control flow. `runCapturePair(spec, assertions, preSpawnSecond?)` extracts the main test verbatim — `pending`, `statusBefore`/`dirty` snapshots, both `prepareAndRegister` calls inside `try`, `expectNoNewEntries` in `finally` then `drainPending` in a nested `finally`. The main test calls it with its real assertions; the second-setup case passes a throwing `preSpawnSecond` (first call's child awaited inside the helper's outer finally before drain); the new-entries case's assertions write the marker file after children exit (no dirty-tree race — children already dead). `prepareRun`/`drainPending`/`prepareAndRegister` unchanged. Red shown against pre-fix shapes (sequential check+drain; setup calls outside try), green after.

## Open limitations

- SIGKILL leftovers stay with run-check/reconcile (brief) — out of scope.
- Other mkdtemp callers without removal stay under 2a.
- Freshness-throw arm shares the prep mechanism; proven by the prep test + full-run observation (D10).
- `createFixtureRoot`'s `process.on('exit')` self-cleanup is likewise inert under `bun test` (pre-existing, out of scope under 2a — its roots are already handled by callers' `dispose()`/tmp-sweep; flagged for a future leaf).

## Red-run record

Tests committed on the leaf branch before product changes: `593e0340b test(scratch-lifetime): red proofs for done-criteria 1-3`.

- **Criterion 1** (`akrogon run-check --name 'crit1-red' -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'`, run cf9be8f9): `runSpinePrep(bogusDist)` rejects inside real `runPrep`; leaked list `['csp-spine-bkZVzq']` ≠ `[]` → red for the stranded scratch repo.
- **Criterion 2** (`akrogon run-check --name 'crit2-red' -- bun test ./.claude/hooks/tests/scratch-repo-lifetime.test.ts`, run c20684f7): `execFileSync('git')` threw ENOENT under the stub PATH as designed; observed dir held `['scratch-repo-life-jKyRuy']` ≠ `[]` → red for the constructor leak.
- **Criterion 3a** (`akrogon run-check --name 'crit3-red' -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'removes'`): `Received function did not throw` — old `prepareRun` ignores `preSpawn`, so the forced second-setup failure never fires and the returned run reports a live `cfm-` scratch → red.
- **Criterion 3b** (same run): `expectNoNewEntries` correctly failed on `?? cfm-proof-marker.txt`; after drain, `cfm-* roots left under TMPDIR: cfm-cu6oAk, cfm-X7mAW3, cfm-cu6oAk-shaped leftovers` — 4 leaked `cfm-` roots because old `prepareRun` never registers into `pending` → red. On the fixed signature both calls populate `pending` at creation and the nested `finally` drains them.

All four fail for the intended missing behavior, not for unrelated breakage (18/1 filtered siblings skipped cleanly, harness loaded).
