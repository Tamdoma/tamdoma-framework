# Implementation report — check-scratch

Lane: `check-scratch` @ `a14489564` (7 leaf commits on `35bd4ce02db8`).

## What landed

- **`scratch-repo` harness** (`b5167b5b8`): `createScratchRepo(prefix)` — mkdtemp git repo, `.claude` symlinked to the checkout, `cleanup()`.
- **Wave 1 writers** (`719f3df2b`, `cc7325eda`, `fcd573277`): 19 test files moved to mkdtemp/scratch-repo roots; `check-slot-scratch-run --artifact`, `run-slot-scratch --receipt` caller-named with os.tmpdir defaults.
- **Sensor** (`a6d9275ab`): `run-with-root-state-guard.ts` `--check-scratch` flag — diffs `git status --porcelain --ignored` (`!!` + recursive dir children, no symlinks, `node_modules`/`.pi-command-logs` excluded) before/after the child; exits 1 naming each new path; `hooks:selftest` wired through it; `test:renderer-expectations` `.temp` args dropped.
- **Capture route** (`5382ebc28`): `TAMDOMA_CAPTURE_DIR` honored by `dispatch-costs`; `session-trace`/`run-effort-guard-live`/`stop-excluded-worker` route it; `run-effort-guard-live`/`check-effort-guard-live`/`run-batch-lane-trace` defaults → mkdtemp; `dispatch-costs-route.test.ts` proves routing.
- **Skills + drivers tail** (`dcce7ac36`, `a14489564`): ~40 files — `spine.ts` link dir → `dirname(projectDir)/.temp`; `verify-connector-fixtures` `fixtureDeliverableDir` mkdtemp (fixture `log_path` strings kept); capture-script defaults mkdtemp+printed; unowned drivers (`check-apply-change-proof`, `test-satellite-network-blueprint`, `record-mockup-*`, `record-satellite-write-stage`) moved; docs/comments updated.

## Defects the sensor caught and the lane fixed

- `resetTestSpecRoot()` deleted `TAMDOMA_TEST_SPEC_ROOT` instead of restoring it — spawned children materialized `.spec/` in the checkout (`36aa243f9` fix + `b2ea42b58` test update).
- `shape-inline-trace` receipt re-pinned (`434eb1e37`): `design-create-components` tree moved by the leaf.
- `validate-handoff-fixtures.test.ts` dead `.temp` mkdir/rmSync removed (in `a14489564`).

## Verification

- `bun run hooks:selftest` — 3515 pass, 0 fail; `git status --porcelain --ignored` identical before/after (`!! .env`, `.pi-command-logs/`, `node_modules/` only). Sensor live in the command path.
- `hooks:parity` 23/23; `contracts:verify` ok; `hooks:typecheck` clean.

## check.fix round 1 (review-B F1–F5)

B repaired F1 (`c9293977b` test + `32547d9da` fix): afterEach teardown for the ledger/deploy/setup/render fixture roots + process-boundary proof file `scratch-writer-cleanup.test.ts`. A repaired F2–F5 in two waves:

- `b7fed1fb4` + `8ad64af0c` — F2: `run-batch-lane-trace` owned-root exit handler (removed unless a receipt exists; caller roots untouched); `run-effort-guard-live` exports each run's `.spec` under `<receipts>/consumers/<run>/`, repoints `receipt.consumer`, prunes the copied trees; CLI-boundary proofs appended to `scratch-writer-cleanup.test.ts`.
- `fa42e61a2` — F2+F4: `capture-shared.finishEvidenceRun` (consumer cleanup + owned-root lifecycle); `failureDir()` now routes under `<evidence-root>/failure-<case>-<stamp>`; `capture-review`/`capture-verify`/`capture-stage-4-pitch` remove consumers + default roots on success, keep+print on failure; `variant-geometry` prints its retained-evidence dir.
- `8e0f2d4b6` — F3: `acquireConsumerMutex` exported + re-entrant; both mockup recorders hold it for the whole run; `claimConsumerScratch` removes link+root on exit/signals; real-flock pair proof in `context-acceptance-consumer-lock.test.ts`.
- `6cc49f8c5` — F5: `scratch-writer-isolation.test.ts` — route/absent proofs for site-fixture, network-fixture, batch-lane-fixtures, gate-repairs-adapter + the overlapping site/network pair case.

Final gate: `bun run hooks:selftest` 3530 pass / 0 fail (235 files), ignored set identical before/after; `hooks:parity` 23/23; `contracts:verify` ok; `hooks:typecheck` clean. One empty `.temp/fixtures/lens-connector` dir (pre-repair residue, not an ignored entry) removed by hand.

## check.fix round 2 (B re-check F2/F4/F5 + repair-introduced F6)

B repaired F6 itself (`79f562fde` test + `c5f364d74` fix): runner records `transcript_consumer` before repointing `consumer`; checker uses it for the projects-slug lookup; `effort-guard-export.test.ts` proves all four real runner receipts checkable after owned-root removal.

A repaired the remaining F2/F4/F5:

- `3bd5b60a4` — F2 batch-trace: `pruneConsumerToReceipt` deletes every consumer file outside the receipt-bound set after the receipt write (checker dereferences absolute paths, so paths stay put; transcripts live outside in `~/.claude/projects`). Proof case added to `scratch-writer-cleanup.test.ts`.
- `4fd6ba42b` — F2 pitch + F4 geometry: failed cases keep `failure.json`/`trap.log`/`.spec`/`.temp` and lose the consumer (printed, `--evidence-root` added); `variant-geometry` honors `TAMDOMA_CAPTURE_DIR`.
- `eda6230a5` — F5: same-writer site/site + network/network overlap proofs; route/absent cases for the remaining reachable moved inventory (~40 new cases); live-only writers mapped, not faked.

Final gate: `bun run hooks:selftest` **3575 pass / 0 fail** (236 files), ignored set identical; `hooks:parity` 23/23; `contracts:verify` ok; `hooks:typecheck` clean.

## check.fix round 3 (B re-check F5/F7; B repaired CSP+geometry proofs + F7)

B repaired in round 3: CSP embed root finally-cleanup + absence proof (`459c3429c`+`c50d2910c`), geometry named-holder proof (`75cd24d3a`), and repair-introduced F7 (caller `--evidence-root` deleted on success — `38c02a14d`+`39c7faf0f` records root ownership, removes only owned case dirs).

A supplied the remaining F5 planned units — runnable failure-mode proofs via stub `claude`, no live sessions:

- `f5bfa949e` + `f86e2457d` — `capture-failure-mode.test.ts`: 7 capture scripts × caller-holder + default-root failure matrix (evidence inside holder, sentinel survives, consumers pruned, checkout unchanged). Caught a real defect: `capture-local` wiped committed recordings before outcome; moved to success path.
- `9f0b8a613` — `driver-failure-mode.test.ts`: mockup recorders (flock released, link+mkdtemp gone), batch-trace `--scratch-root` failure keeps debug tree in holder with no default-root leak, effort-guard owned/caller root failure dispositions.
- `5a84019e9` — flake fix in the isolation harness: `fs.watch` close dropped queued inotify events; `finish()` now drains before close (the `batch-sentinel` red B saw was this, plus `playback-probe` was a timing flake passing standalone and on base).

Final gate: `bun run hooks:selftest` **3597 pass / 0 fail** (239 files), ignored set identical; `hooks:parity` 23/23; `contracts:verify` ok; `hooks:typecheck` clean.

## merge-gate F9 repair + replay evidence

B's merge attempt rebased the leaf onto `origin/main` (`ee8255d`), which landed root-influence's `detectRepoRoot` env/cwd toplevel guard. F9: 18 red cases where leaf tests pin `CLAUDE_PROJECT_DIR=<scratch>` in-process while cwd stays in the real checkout. B repaired F5's retained batch failure evidence and F8's recorder-proof data loss first (`95f0d6180`..`61aaa948f`).

A repaired F9 with `2826a62ca`: in-process pins moved to `resetRepoRootCache()` + `setRepoRootOverride(scratch.root)` (the API built for named-caller root binding, exempt from the env/cwd guard) across `gate-repairs-adapter`, `apply-change-routes`, `residue-triage`, `csp-spine`. Spawned children keep `env` + `cwd` pairs. Production `detectRepoRoot` untouched.

**Merge replay evidence** (required by the merge-gate note):
- Rejected command: `akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c \'bun install --frozen-lockfile --backend=copyfile\' && akrogon guard own-modules && sh -c \'bun run framework:verify\''`
- Rejected base/head: base `ee8255d11184f58ff7ba9fcd0214b4103454a0eb`, head `61aaa948fa5d6813b2e0fda8e582004c5d992a31` — exit 1, 3615 pass / 18 fail.
- Replay base/head: base `ee8255d11184f58ff7ba9fcd0214b4103454a0eb` (unchanged), head `2826a62ca`.
- Replay result: the failing stage `hooks:selftest` exits **0 — 3633 pass / 0 fail across 243 files** (354s), all 18 named cases green; ignored set identical before/after; `hooks:parity` 23/23; `contracts:verify` ok; `hooks:typecheck` clean. The full `framework:verify` runs under the merge replay gate.

## F10 — full rejected-command replay (complete)

The exact rejected command was replayed at the repaired head. Two intermediate reds surfaced concurrency flakes in this leaf's own proof harness (not production defects) and were fixed:

- Replay 1 (head `35bb9e353`): red — `capture-failure-mode` asserted full `git status` equality and tripped on a concurrent test legitimately removing pre-existing ignored `csp-spine/site` fixtures. Fixed by asserting *no new entries* (`35bb9e353`).
- Replay 2 (head `610c7a487`): red — `driver-failure-mode`'s trace case hit `assertCleanTree` on checkout dirt left by concurrent tests; fixed by running the real script from a private clean git copy, same `recorder-proof-isolation` pattern (`610c7a487`).
- Replay 3 setup: red — a spawned `bun test` child hit bun's 5s default timeout under suite load; children now get `--timeout=30000` matching the selftest (`e543c2834`).

**Replay 4 — the rejected command, exit 0.**
- Command: `akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c \'bun install --frozen-lockfile --backend=copyfile\' && akrogon guard own-modules && sh -c \'bun run framework:verify\''` (verbatim from `implementation/merge-56737d2e-evidence/verify-command.txt`).
- Rejected base/head: `ee8255d` / `61aaa948f` — exit 1 (18 F9 fails).
- Replay base/head: `ee8255d` / `e543c2834` — exit 0.
- Full log: `implementation/check-verify-1791709530037-2416504.log`. All lanes Done: `verify:cheap` 14.5s, `hooks:selftest` 398s (**3633 pass / 0 fail / 243 files**), `rest-a` 258.7s, `rest-b` 243.6s, `test:cf-workers-deploy` 294.6s, `test:render-satellite`, `test:variant-review`, `test:audit-satellite-network`. No `error:` or `exited with code` lines.

## Boundary notes

- `run-satellite-live-replay.ts` keeps `ROOT/.temp` default — sibling `recording-consumers` owns it.
- `capture-review`/`capture-verify` `--case cleanup` now requires `--evidence-root`.
- `check-effort-guard-live` `.temp` read-fallbacks retained for old receipts.
