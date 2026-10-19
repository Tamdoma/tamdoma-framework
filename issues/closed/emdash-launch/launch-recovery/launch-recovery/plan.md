# Plan: launch-recovery

Direct synthesis (`debate: "no"`) from brief.md and design.md. Design "Open for the plan": none. Live P4 is granted (readiness.yaml grant, widened G4 + G4c repo).

## Decisions

D1. `recoverGateClose` gains the proof chain; its contract becomes:

```ts
input: { evidenceDir, recordPath, deployConfigPath, projectRoot? }
deps: {
  closeGate, createCfRestClient,
  deployPlaceholder?: (input: { projectRoot, workerName }) => Promise<{ versionId: string }>,
  readGateCredentials?: (recordPath) => Promise<AccessCredentials | null>,
  fetch?, sleep?,
}
result: { closed: boolean; recovered: boolean }
```

Order for a `plan.kind === "worker"` record, fixed by the design and the brief's "between the first builds read and the trigger delete": `deployPlaceholder` (returns `{versionId}` parsed from wrangler's `Current Version ID:` line by the default impl) → `GET /workers/scripts/<name>/deployments` (exactly one deployment carries `versionId` at 100% and it is the newest by `created_on`) → authed probes of the setup/admin routes (each 404 or the placeholder marker) → `GET /builds/workers/<tag>/builds` (the pre-delete read) → `GET /builds/workers/<tag>/triggers` → `DELETE /builds/triggers/<uuid>` for every listed uuid and the persisted `builds.production_trigger_uuid` → `GET /builds/workers/<tag>/triggers` must be 0 → `GET /builds/workers/<tag>/builds` re-read then polled every 15 s until every build has a terminal `build_outcome`, bounded by accumulated wait budget 10 min (a no-op sleep dep still exhausts the bound) → `/deployments` re-read must still show the same deployment id serving `versionId` at 100% as the newest → `closeGate` → delete the credentials file → persist deploy config with `builds.production_trigger_uuid` removed. Any unproven step throws `LAUNCH_RECOVERY_UNSAFE` with the failing proof named in detail and the gate record still open (coded-error rule; one code, detail names the step). `deployPlaceholder` absent throws `LAUNCH_RECOVERY_UNSAFE` (recovery then needs `--project` or an injected dep); `readGateCredentials` absent or a missing file throws `LAUNCH_RECOVERY_UNSAFE` too.

Early exits stay: no record file → `{closed:false, recovered:false}`; closed record → same; `launch.json.import.verification === "verified"` → straight `closeGate` (same as today). `launch.json.bringup` is evidence only and no longer read by recovery. `plan.kind === "paths"` records keep the legacy close-only path. A recovery block `launch.json.recovery` records `recoveredAt`, `placeholderDeploymentId`, `deletedTriggerUuids`, and `buildPolls` (evidence per design "States and their consumers"; the rerun consumes only the cleared config field).

D2. Placeholder is a checked-in inert Worker: `.claude/skills/dev-build-emdash/kit/placeholder-worker/index.ts`, a Worker whose every route returns 200 with header `x-launch-placeholder: emdash-launch-placeholder` and a fixed body, plus `kit/placeholder-worker/wrangler.jsonc` (`main: "index.ts"`, `workers_dev: true`, `compatibility_date: "2026-09-01"`, placeholder `name`). The real `deployPlaceholder` dep calls `createWranglerRunner(account, false, projectRoot).text(["deploy","--config",kitConfig,"--name",workerName])`. Probe classification: status 404 OR response header `x-launch-placeholder` present. The marker constant lives in launch-core.ts and the kit file duplicates the literal (comment in kit).

D3. Route probes must authenticate through Access, so `runLaunch` writes `access-gate.credentials.json` (`client_id`, `client_secret`, mode 0600) beside `recordPath` right after `openGate`; it is deleted after a successful `closeGate` in both `runLaunch` and `recoverGateClose` (delete tolerant: missing file is fine). Same exposure profile as the `.env` `EMDASH_TOKEN` already written by claim; `registerSecret` both values at write and read. Never committed content is asserted absent by the leak test (file gone after close; record/evidence still credential-free). The rerun's `openGate` rewrites it for the new gate.

D4. Trigger targeting: uuids = union of `builds.production_trigger_uuid` from the deploy config and every uuid the trigger list returns (covers trigger-created-but-unpersisted crashes). All are deleted before the empty-list read. Config write uses `writeYamlAtomic` + `projectDeploySchema` (same pair `persistBuildResource` uses): drop `production_trigger_uuid`, and drop `provisioned` when it becomes unsatisfiable (`dependentRequired`). `builds:{}` or the whole `builds` block absent is legal and handled. Rerun then recreates the trigger in `runEmdashBringUp` (`config.builds.production_trigger_uuid ?? createBuildTrigger`) — which lands after the rerun's `openGate`/`proveGate`, satisfying "recreates the trigger after the gate proof".

D5. `cf-rest.ts` additions (owned surface per design): `listWorkerTriggers(workerTag)` → `GET /builds/workers/<tag>/triggers` paginated (`{trigger_uuid}` rows); `listWorkerBuilds(workerTag)` → `GET /builds/workers/<tag>/builds?per_page=100&page=n` paginated, returning `{build_uuid, status, build_outcome}`; and `listDeployments` widened to `{id, created_on, versions?: {version_id, percentage}[]}` (existing consumers ignore `versions`; upgrade.test/deploy-core stubs unaffected because the field is optional). Terminal = `build_outcome ∈ {success, fail, skipped, cancelled, terminated}`; everything else (including unknown or missing `status`/`build_outcome`) is pending — never a parse halt, matching `cf-rest.ts:131-136` semantics that unknown keeps it out of terminal.

D6. Rerun claim reconciliation: in `runLaunch`, when `launch.json.claim` is absent, try `EMDASH_TOKEN` from `<projectRoot>/.env` + `auth/me` role 50 *before* the setup-status branch (same skip path as the recorded-claim case). If it verifies, write `claim` with `skipped: true` and continue; if the token is absent or fails, the setup/status gate stands (step ≠ `start` → `LAUNCH_GUARD_FAILED`). This is the brief's "claim that happened without its record is reconciled" — the only reachable non-start claim state this seat can verify is a saved token whose server-side claim succeeded.

D7. CLI: `--recover-gate-close` accepts optional `--project` (required for the default `deployPlaceholder`; a `deployPlaceholder` dep in `cliMain`'s `LaunchCliDeps` also satisfies it) and optional `--registry` (already present; required to build the real client unless `recoverClientFactory` is injected). Usage text updated.

D8. Live proof `test/live/launch-recovery-live.ts`, copied shape from `fresh-bringup-live.ts` (same inventory/report/cleanup pattern, marker prefix `probe-<YYYYMMDD>-launch-recovery-<n>`): throwaway repo → inert bootstrap + tag → push → inputs → fill → package → `cliMain --launch` with `deps.bringUpDeps.createCfRestClient` wrapping the real client so `triggerBuild` throws after the trigger was persisted (forced failure after upload, gate open, real trigger + connection + resources recorded) → `cliMain --recover-gate-close --project --registry` → assertions (placeholder serving at 100%, inert routes, trigger list 0, all builds terminal, gate record closed, app/token ids absent) → `cliMain --launch` rerun reaching `gateClose` (asserts trigger recreated, recorded D1/KV ids unchanged, claim skipped via saved token) → grant cleanup with every absence read incl. second connection DELETE 404 code 12022 → `report.json`. Runs under the recorded grant on tamdoma-primary, once; failure cleans up the same way and records blockers with ids. Serial-solo run.

D9. Docs touched: `subroutines/launch/gate-close-recovery.md` (new behavior order + `--project` input), `SKILL.md` route-table line for `gate-close-recovery` (description + `project` input). No other agent or human doc names the recovery surface.

D10. Serial-solo: every planned unit shares `launch-core.ts` and/or the same stub surface, so implementation is one unit with no workers (implement-issue's serial-solo rule applies).

## Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunch`, `recoverGateClose`, CLI.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `CfRestClient`, `normalizeBuildStatus` (:131-136), `deleteBuildTrigger`, `listDeployments`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — `openGate`/`closeGate` (:315-335), `accessHeaders`, `GateRecord`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runEmdashBringUp` trigger wiring (:3049-3085), `allocateEmdashResources` (:2775), `persistBuildResource` (:988).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `builds` + `dependentRequired`.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` + `test/route-cli.test.ts` — stub shapes, fixtures, recover tests.
- `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` — live inventory/cleanup template.
- `readiness.yaml` grant cleanup steps (authoritative live cleanup order).

## Interfaces

- `CfRestClient.listWorkerTriggers(workerTag: string): Promise<Array<{ trigger_uuid?: string; uuid?: string }>>` — rows keyed defensively like `createBuildTrigger`'s uuid fallback.
- `CfRestClient.listWorkerBuilds(workerTag: string): Promise<Array<{ build_uuid?: string; uuid?: string; status?: string | null; build_outcome?: string | null }>>`.
- `CfRestClient.listDeployments` element gains `versions?: Array<{ version_id: string; percentage: number }>` (response schema extended; element type optional-agnostic for stubs).
- `launch-core.ts`: `PLACEHOLDER_MARKER` const; `RecoverGateCloseInput/Deps/Result` per D1; `LaunchJson.recovery?: { recoveredAt: string; placeholderDeploymentId: string; deletedTriggerUuids: string[]; buildPolls: number }`.

## Work units (one wave, serial-solo — shared files)

U1 (all product + tests + docs):
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (D5 methods + deployments versions)
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (D1 recovery, D3 credentials file, D6 reconcile, D7 CLI)
- `.claude/skills/dev-build-emdash/kit/placeholder-worker/{index.ts,wrangler.jsonc}` (D2)
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` (new; all stubbed recovery cases)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (recover tests rewritten to D1; reconcile test; credentials-file assertion)
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (recover tests: `--project`, new deps, credentials file)
- `.claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts` (new; committed with the test batch, run under grant during implementation)
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md`, `.claude/skills/dev-build-emdash/SKILL.md` (D9)

## Criteria → proof

Each criterion names the observing command. New test file `test/launch-recovery.test.ts` committed red before product code (run-check label `test-launch-recovery`); existing-file edits (launch-sequence, route-cli) carry the `Test-Change` trailer.

- C1 (placeholder deploy → serving proof → route proof → close order): `bun test ./.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` case "recovery deploys placeholder, proves inert routes, quiesces builds and closes" — asserts the exact dep/client/fetch call order and `launch.json.recovery`; plus "recovery with no bringup still proves and closes". Product failure caught: closing while an EmDash setup surface is still live. Size: seconds. Rerun: any reorder.
- C2 (trigger delete first; pending states keep gate open; race caught post-delete): same file, cases "queued|running|initializing|stopped-without-outcome|unknown build halts at the bound" (one case per state), "build appearing between first builds read and trigger delete is caught by the post-delete read", "non-empty trigger list after delete halts". Observes: `closeGate` never called, `closed_at` still null, `LAUNCH_RECOVERY_UNSAFE` code. Size: seconds. Rerun: classification/order changes.
- C3 (placeholder not serving or a setup route answering keeps gate open): same file, "serving version not the placeholder deployment halts", "percentage below 100 halts", "serving version swapped between quiescence and close halts", "a setup route answering non-inert halts". Observes code + zero `closeGate` calls. Size: seconds.
- C4 (rerun reuses recorded resources, recreates trigger after gate proof, reconciles record-less claim): same file, "rerun after recovery reuses persisted ids and recreates the trigger" — recovery clears `builds.production_trigger_uuid` (yaml re-read), `runBringUp` stub asserts `createBuildTrigger` invoked with `openGate`/`proveGate` already in order, `openGate` count is 1; and "rerun reconciles an unrecorded claim from the saved token" — no `claimSetup` call, `claim.skipped === true`. Size: seconds.
- C5 (live forced failure → recovery): `bun --env-file=<framework>/.env ./.claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts` run once under the grant; `report.json` asserts placeholder 100% serving, inert routes, all builds terminal, trigger list 0, gate closed, recorded app/token ids absent, rerun reaches `gateClose`. Observes the real Workers/Builds/Access boundary — the product failure a stub cannot see (real trigger, real pending build semantics). Size: ~20-40 min. Rerun: once after failure per the grant bounds; restart boundary = rerun the script from a bumped PROBE_INDEX (inventory is per-run).
- C6 (live cleanup + absence reads): same script's cleanup section and `report.cleanup` steps — each inventory entry read back absent (trigger list 0, builds terminal, connection second DELETE 404/12022, Access lists without ids/names, Worker 404/10007, D1 404/7404, KV+R2 lists, GitHub 404); pending build at the bound stops cleanup as a recorded blocker. Size: included in C5's run. Rerun: any leftover records a blocker, never silent.
- Existing checks: `bun run framework:verify:cheap` (leaf's own typecheck+test surfaces) stays green; merge runs the repo `verify` check as configured.

## Red evidence (plan.synthesis)

Committed `78707efad` before any product code.

- `check test-launch-recovery: 1` — all 19 cases fail: 17 on the old `recoverGateClose` (returns `closed:false` or the old unsafe rule instead of running the proof chain) and the two rerun cases on the old `runLaunch` claim path. Log: `implementation/check-test-launch-recovery-1792339214593-2449300.log`.
- `check test-placeholder-worker: 1` — module missing (`kit/placeholder-worker/index` does not exist). Log: `implementation/check-test-placeholder-worker-1792339236279-2458044.log`.
- `check test-launch-sequence: 0` — the five kept/adapted cases pass on the old code (expected; they cover unchanged semantics). Log: `implementation/check-test-launch-sequence-1792339220745-2450609.log`.
- `check test-route-cli: 1` — the rewritten recover case fails `USAGE: --recover-gate-close takes only ...` (old parser rejects `--project`). The same run shows `route-cli launch writes launch.json on stubbed success` red **at clean base** (verified via stash: `stubLaunchFetch` has no `/` route so `checkLiveness` gets 404); pre-existing, not this leaf's scope. Logs: `implementation/check-test-route-cli-1792339236157-2451619.log`.
- The live script is not run here (real grant, 20-40 min, once per the grant bounds); it fails today because the product code does not exist.

## Risks / notes

- R1. Credentials file beside the record is project-resident for the gate's open window; mitigations: 0600, deleted on every successful close, redaction registered, never logged, and leak test asserts absence + no secret strings in record/evidence.
- R2. An old open record without a credentials file can no longer close automatically (probes can't authenticate) — it halts UNSAFE with the operator action named. Accepted: records in that state are exactly the unproven ones.
- R3. `plan.kind === "paths"` records (custom-domain freeze gates) keep the legacy close-only path; the launch path never writes them.
- R4. Brief's "(A; deviates from Taken's trigger kept)" and design's trigger-delete decision are applied verbatim: delete + recreate on rerun, no disable call exists.
- R5. Deployment identity is newest-`created_on` + the placeholder `version_id` at 100%, both read from `/deployments`; the default `deployPlaceholder` returns its ids by parsing wrangler's deployment table (deployment ids differ from version ids — recorded lesson). A post-placeholder deployment by an outside actor between reads flips C3's post-quiescence re-read red by design.

## Implementation notes (2026-10-18)

- Live run `probe-20261018-launch-recovery-1` proved a name confusion: `record.plan.workerTag` is the hex builds tag, not the script name. Deploying the placeholder under it created a stray worker; the serving read passed on the wrong worker and probes correctly refused on the still-live setup surface. The fix refines D1/D2: the placeholder deploy and both deployments readbacks use `config.worker.name`; builds and trigger reads keep `record.plan.workerTag`.
- Same live run showed workers.dev serving lags the deployments read: probes now retry on any non-inert answer, 15 s interval, accumulated-wait bound 5 min, then LAUNCH_RECOVERY_UNSAFE — same shape as the builds bound.
- The leaked worker `75a3208ce1514ff7a12f51696ed9d7c7` was deleted by hand under the grant; every other created resource was removed by the run's cleanup with absence reads.
- Criterion C5/C6 proof needs one more live run on a fresh probe index; this pass's single run is spent.
