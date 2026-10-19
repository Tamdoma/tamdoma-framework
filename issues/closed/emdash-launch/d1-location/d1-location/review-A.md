# Review A: d1-location

- Base: `5319be650` (AKROGON_BASE)
- Reviewed head: `6cad4c7c8` (branch `d1-location`, 5 commits)
- Verdict: **ready**

## Scope

Diff `5319be650..6cad4c7c8` = 18 files: contracts.ts, deploy-core.ts, three deploy schemas, run-restore-drill.ts, restore-drill.md, launch-core.ts, emit-deploy-config.md, cases.json + p3-d1-create-location recording, and four test files. No `AREA.md` files in the diff, none reviewed. `learnings/LESSONS.md` untouched — no lesson claims to check.

## Criterion-by-criterion check against the diff

- **C1** (`d1 create <name> --location wnam`; listed DB creates nothing): `allocateEmdashResources` creates with `["d1","create",name,"--location",location]` only inside the listed-miss branch; persisted id and name hits reuse unconditionally. Green proof `check d1-location-deploy: 0 .../check-d1-location-deploy-1792311454164-2481382.log` on `6cad4c7c8` asserts argv, `emdash_d1_location: "wnam"`, and a no-create reuse run.
- **C2** (no location + no existing D1 ⇒ coded halt before any create): `emdash.location ?? halt("INVALID_CONFIG", …, "bring_up/allocation", { config_path_hint: "worker.emdash.location" })` sits before the create call; KV/R2 creates come later. Test asserts `INVALID_CONFIG` and zero create argv (D1/KV/R2). Same log.
- **C3** (drill create `--location <hint>` + evidence; absent ⇒ halt before first create): `steps()`'s first statement halts `INVALID_CONFIG` naming `worker.emdash.location`; the create argv carries `--location input.location`; `d1_location` seeded in the initial evidence literal (`null` when refused); `main()` passes `ctx.config.worker.emdash?.location`. `check d1-location-drill: 0 .../check-d1-location-drill-1792311454608-2481884.log`.
- **C4** (schema accepts six hints + absent, refuses others): `project-deploy.schema.json` `worker.emdash.properties.location` enum, required list unchanged. Deploy-core criterion-4 test validates each hint, absence, `moon`, non-strings. Deploy log.
- **C5** (prep rerun keeps stored): `PROJECT_DEPLOY_OWNED_REGIONS.emdash_location` (owner prep, optional) + `projectConfigFromPrep` `preserved ?? handoff ?? omit`. Criterion-5 test runs two preps (stored `wnam`, rerun handoff `eeur`) and asserts `wnam` survives. Deploy log.
- **C6** (location-only intake reaches allocation; invalid hint refused; rerun keeps stored): `validateDeployConfig` refuses non-object `worker.emdash` and off-enum `location` with `LAUNCH_PREFLIGHT_FAILED` naming the field; `runLaunch` spreads `emdash_location` only when defined; `LaunchDeps.bringUpDeps` seam injected into the real `runBringUp` call. Real boundary proven: `check d1-location-launch: 0 .../check-d1-location-launch-1792311458823-2484018.log`, `check d1-location-preflight: 0 .../check-d1-location-preflight-1792311459140-2484214.log`.

## Checks and verification

- `akrogon verify` on `6cad4c7c8`: `verify cheap: 0 .../check-cheap-1792311490719-2485079.log`, `verify leaf 6cad4c7c8caae540a36dd98cd832b5888b901df3: green`. No red checks to disposition.
- Regressions after unit landings: `check emdash-prep: 0` (29 pass), `check drill-suite: 0` (40 pass), U3's `check u3-launch-sequence: 1` had only the then-unfixed C6 failure.
- `Test-Change:` trailers present and correct on the two commits touching `src/test-files.ts`-matched files (`d476e073` adds cases + one cited argv expectation change; `6cad4c7c8` corrects the C6 case against real `joinRegistryPath` behavior).

## Design compliance

Optional field, no default/inference, six hints only, refusal before mutation on both create sites, full writer path (handoff → emdash object → type → schema → owned projection → drill input), evidence records the requested hint. Exclusions respected: no D1 move, no audience-based choice, `run-upgrade.ts`/`backup-site.ts` untouched, no launch-order changes (sibling leaf).

## Doc check

Changed behavior opened in docs: `emit-deploy-config.md` documents `emdash_location` accurately (required only for a new create); `restore-drill.md` step 5 names `--location <hint>` and the `INVALID_CONFIG` refusal, Outputs names `d1_location`. Other doc surfaces naming `d1` (health.md) are read-only flows — no documented behavior changed there. `deploy-log.schema.json` mirrors the new evidence field.

## Nits

- **N1 — launch fixture/kit drift at base (pre-existing, not this diff's source)**: the dev-build-emdash launch fixture's `src/pages/locations/[slug].astro` imports `comp-hero-location.astro`, which its own `inputs/composition-maps/templates/locations.json` replacement (`comp-hero`) drops, so `runLaunchPreflight` on the unmodified fixture halts `REPLACED_FILE_EXTRA` at base — proven at base by `check-preflight-ac3-baseline-1792310663117-1639549.log` (AC3 fails identically at HEAD). Realistic source: any `bun test launch-preflight.test.ts` run on main. Consequence today: launch-boundary suites are red on main; `test:emdash-launch`/`test:emdash-fleet` are outside `framework:verify`, so verify hides it. Deferred here because the fixture is outside this leaf's surface and untouched by its diff; promote to a standalone issue (seed intake) with the baseline log as evidence.
- **N2 — `BringUpEvidence.emdash_d1_location` is optional-nullable** (`?: string | null`) rather than `string | null` required: a required field would force `null` into the static bring-up evidence literal, which the plan excluded. Deferred: emdash bring-up always sets it; the evidence schema admits the value. Promote only if a consumer needs the key guaranteed present.
- **N3 — C6 rerun cannot carry a differing handoff hint**: launch intake and stored config are the same file, so the stored-beats-handoff variant is unrepresentable in the launch path; the test asserts the reachable rerun (stored `wnam` kept, no create) and C5 covers the differing-hint variant. Recorded in the test; no action unless a future reviewer reads the criterion literally at launch level.

## Operator actions

None.

## Verdict

ready — all six done-criteria proven green on `6cad4c7c8`, `akrogon verify` green, minimal diff confined to the plan's owned surfaces, no Findings reaching the fix bar inside this leaf's diff.
