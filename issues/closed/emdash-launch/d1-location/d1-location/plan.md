# Plan: d1-location

`debate: no` — direct synthesis from brief and design.

## Decisions

- D1: The six hints live once as `EMDASH_LOCATION_HINTS` and `EmdashLocationHint` in `contracts.ts`; launch validation reuses the list, JSON schemas repeat the literals, and the CLI surface (`run-restore-drill` input plumbing) uses the type. (brief 4, design binding decisions)
- D2: `worker.emdash.location` is optional on `EmdashConfig` and in `project-deploy.schema.json` under `worker.emdash.properties`; seven required fields unchanged. (brief What bullet 1, criterion 4)
- D3: `emdash_location` is an owned region (`path worker.emdash.location`, presence optional, owner prep, writers prep). `projectConfigFromPrep` sets `location: preserved.emdash_location ?? handoff.inputs.emdash_location` only when the result is defined — stored wins on rerun, handoff seeds the first write, absence stays absent. (brief criterion 5, 6)
- D4: `allocateEmdashResources` runs its location refusal at the single point where a new `d1 create` is unavoidable (name lookup misses and no reusable id): `emdash.location === undefined` halts `INVALID_CONFIG` at `bring_up/allocation` with `config_path_hint: "worker.emdash.location"`, before any create. A create passes `["d1", "create", name, "--location", hint]`. `BringUpEvidence` gains `emdash_d1_location: string | null`. (brief criteria 1–2)
- D5: `PrepHandoff.inputs.emdash_location?: EmdashLocationHint` plus an optional enum property in `deploy-handoff.schema.json` prep arm; declared as an optional input in `emit-deploy-config.md`. (brief What bullet 3)
- D6: `DrillInput.location?: EmdashLocationHint`; `main()` passes `ctx.config.worker.emdash?.location`. `runDrill` refuses `location === undefined` with `DeployHalt INVALID_CONFIG` naming `worker.emdash.location` as the first statement of `steps()`, before the manifest read, the worktree and every create; the catch still records `status: "failed"` and the error code in the evidence file, and no resources exist so cleanup proves everything absent. `DrillEvidence` gains `d1_location: string | null`; the create becomes `["d1", "create", name, "--location", input.location]`. (brief criterion 3)
- D7: `validateDeployConfig` (launch-core) validates `worker.emdash` when present: must be an object, and `location` when present must be one of the six hints or throw `LAUNCH_PREFLIGHT_FAILED` naming `worker.emdash.location`. One gate serves the preflight write and the launch boundary. `runLaunch` spreads `emdash_location: config.worker.emdash.location` into the prep handoff inputs only when present. (brief criterion 6)
- D8: `LaunchDeps` gains `bringUpDeps?: BringUpDependencies`, passed through as `runBringUp(path, { accessHeaders: bringUpHeaders, ...(deps.bringUpDeps ?? {}) })`. Only tests inject it; production defaults unchanged. Needed for the real-allocation boundary C6 demands. No other implementation seam added.
- D9: New recording case `p3-d1-create-location` (`argv: d1 create {db} --location {hint}`, `runnable: false`) carrying the p3-d1-create recorded streams — the flag's live behavior is already proven by P5, the test only needs an answer. `cases.json` gains the matching declaration.
- D10: Evidence naming follows each file's existing convention: `emdash_d1_location` on bring-up evidence, `d1_location` on drill evidence. Both record the requested hint, never an inferred region.
- D11: Excluded per design: moving an existing D1, choosing a hint from audience, read replication, launch order/SITE (launch-inputs). `run-upgrade.ts` and `backup-site.ts` read `d1_database_name` only and are untouched.

## Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `allocateEmdashResources` (~:2608), `projectConfigFromPrep` (~:426), `readProjectDeployOwnedProjection` (~:299), `runEmdashBringUp` (~:2788)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `EmdashConfig`, `PrepHandoff.inputs`, `PROJECT_DEPLOY_OWNED_REGIONS`, `BringUpEvidence`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `deploy-handoff.schema.json`, `deploy-log.schema.json`
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `validateDeployConfig` (~:108), `runLaunchPreflight` (~:135, write at :232), `runLaunch` and the prep handoff (~:577)
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — `DrillInput`, `DrillEvidence`, `steps()` create at ~:339, `main()`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `describe("emdash bring_up")`, spawn/replay stubs, owned-region manifest test
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` + `helpers/fake-runner.ts`
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`, `launch-preflight.test.ts`
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/` + `_shared/scripts/recording-replay.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md`
- `learnings/LESSONS.md` (stash across worktrees; leaf artifacts go in the registered checkout's issues tree; `bun test` needs `./` prefix; worktree needs `bun install` — done)

## Interfaces

- `worker.emdash.location?: "wnam" | "enam" | "weur" | "eeur" | "apac" | "oc"`
- `PrepHandoff.inputs.emdash_location?: EmdashLocationHint`
- `DrillInput.location?: EmdashLocationHint`
- `wrangler d1 create <name> --location <hint>` (both create sites)
- `BringUpEvidence.emdash_d1_location`, `DrillEvidence.d1_location`
- `LaunchDeps.bringUpDeps?: BringUpDependencies` (test seam)

## Checklist (waves, ≤3 units each)

### Wave 1

- U1 — deploy-core bundle.
  - Owns: `contracts.ts` (hint type, `EmdashConfig.location`, `PrepHandoff.emdash_location`, owned region, `BringUpEvidence.emdash_d1_location`), `project-deploy.schema.json`, `deploy-handoff.schema.json`, `deploy-log.schema.json`, `deploy-core.ts` (projection region, prep emdash object, allocation flag + refusal, evidence field), `subroutines/prep/emit-deploy-config.md` (optional input line), `data/recordings/wrangler-4.143.1/emdash/{cases.json,p3-d1-create-location/}` (D9).
  - Tests (this pass, committed red): `deploy-core.test.ts` — new `describe("d1-location")` covering C1, C2, C4, C5; update of the `creates resources …` argv expectation for the new `--location` token; `writeEmdashPrepHandoff` gains `emdash_location`.
  - Shared test resources: emdash recordings dir + spawn stub (read/write).
  - Prerequisites: none.

### Wave 2 (both need U1 landed: the shared hint set, the `emdash_location` handoff property, the `p3-d1-create-location` recording)

- U2 — restore drill.
  - Owns: `run-restore-drill.ts` (`DrillInput.location`, refusal, create argv, evidence `d1_location`, `main()` plumbing), `subroutines/phases/restore-drill.md` (step 5 create wording + evidence field line), `test/restore-drill.test.ts` (new `describe("d1-location")` for C3, `input()` default location).
  - Shared test resources: emdash recordings via `helpers/fake-runner.ts` (read only; U1 owns the data).
  - Prerequisites: U1.

- U3 — launch wiring.
  - Owns: `launch-core.ts` (`validateDeployConfig` hint gate, `runLaunch` handoff spread, `LaunchDeps.bringUpDeps`), `test/launch-sequence.test.ts` (new C6 test), `test/launch-preflight.test.ts` (new invalid-hint test). Sibling file launch-inputs also edits `runLaunch`; this leaf adds lines, never restructures the function.
  - Shared test resources: emdash recordings dir read via spawn stub (U1's case read only).
  - Prerequisites: U1.

Wave sizes: 1 then 2. Not serial-solo.

## Criterion proofs

- C1 (create passes `--location`; existing DB needs none): `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'd1-location'` — test asserts the recorded wrangler argv `d1 create fixture-site-emdash --location wnam`, `evidence.emdash_d1_location === "wnam"`, and a state with the D1 already listed produces no `d1 create` argv. Boundary: real `allocateEmdashResources` + recorded-runner args. Failure caught: flag dropped or conditional lost. Size: seconds. Rerun: any allocation/args change.
- C2 (no location + no existing D1 ⇒ coded halt before any create): same command — test asserts `INVALID_CONFIG` naming `worker.emdash.location` and zero `create` argv (D1, KV, R2). Before/after: config on disk unchanged, no allocation commands. Size: seconds. Rerun: ordering changes in allocation.
- C3 (drill): `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts -t 'd1-location'` — asserts `d1 create <drill> --location eeur` in runner calls, `evidence.d1_location === "eeur"`, and `input` without location halts `INVALID_CONFIG` before manifest read, git and all creates. Size: seconds. Rerun: drill create path changes.
- C4 (schema): `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'd1-location'` — each of the six hints + absent validates under the full post-prep schema; `moon` and non-strings fail. Size: seconds. Rerun: schema or hint set changes.
- C5 (prep rerun keeps stored): same file — first prep stores `wnam`, second run's handoff carries `eeur`, rewritten config still `wnam`. Size: seconds. Rerun: projection or prep emdash-object changes.
- C6 (location-only launch): `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t 'd1-location'` — `worker.emdash: { location: wnam }` survives the real preflight write, the written prep handoff inputs carry `emdash_location: "wnam"`, real `runPrep` writes `worker.emdash.location: "wnam"`, real `runBringUp` allocation argv is `d1 create <worker>-emdash --location wnam`; rerun with intake `eeur` keeps `wnam` and creates nothing. Expected tail: `DeployHalt INVALID_CONFIG` at `repo_connection_uuid` (fixture `builds: {}`), post-allocation. Invalid intake `location: moon` refused `LAUNCH_PREFLIGHT_FAILED` at `runLaunchPreflight` (`launch-preflight.test.ts`, same `-t`). Size: seconds. Rerun: launch handoff, prep config writer, or allocation changes.

`checks.cheap` covers typecheck/lint but proves no criterion; it runs at merge via `merge_covers`.

## Red evidence (recorded at synthesis)

Filled per criterion below after runs (see "Synthesis red runs").

## Affected docs

- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — one optional input line `emdash_location` (U1).
- `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md` — step 5 create wording names `--location` and the evidence field (U2).
- No agent docs affected. Launch subroutine docs describe operator inputs (registry/deploy.yaml paths), not the prep handoff shape; `worker.emdash.location` is a deploy.yaml field documented by its schema and the launch intake — one sentence added to `launch-preflight.md` only if the leaf adds a named operator rule; skipped (YAGNI).

## Synthesis red runs

Each ran through `akrogon run-check` (logs under `implementation/`, `check <label>: <exit> <path>` lines recorded at run time).

- C1 — red: `INVALID_HANDOFF` (prep handoff schema rejects `emdash_location`) inside `prepareEmdashBringUpFixture`; the flag path cannot even run. Log `check-d1-location-deploy-1792310652274-1621715.log`.
- C2 — red: allocation created the D1 un-flagged and halted `EMDASH_RESOURCE_CREATE_FAILED` instead of `INVALID_CONFIG` naming `worker.emdash.location`. Same log.
- C4 — red: `validateWithSchema` returns false for every hint (`additionalProperties: false` on `worker.emdash`). Same log.
- C5 — red: second `runPrep` halts `INVALID_HANDOFF` on `emdash_location`. Same log.
- C3 — red: `d1 create` argv is `['d1','create',<drill>]` without `--location` and `input({ location: undefined })` runs the drill un-refused. `check-d1-location-drill-1792310656682-1628281.log`.
- C6 — red: written prep handoff has `emdash_location: undefined` (runLaunch does not emit it); invalid intake `location: moon` passes `runLaunchPreflight` (`expected CodedError, call succeeded`). `check-d1-location-launch-1792310714173-1716036.log`, `check-d1-location-preflight-1792310723647-1733911.log`.

Baseline note (not this leaf): the dev-build-emdash launch fixture's `src/pages/locations/[slug].astro` imports `comp-hero-location`, contradicting its own composition map's `comp-hero` replacement; `runLaunchPreflight` is red at base for every launch fixture test (`check-preflight-ac3-baseline-1792310663117-1639549.log` shows AC3 failing identically at HEAD). The C6 tests drop that import in their copied fixture so the location boundary is observed; the fixture defect itself is untouched.

## Notes

- The C6 real-boundary run halts deterministically after allocation because the launch fixture `deploy.yaml` carries `builds: {}` and the injected registry has no `worker_secret_envs`/`builds` uuids; the observed argv/config/handoff state before that halt is the proof. Restart boundaries: none special (not a slow run).
- `emit-deploy-config.md`'s `emdash` block and `deploy-handoff.schema.json` prep arm must stay in sync; both live in U1.

## Implementation notes (2026-10-18, check.fix)

- Runner input reads are verified against the owning skill's SKILL.md frontmatter `inputs` (input-manifest-vocabulary test): a new `handoff.inputs` key read by a runner script must be declared there, not only in the subroutine doc and handoff schema. `emdash_location` was declared in `emit-deploy-config.md` and `deploy-handoff.schema.json` (D5) but SKILL.md was missed; repaired this pass.
- After main moved prep inside `runLaunch` and made `runLaunchPreflight` read-only, the C6 launch test asserts the unchanged location intake after preflight and `worker.runtime: "emdash"` on the post-prep written config.

### Implementation notes continued (2026-10-18, check.fix round 2)

- Adding a recording case must update `recording-replay.test.ts` criterion 1; the fixed total of 52 broke on `p3-d1-create-location`. The expectation is now a functional property (every case.json resolves a declared pin with matching version, names unique) so later recordings need no count edit.
- Adding a `PROJECT_DEPLOY_OWNED_REGIONS` entry must update the `owned-region manifest` expectation in deploy-core.test.ts; `emdash_location` was added in contracts.ts but the literal was missed.
