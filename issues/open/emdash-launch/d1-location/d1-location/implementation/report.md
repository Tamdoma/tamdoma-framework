# Implementation report: d1-location

## Outcome

All six done-criteria green on committed head `6cad4c7c8` (base `5319be650`, branch `d1-location`). Three units ran delegated in two waves per plan.md; one planned-test correction landed as a separate commit.

## Changed files and reasons

### U1 — deploy-core bundle (worker commit `46c68ba6c`, cherry-picked as `d136fbc38`)

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `EMDASH_LOCATION_HINTS` + `EmdashLocationHint` (const-tuple + indexed union); `EmdashConfig.location?`; `PrepHandoff.inputs.emdash_location?`; `BringUpEvidence.emdash_d1_location?: string | null`; owned region `emdash_location` → `worker.emdash.location` (optional, owner prep, writers prep).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker.emdash.properties.location` enum of the six hints; the seven required fields unchanged.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — prep arm `inputs.emdash_location` optional enum.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `emdash_d1_location` null-or-string in the bring_up evidence arm.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `projectConfigFromPrep` writes `location` as stored ?? handoff ?? omitted (absence stays absent); `allocateEmdashResources` halts `INVALID_CONFIG` at `bring_up/allocation` with `config_path_hint: "worker.emdash.location"` when a new create is unavoidable and no location is set, and runs `d1 create <name> --location <hint>`; reuse paths (persisted uuid, name hit) never require it; `runEmdashBringUp` records `emdash_d1_location` (hint or `null`).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — one optional `emdash_location` input line.
- Recording `p3-d1-create-location/` + `cases.json` declaration — committed at synthesis (`d476e073`); U1 verified the declaration matches the implemented argv.

### U2 — restore drill (worker commit `0480ef8c8`, cherry-picked as `521c09a30`)

- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — `DrillInput.location?: EmdashLocationHint`; `DrillEvidence.d1_location` (hint or `null`); `steps()` first statement refuses `location === undefined` with `DeployHalt INVALID_CONFIG` naming `worker.emdash.location`, before manifest read, worktree and every create; create argv gains `--location input.location`; `main()` passes `ctx.config.worker.emdash?.location`.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md` — step 5 names `--location <hint>` + the refusal; Outputs gains `d1_location`.

### U3 — launch wiring (worker commit `8d97ded54`, cherry-picked as `ce330044b`)

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `validateDeployConfig` requires `worker.emdash` to be an object and `location` (when present) to be one of `EMDASH_LOCATION_HINTS`, throwing `LAUNCH_PREFLIGHT_FAILED` naming `worker.emdash.location`; `runLaunch` spreads `emdash_location` into the prep handoff inputs only when defined; `LaunchDeps.bringUpDeps?: BringUpDependencies` spread at the `runBringUp` call site.

### Test work

- `d476e0737` (synthesis): criterion tests committed red — `deploy-core.test.ts` describe("d1-location") for C1/C2/C4/C5 plus the argv expectation update; `restore-drill.test.ts` criterion-3 describe + `input()` default location; `launch-sequence.test.ts` C6; `launch-preflight.test.ts` invalid-hint case; `p3-d1-create-location` recording.
- `6cad4c7c8` (this pass, A's correction): the C6 launch test moved `deployConfigPath` to `spec/workspaces/website/infrastructure/deploy.yaml` under the repo-override scratch and staged `spec/shared/infrastructure/deploy-accounts.yaml`, because `runPrep` derives the registry from `dirname^4(project_config_path)` (deploy-core.ts `joinRegistryPath`) and ignores `registry_path`. The rerun clause was corrected: launch intake and stored config are the same file, so a rerun cannot carry a different handoff hint; it now asserts the reachable behavior (stored `wnam` kept, no `d1 create` on rerun) and the stored-beats-handoff variant stays proven by the C5 deploy-core case.

## Commands run

All kept output via `akrogon run-check`; cited logs live under `implementation/`.

- `check d1-location-deploy: 0 check-d1-location-deploy-1792311454164-2481382.log` — 4 pass (C1, C2, C4, C5) on `6cad4c7c8`.
- `check d1-location-drill: 0 check-d1-location-drill-1792311454608-2481884.log` — 2 pass (C3) on `6cad4c7c8`.
- `check d1-location-launch: 0 check-d1-location-launch-1792311458823-2484018.log` — 1 pass (C6, real prep handoff + real `runPrep` + real `runBringUp` allocation with injected `bringUpDeps`; observed argv `d1 create fixture-static-site-emdash --location wnam`, evidence boundary reached, `INVALID_CONFIG` at `repo_connection_uuid` as planned) on `6cad4c7c8`.
- `check d1-location-preflight: 0 check-d1-location-preflight-1792311459140-2484214.log` — 1 pass (invalid hint `moon` refused `LAUNCH_PREFLIGHT_FAILED` naming `worker.emdash.location`) on `6cad4c7c8`.
- `check emdash-prep: 0 check-emdash-prep-1792311040786-2071251.log` — 29 pass, emdash bring-up regression after U1.
- `check drill-suite: 0 check-drill-suite-1792311437455-2472991.log` — 40 pass, full drill suite after U2.
- `check u3-launch-sequence: 1 check-u3-launch-sequence-1792311193628-2181122.log` — U3 worker's full launch-sequence run: 30 pass, 1 fail (only the C6 test, then unfixed for the spec-path reason); the corrected test is green per the launch check above.
- `akrogon verify` — `verify cheap: 0 check-cheap-1792311490719-2485079.log`, `verify leaf 6cad4c7c8caae540a36dd98cd832b5888b901df3: green`. Wall time ~35s.

Wall times: all criterion runs are seconds; `akrogon verify` ~35s. No slow runs, no blocked checks.

## Refresh records

- Opening refresh: `git fetch` + rebase onto `origin/main` — branch already current (fetch output: "Current branch d1-location is up to date"), no moves; `AKROGON_BASE` re-read: `5319be650` unchanged.
- End refresh: `git fetch` no-op; `origin/main` confirmed ancestor of `6cad4c7c8`; base unchanged.

## Proof-to-criterion map

- C1 → `deploy-core.test.ts` d1-location "criterion 1" (argv `d1 create fixture-site-emdash --location wnam`, `emdash_d1_location: "wnam"`, listed D1 creates nothing) — deploy log above.
- C2 → same file "criterion 2" (`INVALID_CONFIG`, `config_path_hint: "worker.emdash.location"`, zero create argv incl. KV/R2) — deploy log.
- C3 → `restore-drill.test.ts` d1-location describe (argv `d1 create <drill> --location eeur`, `d1_location: "eeur"`; undefined location halts `INVALID_CONFIG` before manifest read) — drill log.
- C4 → "criterion 4" (six hints + absent validate; `moon` and non-strings fail) — deploy log.
- C5 → "criterion 5" (stored `wnam` survives a rerun handoff carrying `eeur`) — deploy log.
- C6 → `launch-sequence.test.ts` criterion-6 (real handoff `emdash_location: "wnam"` → real `runPrep` writes `location: "wnam"` → real `runBringUp` allocation argv `--location wnam`; rerun keeps `wnam`, zero creates) + `launch-preflight.test.ts` invalid-hint refusal — launch logs.

## Known limitations

- `BringUpEvidence.emdash_d1_location` is optional-nullable (`?: string | null`): a required field would force `null` into the static bring-up evidence literal, which the plan excluded from restructuring. Emdash bring-up always sets it.
- The launch-path rerun cannot exercise a different-hint handoff because intake and stored config are one file; that variant is proven at the prep boundary by C5. Recorded in the corrected test.
- Pre-existing baseline defect (not this leaf): the dev-build-emdash launch fixture's `src/pages/locations/[slug].astro` imports `comp-hero-location`, contradicting its composition map's `comp-hero` replacement; `runLaunchPreflight` on the unmodified fixture fails `REPLACED_FILE_EXTRA` at base (proven on `AC3` at base during synthesis, log `check-preflight-ac3-baseline-1792310663117-1639549.log`). The leaf's C6 tests drop that import only inside their copied fixture; the fixture file itself is untouched. `test:emdash-launch`/`test:emdash-fleet` are not in `framework:verify`.

## Unverified criteria

None. All six proven green on `6cad4c7c8`.

## check.fix pass (2026-10-18) — merge attempt 4ddd297c findings F1, F2

Prior reviewed: base `5319be650`, head `6cad4c7c8`. Handed off on rebased: base `975f25d9`, head `534eedd20` (review-B.md merge record). This pass ends on base `975f25d9`, head `d3e8a0bb0`.

### Reproducing commands (red on rejected head `534eedd20`, kept via run-check)

- F1 narrowed: `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t d1-location` → `check d1-location-c6: 1 check-d1-location-c6-1792327319695-3519972.log` (`preflightConfig.worker.runtime` expected "emdash", received undefined; current preflight is read-only).
- F2 narrowed: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live runner scripts carry no unlisted undeclared input reads'` → `check d1-location-f2: 1 check-d1-location-f2-1792327321281-3521462.log` (`deploy-core.ts:emdash_location` undeclared).
- F1 recorded command (merge): four-file `-t d1-location` run, `check merge-d1-criteria: 1 check-merge-d1-criteria-1792327153525-3447007.log`. F2 recorded command: `akrogon verify`, `verify verify: 1 check-verify-1792327220210-3446353.log`.

### Repairs

- `f90ad9bdc` — A's test correction (cited real merge output): C6 asserts the unchanged `wnam` intake after read-only preflight and `worker.runtime: "emdash"` on the post-prep written config. `Test-Change:` trailer carried. Green: `check d1-location-c6-fix: 0 check-d1-location-c6-fix-1792327395062-3567398.log`.
- `d3e8a0bb0` — worker sub-brief `implementation/brief-4.md` (u4 worktree, worker commit `6abd09b70`): `emdash_location` optional enum declared in `dev-cf-workers-deploy/SKILL.md` `inputs.optional`, matching `emit-deploy-config.md` and the handoff schema. Green: `check f2-manifest: 0 check-f2-manifest-1792327428409-3570747.log`.

### Reruns on committed head `d3e8a0bb0` (base `975f25d9`)

- Recorded/reproducing rerun: `check d1-location-criteria: 0 check-d1-location-criteria-1792327445316-3575603.log` — all four d1-location files, 8 pass 0 fail (C1–C6).
- F2 rerun: `check d1-location-f2-verify: 0 check-d1-location-f2-verify-1792327446773-3576043.log`.
- `akrogon verify`: `verify cheap: 0 check-cheap-1792327475065-3576148.log`, `verify leaf d3e8a0bb0a183a210e28ace10bec056c5d08a6b9: green`. Wall time ~35s; all criterion runs seconds. No slow runs, no blocked checks, no inconsistent checks.

### Refresh records

- Opening refresh: fetch clean, `origin/main` still `975f25d9`; branch up to date, no rebase.
- Post-repair refresh: fetch clean, `origin/main` still `975f25d9`; `git rebase origin/main` no-op.

No docs or index lines go stale: SKILL.md now matches `emit-deploy-config.md` and the handoff schema; no AREA.md touched.

## check.fix pass 2 (2026-10-18) — merge attempt e094c434 findings M-F1, M-F2

Prior reviewed/second-rejected: base `975f25d9`, head `d3e8a0bb0` (review-B.md memberless merge record). This pass ends on base `975f25d9`, repaired head `de2373e86`.

### Reproducing commands (red on rejected head `d3e8a0bb0`, kept via run-check)

- M-F1 narrowed: `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts -t 'criterion 1'` → `check mf1-repro: 1 check-mf1-repro-1792330342531-1140080.log` (expected 52 cases, received 53; this leaf adds `p3-d1-create-location`).
- M-F2 narrowed: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'owned-region manifest matches lifecycle ownership and resolves every schema path'` → `check mf2-repro: 1 check-mf2-repro-1792330344218-1141160.log` (`emdash_location` region absent from the expected literal).
- Rejected recorded command: `akrogon verify --attempt e094c434-…`, `verify verify: 1 check-verify-1792330257693-605795.log` (`test:recording-replay` + `test:cf-workers-deploy` red; `test:remote-image` also red, see below).

### Repairs (A's expectation corrections, one commit)

- `de2373e86` — `recording-replay.test.ts` criterion 1: the stale fixed total is replaced by the property every non-hidden `case.json` resolves a declared `pin_file` with matching version, unique case names, non-empty set (per review guidance, no second hardcoded inventory). `deploy-core.test.ts` owned-region expectation: `emdash_location` added (`worker.emdash.location`, optional, owner/writers prep) matching contracts.ts D3. Both `Test-Change:` trailers cite this leaf's additions. Green: `check mf1-fix: 0 check-mf1-fix-1792330356554-1153424.log`, `check mf2-fix: 0 check-mf2-fix-1792330356987-1153535.log`.

### Reruns on committed head `de2373e86` (base `975f25d9`)

- Reproducing subcommands per review-B.md: `check recording-replay-suite: 0 check-recording-replay-suite-1792330488686-1295855.log` (16 pass), `check cf-workers-deploy-suite: 0 check-cf-workers-deploy-suite-1792330589345-1297147.log` (524 pass).
- Recorded d1-location command rerun (test inputs changed): `check d1-location-criteria: 0 check-d1-location-criteria-1792330366368-1158616.log` (8 pass, C1–C6).
- `akrogon verify`: `verify cheap: 0 check-cheap-1792330397838-1161593.log`, `verify leaf de2373e86239c5ddca90e9a99dc62d7e1b4d157a: green`. Wall times: cf-workers-deploy ~99s, verify ~35s, others seconds.

### M-F4 disposition (remote-image, outside this diff)

`bun run test:remote-image` rerun on `de2373e86` exits 0: `check mf4-remote-image: 0 check-mf4-remote-image-1792330408244-1204746.log`. Separated halves confirm: `proxy-control.js` exit 0 and `run.js` exit 0 with `[PASS] no network attempts during build`. The log's trailing `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` is the proxy-control child's buffered stderr — its deliberate network attempt being correctly detected, which is the PASS condition, not a failure. The merge run's red was inconsistent on this leaf (no dev-build-astro file changed); on the repaired head the command is green, so no retry/known-red disposition is needed.

### Refresh records

- Opening and post-repair refreshes: fetch clean, `origin/main` still `975f25d9`; rebase no-op.

No docs stale: no AREA.md or index change.
