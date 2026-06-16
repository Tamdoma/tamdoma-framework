# Position

Codex agrees with the brief's diagnosis and recommends treating recorded local state as the primary idempotency contract for Workers Builds wiring. The dangerous window is not that Cloudflare cannot create the resources; it is that `runBringUp` resolves the connection UUID, production trigger UUID, preview trigger UUID, and first build UUID in memory, then waits until after build polling and workers.dev liveness before writing terminal bring-up evidence. A liveness halt therefore loses the trigger identities even though `writeFailure` still emits `deploy-error.json` without those identities. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The implementation should not make API readback the load-bearing recovery path. The live client has `connectRepository` as a PUT, `listBuildTokens`, `listWorkerScripts`, and `createBuildTrigger` as a POST, with no trigger or connection list method. The field report says the live list/readback endpoints returned 404 or empty, so adding readback first would move the system from one unreliable dependency to another. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The existing `deploy.yaml` `builds:` block is the right source of truth for re-run idempotency because `readProjectConfig` already validates and loads it before bring-up, and `firstBuildToken` already consumes `config.builds.build_token_uuid`. It should be extended with `repo_connection_uuid` and updated incrementally after each resource is resolved. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The failure artifact should also be extended, but as recovery evidence rather than as the main re-run source. `DeployError` and `deploy-error.schema.json` currently carry error code, message, phase, run id, and timestamp only; adding a typed recovery-resource block gives operators a durable explanation when the run halted after mutation, while `deploy.yaml` remains the path that prevents duplicate trigger POSTs on the next `bring_up`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

# Recommended Direction

Use a recorded-state-first repair:

1. Add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds` and to `project-deploy.schema.json`, preserving `additionalProperties: false`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
2. Introduce a deploy-core-local atomic YAML config writer, reusing the same temporary-file-and-rename discipline as `writeJsonAtomic` rather than continuing to use plain `writeFile` for mid-pipeline updates. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/_shared/libraries/atomic-write/index.ts`
3. In `runBringUp`, resolve `repo_connection_uuid` with `connectRepository`, then immediately persist it into `deploy.yaml builds:` before trigger creation. `connectRepository` can remain a PUT call, because it is already the idempotent operation. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
4. Resolve the build token, then persist `build_token_uuid` into the same `builds:` block before trigger creation. This turns the token that `firstBuildToken` already consumes into durable state when it was discovered by listing rather than provided by env/config. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
5. For each trigger independently, read the corresponding recorded UUID from the in-memory config state. If present, reuse it and skip `createBuildTrigger`; if absent, POST once and immediately persist the returned UUID before moving to the next trigger. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
6. Keep the existing first-build and liveness order intact: trigger production build, poll to terminal success, then run the workers.dev liveness check. The issue is persistence and idempotency, not a weaker deploy gate. `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
7. Extend `DeployError` and `deploy-error.schema.json` with a typed optional recovery block that records known resource identity on post-mutation halts: worker name/tag, repo connection UUID when known, trigger UUIDs when known, first build UUID when known, and an explicit `readback_status` value such as `not_attempted_recorded_state_primary` or `unavailable_api_version`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

I would not add new Cloudflare trigger-list methods in this issue. They are not needed to satisfy the acceptance criteria, the field evidence says they are unreliable on the deployed API version, and using recorded state keeps the fix smaller and more deterministic. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

# Risks

- A recorded trigger UUID can become stale if an operator deletes the trigger in Cloudflare. That should fail loudly when `triggerBuild` runs against the stale UUID, because silently creating another trigger would reintroduce the duplication bug. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- Atomic YAML writing needs schema validation before rename, because corrupting `deploy.yaml` would damage the same persistence surface this issue relies on. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/_shared/libraries/atomic-write/index.ts`
- Extending `deploy-error.json` must not leak tokens or request bodies. The current failure artifact is intentionally small; the new block should record resource IDs and lookup context only, not auth material. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- The implementation must update the in-memory config after each incremental write. If it writes the file but keeps checking the original `config.builds`, preview and production trigger reuse can drift inside one run. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

# Simpler Alternative

The smallest acceptable version is: add `repo_connection_uuid`, atomically persist `builds:` after connection/token/trigger resolution, reuse recorded trigger UUIDs before POSTing, and add tests for liveness-halt persistence plus no duplicate trigger POSTs. That alone fixes the re-run duplication path.

I still recommend extending `deploy-error.json` in the same implementation because the brief's acceptance criteria explicitly require the lane to say what was created when readback is unavailable. Without that, the operator has the re-run surface but not the failure explanation surface.

# Checklist

- [ ] Schema and type contract
  - [ ] Add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds`.
  - [ ] Add `repo_connection_uuid` to `project-deploy.schema.json` under `builds.properties`.
  - [ ] Extend `DeployError` with an optional typed recovery block.
  - [ ] Extend `deploy-error.schema.json` for that recovery block while keeping `additionalProperties: false`.
- [ ] Atomic project config persistence
  - [ ] Replace or supplement deploy-core's plain YAML writer with an atomic YAML writer for incremental `deploy.yaml` updates.
  - [ ] Validate the updated project config against `project-deploy.schema.json` before the rename.
  - [ ] Preserve `prep` behavior that writes `builds: {}` for fresh prep output.
- [ ] Bring-up idempotency
  - [ ] Persist `repo_connection_uuid` immediately after `connectRepository`.
  - [ ] Persist the resolved `build_token_uuid` immediately after `firstBuildToken`.
  - [ ] Reuse `production_trigger_uuid` from `config.builds` when present; otherwise create and persist it immediately.
  - [ ] Reuse `preview_trigger_uuid` from `config.builds` when present; otherwise create and persist it immediately.
  - [ ] Keep build trigger, build polling, liveness check, terminal evidence write, and `writeDone` ordering unchanged after trigger UUID resolution.
- [ ] Failure recovery artifact
  - [ ] Track known resource identity inside `runBringUp` as each resource is resolved.
  - [ ] Pass that recovery identity into `writeFailure` on bring-up halts after mutation.
  - [ ] Record readback unavailability explicitly instead of implying that Cloudflare list endpoints were consulted successfully.
  - [ ] Assert the recovery artifact contains no secret/token strings.
- [ ] Regression coverage
  - [ ] Add a test where liveness fails after trigger creation and `deploy.yaml builds:` contains connection, token, production trigger, and preview trigger UUIDs.
  - [ ] Add a test where populated `builds.production_trigger_uuid` and `builds.preview_trigger_uuid` cause `runBringUp` to skip both trigger POSTs.
  - [ ] Keep the existing dry-run bring-up evidence test proving clean runs still report the expected production and preview trigger UUIDs.
  - [ ] Add or update schema validation coverage for the extended `deploy-error.json`.
  - [ ] Run the targeted deploy test file and the existing typecheck lane named in the planning brief.

## Rebuttal Addendum

Codex agrees with Claude's main correction: the issue should not invest in Cloudflare trigger or connection list endpoints as the load-bearing recovery path. Claude is right that the field finding makes readback structurally unreliable for this API version, and the live client shape supports that conclusion: the available client methods are `connectRepository`, `listBuildTokens`, `listWorkerScripts`, `createBuildTrigger`, and `triggerBuild`, with no trigger or connection list/readback method to reuse. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The strongest part of Claude's position is the placement of the reconcile logic in `deploy-core.ts` rather than inside `createBuildTrigger`. Reuse is an orchestration decision made from validated `deploy.yaml` state, while `createBuildTrigger` is a POST helper that should stay single-purpose. That matches the current code shape: `runBringUp` already reads `deploy.yaml` through `readProjectConfig`, already receives `config.builds`, and then calls the trigger POSTs in sequence before build polling and liveness. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Codex would tighten one point in Claude's simpler alternative. Skipping the `DeployError` recovery extension is too weak for this planning brief because the acceptance criteria explicitly require the lane to say what was created when readback is unavailable, not just to avoid duplicate POSTs on re-run. The existing catch path already writes `deploy-error.json`, and the current `DeployError` schema has only error metadata, so extending that artifact is not parallel machinery; it is the smallest way to make the already-written failure artifact tell the truth about post-mutation state. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

The synthesis should therefore keep Claude's no-list-endpoint stance and orchestration-level reconcile placement, but reject the minimal variant that omits the recovery block. The merged plan should require both surfaces: `deploy.yaml builds:` as the authoritative re-run idempotency source, and an optional typed recovery block on `deploy-error.json` as failure evidence for operators. `deploy.yaml` prevents duplicate triggers; `deploy-error.json` explains what happened when the run halted after Cloudflare mutation. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

Codex also agrees with Claude that atomic YAML persistence is a hard requirement, not polish. The current YAML writer uses plain `writeFile`, while the shared JSON evidence writer validates before writing and then uses a temp-file rename with retry. Mid-pipeline `deploy.yaml` writes must follow that durability discipline or the recovery surface can itself become corrupt during the same crash window this issue is trying to close. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/_shared/libraries/atomic-write/index.ts`

## Addendum Log

- 2026-06-16 - Placeholder file created during issue import from `issues/uuid-recovery.md`.
- 2026-06-16 - Codex independent planning position written from `planning/plan.md` and live repo grounding; Claude position intentionally not read.
- 2026-06-16 - Codex planning rebuttal addendum written against Claude's independent planning position; Claude rebuttal intentionally not read.
