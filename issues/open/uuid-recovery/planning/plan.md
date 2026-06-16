# Planning Brief — uuid-recovery

Seed: `issues/uuid-recovery.md` (imported as pre-planning source material)

## User Intent Snapshot

- **Requested change**: Make the Workers Builds wiring step of `bring_up` safely repeatable and self-recording, so an interruption after Cloudflare resources are created but before the terminal evidence write does not strand the resolved connection/trigger UUIDs or cause a re-run to create duplicate triggers.
- **Outcome sought**: Re-running `bring_up` after a mid-pipeline failure reuses the triggers/connection that already exist instead of POSTing duplicates, and the resolved UUIDs are recoverable into `deploy.yaml` (or deterministically re-resolvable) rather than lost.
- **Why this matters now**: The crash window is not rare — it was hit on the first real bring-up (landing-pages Phase 22, 2026-06-15): triggers created, first build succeeded, run threw at the liveness gate, UUIDs lost, `builds:` left empty, and live list endpoints returned 404/empty so the orphaned triggers could not be read back. Because index-less landing packages reliably fail the post-wiring liveness probe, this is the default outcome for a whole blueprint's worth of deployments.
- **Constraints and exclusions**: Do not weaken the requirement that the first build reaches terminal success before liveness; secret/token handling and redaction are unchanged; this issue is Workers Builds wiring only — liveness-root assumption, GitHub repo provisioning, and prep→consume schema drift are separate seeds.
- **Decision trigger**: Approve a planning direction that fixes idempotency and recoverability of the wiring step without skipping any deploy gate, then advance to implementation planning.

## How The System Actually Works

```
runBringUp (deploy-core.ts:257)
  wrangler deploy ............ establishes Worker
  listWorkerScripts → workerTag
  connectRepository (PUT) .... idempotent; repoConnectionUuid    ─┐
  firstBuildToken                                                  │ created /
  createBuildTrigger (POST) .. production trigger uuid             │ resolved
  createBuildTrigger (POST) .. preview trigger uuid                │ in memory
  triggerBuild (POST) ........ firstBuildUuid                      │ only
  pollBuild .................. must reach "success"                │
  checkLiveness  ◄── THROWS HERE on index-less packages          ─┘
  ─────────── single terminal write ───────────
  writeJsonAtomic(bring-up evidence)  ◄── only place UUIDs persist
  catch: writeFailure(deploy-error.json)  ◄── written on throw, but carries
                                              NO UUIDs (code/message/phase only)
```

The persistent project config `deploy.yaml` is written once during `prep` (`projectConfigFromPrep` sets `builds: {}`) and read back at the start of `bring_up` (`readProjectConfig`). Its schema already reserves a `builds:` block for `production_trigger_uuid`, `preview_trigger_uuid`, and `build_token_uuid`, and `firstBuildToken` already reads `config.builds.build_token_uuid` as input — so recorded build state is already a consumed surface, just never written back during bring-up.

## Scope

- `cf-rest.ts` `createBuildTrigger` (lines 140-149): non-idempotent POST with no pre-create reconcile, and the absence of any connection/trigger list method on `CfRestClient`.
- `deploy-core.ts` `runBringUp` ordering (lines 257-331): trigger creation (273-298), first-build trigger+poll (299-301), and liveness (302) all precede the single terminal evidence write (303-325); a throw at liveness lands in the catch (327-329), which writes `deploy-error.json` without the resolved UUIDs.
- The `builds:` block of `project-deploy.schema.json` / `deploy.yaml` as the persistence surface for connection and trigger UUIDs.
- The `writeFailure`/`DeployError` artifact (`deploy-core.ts:70-81`, `contracts.ts:204-211`) as the candidate recovery-record surface when readback is unavailable.

## Non-Goals

- Do not change the liveness gate ordering or strength; the first build must still reach terminal success before liveness runs.
- Do not touch GitHub repo provisioning, the liveness-root assumption, or prep→consume schema drift (separate seeds).
- Do not alter the `go_live` lane, custom-domain attach, or canonical redirect.
- Do not change secret/token resolution or redaction.
- `prep` re-run behavior is out of scope: prep deliberately rewrites `builds: {}`; recovery targets `bring_up` re-run, not a fresh prep.

## Deliverables

- A reconcile-before-create path for both production and preview triggers in `runBringUp`.
- Incremental persistence of `repo_connection_uuid` and each trigger UUID to `deploy.yaml` as soon as they are resolved, before the build-poll and liveness steps.
- A schema addition so `deploy.yaml builds:` can hold `repo_connection_uuid` (today the block holds only the two trigger UUIDs and the build token).
- An explicit recovery record on post-mutation failure naming the created resources (UUIDs when known, otherwise worker/connection identity for dashboard lookup), distinguishing the "readback available" path from the "readback unavailable on this API version" path.
- Regression coverage proving a successful end-to-end run persists the same UUIDs as today.

## Inputs Reviewed

- Seed report `issues/uuid-recovery.md` (imported 2026-06-16).
- `cf-rest.ts` — confirmed `connectRepository` is PUT (idempotent), `createBuildTrigger` is POST (non-idempotent), and `CfRestClient` exposes no connection/trigger list method.
- `deploy-core.ts` — confirmed the bring-up ordering, the single terminal evidence write, and the catch-path `writeFailure` that omits UUIDs.
- `project-deploy.schema.json` and `contracts.ts` — confirmed the `builds:` block shape and that it lacks `repo_connection_uuid`.

## Findings

1. **The contracts in the seed are real, with minor line drift.** `createBuildTrigger` is a POST and there is no list/readback method on the client; `connectRepository` is a PUT and is therefore already safe to re-run. (See `## Doc/Code Tensions` for the corrected line numbers.)
2. **A failure artifact *is* written on throw — it just lacks the UUIDs.** The catch block calls `writeFailure`, producing `deploy-error.json` with `error_code`/`error_message`/`phase`/`run_id`/`timestamp`. The seed's "the evidence file is never written" is true for the *bring-up evidence* specifically; the recovery direction can extend this existing artifact rather than invent a parallel one.
3. **`deploy.yaml`'s `builds:` block is the natural incremental-persistence surface.** It already exists, is read at bring-up start, and `firstBuildToken` already consumes `config.builds.build_token_uuid`. It does **not** yet carry `repo_connection_uuid`, so persisting connection identity requires an additive schema field.
4. **API readback is unreliable, so recorded-state must be the load-bearing idempotency mechanism.** The field finding is explicit: live list endpoints return 404/empty on the deployed API version. A reconcile that depends on listing triggers therefore cannot be the contract's primary guarantee. Reconcile-by-recorded-state (read recorded trigger UUIDs from `deploy.yaml`, skip the POST when present) works without any list endpoint.
5. **`deploy.yaml` is written non-atomically today** (`writeYaml` → plain `writeFile`), while evidence uses `writeJsonAtomic`. Incremental mid-pipeline writes to `deploy.yaml` should be atomic to avoid corrupting the config on a crash during the write itself.
6. **Reused-from-record triggers can be stale** (operator-deleted in dashboard) and, without readback, cannot be verified. The downstream `triggerBuild` against a stale UUID fails loudly with `BUILDS_TRIGGER_FAILED` rather than silently duplicating — an acceptable failure mode the seed's record-gap tradeoff already tolerates.

## Judge Synthesis

Both consultants ran the same grounding and converged on the entire core path; the rebuttal round narrowed the few remaining gaps rather than opening new ones. Each fork below is resolved on evidence, not authorship. No fork remains for the user to decide.

- **Fork 1 — Idempotency mechanism → recorded-state primary, no new list/readback methods.** The field finding (live list endpoints 404/empty on the deployed API version) makes API readback structurally unable to carry the idempotency contract; `CfRestClient` has no connection/trigger list method to begin with. Both positions reject investing in list endpoints. Resolved further than either independent position floated: readback is *dropped entirely*, not even kept as a best-effort convenience — a "we tried to read back" signal that silently degrades to "unavailable" would mislead operators about what was actually checked. Recorded-state reconcile (read recorded UUIDs from `deploy.yaml`, skip the POST when present) is the sole correctness mechanism. `connectRepository` (PUT) stays unchanged — already idempotent.
- **Fork 2 — Persistence surface → both surfaces (option c).** `deploy.yaml builds:` is the authoritative re-run idempotency source; an extended typed recovery block on `deploy-error.json` is the failure-evidence surface. Claude's independent position floated a minimal variant that dropped the recovery block, then **withdrew it in rebuttal**; Codex held that acceptance criterion 3 ("records the created resources… and says so explicitly") is not met by the re-run surface alone. They now agree. The two surfaces answer different acceptance criteria: `deploy.yaml` satisfies "no duplicate triggers / recoverable on re-run" (criteria 1–2); the recovery block satisfies "says what was created when readback is unavailable" (criterion 3). Extending the already-written `deploy-error.json` is not parallel machinery — the catch path already emits it, it just omits the UUIDs.
- **Fork 3 — Schema change → add `repo_connection_uuid` additively.** Both agree. Add it to the `builds` object in `project-deploy.schema.json` and `ProjectDeployConfig.builds`, preserving `additionalProperties: false`. It is the one genuinely new field; criterion 2 requires the connection identity to be recoverable on a clean re-run and the block has no slot for it today.
- **Fork 4 — Write granularity and ordering → per-resource incremental persistence with in-run state sync.** Persist `repo_connection_uuid` immediately after `connectRepository`; persist `build_token_uuid` immediately after `firstBuildToken`; reconcile-then-persist each trigger independently (production and preview) against its own recorded `builds:` field, POSTing once and persisting before moving on only when the recorded UUID is absent — all before `triggerBuild`/`pollBuild`/`checkLiveness`. The build-token write is deliberate, not incidental: when neither account nor config supplies it, `firstBuildToken` discovers it via `listBuildTokens()` (`deploy-core.ts:159-163`, `:272`) and never writes it back, so a re-run re-lists; persisting it makes the discovered token deterministic. Codex's in-run hazard is adopted: the in-memory `config.builds` must be updated after each incremental write, or production/preview reuse can drift within a single run (file written, but the next reconcile reads the stale in-memory copy).
- **Fork 5 — Atomic YAML writer placement → reshape the shared primitive additively, do not copy it.** Codex proposed a deploy-core-local atomic YAML writer; Claude proposed reshaping `_shared/libraries/atomic-write`. The shared library is the established home for temp+rename+retry+validate discipline, and a deploy-core-local copy is the parallel path both positions independently argued against on DRY grounds — the codebase already carries one such drift (`dev-cf-pages-deploy/scripts/libraries/atomic-write.ts`), which is a caution, not a precedent to follow. But `writeJsonAtomic` is genuinely JSON-only (`JSON.stringify`, `atomic-write/index.ts:19`) and has **12 callers** across multiple skills, so its signature must not change. Merged decision: add a sibling `writeYamlAtomic` to `_shared/libraries/atomic-write` that shares the internal temp+rename+retry+validate core and schema-validates before rename, leaving `writeJsonAtomic` byte-for-byte unchanged. Route `deploy.yaml` incremental writes through it, replacing today's unvalidated `writeYaml` (`deploy-core.ts:83-86`). This takes Claude's placement (one shared home, schema-validated atomic YAML for free) while fully neutralizing Codex's blast-radius concern (zero change to the 12 JSON callers).
- **Recovery-block typing → adopt Codex's `readback_status` enum.** The recovery block on `deploy-error.json` carries created-resource identity (worker tag, connection UUID, trigger UUIDs, first build UUID when known) plus a typed `readback_status` with values such as `not_attempted_recorded_state_primary` and `unavailable_api_version`. This makes criterion 3's "says so explicitly" machine-checkable and distinguishes "chose recorded-state, never attempted readback" from "readback failed on this API version." Claude endorsed it in rebuttal.

## Decision

Fix the Workers Builds wiring step as a **recorded-state-first, incrementally-persisted, idempotent** operation with no new Cloudflare list/readback dependency:

1. Reconcile-before-create for both triggers, decided in `runBringUp` (not inside `createBuildTrigger`, which stays a single-purpose POST helper).
2. Persist `repo_connection_uuid`, `build_token_uuid`, and each trigger UUID to `deploy.yaml builds:` the moment each resolves — before the build-poll and liveness steps — keeping the in-memory config in sync after every write.
3. Persist atomically through a new shared `writeYamlAtomic` sibling in `_shared/libraries/atomic-write`, leaving `writeJsonAtomic` untouched.
4. Add `repo_connection_uuid` to the `builds` schema and `ProjectDeployConfig.builds` (additive, `additionalProperties: false` preserved).
5. Extend `DeployError` / `deploy-error.schema.json` with a typed optional recovery block (created-resource identity + `readback_status`) so a post-mutation throw explains what exists.

No deploy gate is weakened: the first build still reaches terminal success before liveness, and successful runs persist the same terminal evidence as today. This is the lowest-net-complexity path that satisfies all five acceptance criteria; it awaits operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream A — REST client reconcile surface (`cf-rest.ts`)
- [ ] Do **not** add any connection/trigger list or readback method to `CfRestClient`; readback is dropped entirely (Fork 1). Reconcile is recorded-state-only.
- [ ] Keep `connectRepository` (PUT) unchanged — it is already idempotent.
- [ ] Leave `createBuildTrigger`'s signature intact and make the reconcile/skip decision in `deploy-core.ts`; do not bury reuse logic inside the POST helper.

### Workstream B — Incremental persistence in `runBringUp` (`deploy-core.ts`)
- [ ] After `connectRepository` resolves, persist `repo_connection_uuid` to `deploy.yaml builds:` (atomically) before any trigger POST.
- [ ] After `firstBuildToken` resolves, persist `build_token_uuid` (deliberately — it is list-discovered via `listBuildTokens()` at `deploy-core.ts:159-163` when env/config omit it, and otherwise never written back).
- [ ] Before each `createBuildTrigger`, check `config.builds.production_trigger_uuid` / `preview_trigger_uuid`; reuse the recorded UUID and skip the POST when present.
- [ ] After each `createBuildTrigger` resolves, persist that trigger UUID to `deploy.yaml builds:` (atomically) before proceeding to the next trigger.
- [ ] Update the in-memory `config.builds` after every incremental write so within-run production/preview reuse reads the just-written value, not a stale snapshot.
- [ ] Confirm the terminal evidence write (303-325) is unchanged so successful runs are byte-compatible with today.

### Workstream C — Recovery record on post-mutation failure
- [ ] Extend the `DeployError` artifact so that when a throw happens after any Cloudflare mutation, the created-resource identity (worker tag, connection UUID, trigger UUIDs, first build UUID — each when known) is recorded.
- [ ] Add a typed `readback_status` (`not_attempted_recorded_state_primary`, `unavailable_api_version`) so the readback-unavailable case is explicit rather than implied by the terminal write.
- [ ] Ensure no secrets/tokens leak into the recovery record (redaction unchanged); record resource IDs and lookup context only.

### Workstream D — Schema, contracts, and shared atomic-write
- [ ] Add `repo_connection_uuid` (string, optional) to the `builds` object in `project-deploy.schema.json` and the `ProjectDeployConfig.builds` type in `contracts.ts`, keeping `additionalProperties: false`.
- [ ] Extend the `DeployError` type and `deploy-error.schema.json` with the optional typed recovery block, keeping `additionalProperties: false`.
- [ ] Add a `writeYamlAtomic` sibling to `_shared/libraries/atomic-write/index.ts` that shares the temp+rename+retry+validate core and schema-validates before rename; leave `writeJsonAtomic` (and its 12 callers) unchanged.
- [ ] Route `deploy.yaml` incremental writes through `writeYamlAtomic`, replacing the unvalidated `writeYaml` (`deploy-core.ts:83-86`).

### Workstream E — Verification and regression
- [ ] Prove: a simulated throw at the liveness gate after triggers exist leaves `deploy.yaml builds:` populated with both trigger UUIDs and the connection UUID.
- [ ] Prove: re-running `bring_up` with a populated `builds:` block reuses the recorded triggers and issues no duplicate POST.
- [ ] Prove: a clean end-to-end run persists the same UUIDs in the terminal evidence as today (no regression).
- [ ] Prove: the recovery record is emitted with created-resource identity on a post-mutation failure and contains no secrets.
- [ ] Run `bun run hooks:typecheck` and the skill's existing fixture/verification harness.

### Preservation constraints
- [ ] The first build must still reach terminal `success` before liveness runs.
- [ ] Terminal bring-up evidence content and path are unchanged for successful runs.
- [ ] `prep` continues to reset `builds: {}`; no recovery logic leaks into prep.
- [ ] Secret/token redaction behavior is unchanged.

## Acceptance Criteria

- Re-running `bring_up` after a mid-pipeline failure does not create duplicate build triggers; recorded triggers are detected and reused.
- An interruption after trigger creation but before the terminal evidence write still leaves the resolved connection/trigger UUIDs recorded in `deploy.yaml` (or deterministically re-resolvable).
- When the API version exposes no list/readback, the lane records the created resources before proceeding to failure-prone steps and says so explicitly, rather than silently relying on the terminal write.
- A clean end-to-end run persists the same UUIDs as today (no regression in terminal evidence).
- No secret/token material leaks into any new persisted artifact.

## Done Means

`bring_up` records each Cloudflare resource identity to `deploy.yaml` (and, on failure, to an explicit recovery record) the moment it is created, so an interruption never strands UUIDs and a re-run reuses existing triggers instead of duplicating them — with no deploy gate weakened and clean runs unchanged.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/_shared/libraries/atomic-write/index.ts`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- **Seed line numbers drifted from live code.** `createBuildTrigger` is at `cf-rest.ts:140-149` (seed said 143-152); `connectRepository` PUT is at `cf-rest.ts:98-116` (seed said 101-118); the liveness gate is `deploy-core.ts:302` (seed said 308); the terminal evidence write is `deploy-core.ts:303-325` (seed said 309-331). The substantive contracts match; only the offsets diverged. Resolved in favor of the live offsets above.
- **"The evidence file is never written" is partially imprecise.** On a throw the catch path *does* write `deploy-error.json` via `writeFailure` — but it omits the resolved UUIDs. The *bring-up evidence* is never written; a failure artifact is. Recorded as a divergence so the recovery direction can extend the existing artifact rather than assume none exists.
- **`builds:` block lacks `repo_connection_uuid`.** The schema reserves the two trigger UUIDs and the build token but not the connection UUID, so acceptance criterion 2 (connection UUID recorded) requires an additive schema field. No live-surface contradiction otherwise.
- **Shared `writeJsonAtomic` is JSON-only and widely shared (confirmed).** `_shared/libraries/atomic-write/index.ts:19` hard-codes `JSON.stringify`; there is no serializer hook, so it cannot write `deploy.yaml` directly. It has 12 callers across `dev-cf-workers-setup`, `dev-cf-pages-deploy` (5 sites), and three content skills, so its signature must not change — the YAML capability is added as a sibling, not by reshaping the JSON function. A pre-existing skill-local copy at `dev-cf-pages-deploy/scripts/libraries/atomic-write.ts` is the parallel-path drift this issue declines to repeat (and does not refactor — out of scope).

## Addendum Log

- 2026-06-16 — Issue created from portable seed `issues/uuid-recovery.md`; single-issue path (no series breakdown). Planning brief written and grounded against live `cf-rest.ts`, `deploy-core.ts`, `contracts.ts`, and `project-deploy.schema.json`. Claude independent planning position written; Codex independent position pending.
- 2026-06-16 — Planning synthesis: both consultants' independent positions and rebuttal addendums merged into this brief. Five forks resolved on evidence (recorded-state-only idempotency, both persistence surfaces, additive `repo_connection_uuid`, per-resource incremental persistence with in-run state sync, shared `writeYamlAtomic` sibling) plus the typed `readback_status` enum; no user-choice fork remains. Re-confirmed this turn that `writeJsonAtomic` is JSON-only with 12 callers (`_shared/libraries/atomic-write/index.ts`). Awaiting operator approval to advance to implementation planning.
