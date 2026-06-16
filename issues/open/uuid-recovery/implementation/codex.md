# Position

The implementation should be treated as a targeted repair to `runBringUp`, its typed config/error contracts, and the shared atomic-write primitive, not as a Cloudflare API discovery project. The synthesized planning decision is strong enough to drive implementation, but the current `implementation/plan.md` is still a placeholder; before execution, synthesis should rewrite it into the concrete workstreams already resolved in `planning/plan.md`.

The live code confirms the failure window and the smallest repair surface. `runBringUp` resolves the worker tag, repository connection, build token, production trigger, preview trigger, and first build UUID in memory, then waits for build success and liveness before writing the terminal bring-up evidence; its catch path writes `deploy-error.json` through `writeFailure`, but that payload has no created-resource context. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The REST client also confirms that idempotency cannot rely on trigger readback. `connectRepository` is already a PUT to `/builds/repos/connections`, while `createBuildTrigger` is a POST to `/builds/triggers`, and the client exposes no connection or trigger list method. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

# Recommended Direction

Implement the planning decision as recorded-state-first reconciliation in `deploy-core.ts`. Keep `createBuildTrigger` as a single-purpose POST helper; in `runBringUp`, read `config.builds.production_trigger_uuid` and `config.builds.preview_trigger_uuid` before each trigger creation, skip the POST when the relevant UUID is already recorded, and use the recorded UUID for `triggerBuild`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Add a small persistence helper in `deploy-core.ts` that writes the full `ProjectDeployConfig` back to `handoff.inputs.project_config_path` after merging one builds-field update. It should update the in-memory `config.builds` in the same step, so later decisions in the same run see the just-persisted values. Persist `repo_connection_uuid` immediately after `connectRepository`, `build_token_uuid` immediately after `firstBuildToken`, and each trigger UUID immediately after creation, all before `triggerBuild`, `pollBuild`, or `checkLiveness`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds` and to `project-deploy.schema.json`, preserving the existing closed schema shape. The evidence type already has `repo_connection_uuid`, `production_trigger_uuid`, and `preview_trigger_uuid`; the config contract is the missing slot. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

Extend `DeployError` and `deploy-error.schema.json` with one optional typed recovery block that can record known `worker_tag`, `repo_connection_uuid`, `build_token_uuid`, trigger UUIDs, `first_build_uuid`, and a `readback_status` enum such as `not_attempted_recorded_state_primary`. This should be fed from a local `recovery` value in `runBringUp`, not from broad catch logic. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

Add `writeYamlAtomic` as a sibling export beside `writeJsonAtomic`, sharing the same mkdir, temp-file, rename, retry, and schema-validation discipline while leaving the JSON function signature untouched. The current shared helper is JSON-only, and `deploy-core.ts` currently writes YAML through plain `writeFile`; an additive YAML sibling is the lowest-risk way to make incremental `deploy.yaml` writes crash-safe without changing JSON callers. `.claude/skills/_shared/libraries/atomic-write/index.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

# Risks

The highest implementation risk is stale recorded UUIDs. If an operator deletes a recorded trigger in Cloudflare, the re-run will skip creation and fail later at `triggerBuild`. That failure is acceptable for this issue because it is explicit and avoids duplicate trigger creation, but the recovery record should make the stale UUID visible. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The second risk is accidentally weakening the deploy gate while reshaping the sequence. The implementation must preserve `triggerBuild -> pollBuild(success) -> checkLiveness -> terminal evidence` ordering; only config persistence moves earlier. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The third risk is broadening the shared atomic-write change. `writeJsonAtomic` is already used across multiple skills, so the implementation should not alter its signature or serialization behavior while adding YAML support. `.claude/skills/_shared/libraries/atomic-write/index.ts`

# Simpler Alternative

The simpler implementation would only persist trigger UUIDs to `deploy.yaml` before liveness and skip the `DeployError` recovery block. I do not recommend it: it would reduce duplicate trigger creation, but it would fail the accepted planning requirement that a post-mutation failure artifact explicitly says what was created when readback is unavailable.

# Checklist

- [ ] Rewrite `implementation/plan.md` synthesis from the approved planning decision before execution, because the current implementation brief still has placeholder scope, deliverables, risks, execution structure, and regression checklist.
- [ ] Add `repo_connection_uuid` to `ProjectDeployConfig.builds` and `project-deploy.schema.json`, keeping `additionalProperties: false`.
- [ ] Add the optional typed recovery block to `DeployError` and `deploy-error.schema.json`, keeping secret/token material out of the artifact.
- [ ] Add `writeYamlAtomic` beside `writeJsonAtomic` in `_shared/libraries/atomic-write` without changing `writeJsonAtomic`.
- [ ] Replace the local plain YAML writer in `deploy-core.ts` with schema-validated atomic YAML writes for `deploy.yaml`.
- [ ] In `runBringUp`, maintain a local recovery context as resources are resolved.
- [ ] Persist `repo_connection_uuid` after `connectRepository`.
- [ ] Persist `build_token_uuid` after `firstBuildToken`.
- [ ] Reuse recorded production and preview trigger UUIDs when present; POST and immediately persist only when absent.
- [ ] Keep the in-memory `config.builds` synchronized after each persistence step.
- [ ] Keep first-build polling, liveness, and successful terminal evidence behavior unchanged.
- [ ] Add/extend deploy-core tests for liveness-failure persistence, re-run reuse with no duplicate trigger POST, clean-run evidence parity, recovery artifact shape, and schema validation.
- [ ] Run `bun run hooks:typecheck` and the `dev-cf-workers-deploy` verification harness named by the implementation synthesis.

## Rebuttal Addendum

Claude's implementation position is directionally correct and improves the execution plan in three material ways. First, it identifies the real catch-path hazard: the current resource UUIDs are local `const`s inside the `try`, while `writeFailure` runs in the `catch`, so a recovery block cannot be populated unless a recovery accumulator is declared before the `try` and updated as each resource resolves. That should become an explicit implementation requirement, not just a test expectation. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Second, Claude is right that `writeFailure` must take recovery data as an optional parameter. The same helper is also used by `prep` and `go_live`, so making recovery mandatory would either force fake data into unrelated lanes or widen the diff beyond this issue. Keep the existing callers byte-equivalent and pass recovery only from the bring-up catch. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Third, matching the current YAML serialization options matters. `deploy-core.ts` already writes YAML with `dump(value, { lineWidth: 120, noRefs: true })`, so `writeYamlAtomic` should preserve those options to keep config rewrites focused on the new `builds` fields. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I would tighten two parts before synthesis. Claude frames direct `config.builds` mutation as the cleanest path because the same object is re-serialized. The execution plan should instead name one persistence helper as the only place where disk state and in-run state are advanced together. Whether that helper mutates the local `config` object or returns the next config is an implementation detail, but the contract should be: one builds-field update enters the helper, the helper writes schema-valid YAML atomically, and the caller continues with the same updated state it just persisted. That preserves Claude's anti-drift point without making informal object mutation the plan's load-bearing guarantee. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

I also agree with extracting a shared internal `writeAtomic` core if the implementation keeps the JSON public surface unchanged and covers it with focused tests. The synthesis should not require a separate commit order or make a near-duplicate YAML writer the planned fallback. The accepted direction is a sibling `writeYamlAtomic` in the shared library, with `writeJsonAtomic` behavior preserved for existing callers. `.claude/skills/_shared/libraries/atomic-write/index.ts`

One minor correction: because readback is intentionally not attempted, the runtime should normally emit `readback_status: "not_attempted_recorded_state_primary"`. Keeping `unavailable_api_version` in the enum is acceptable as an explicit vocabulary value from planning, but implementation should not add dead readback code just to exercise it. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

Net: adopt Claude's recovery accumulator, optional `writeFailure` parameter, schema-valid atomic YAML writer with matching dump options, and tests for forced liveness failure. Preserve Codex's narrower guardrail that the plan should specify one persistence helper and avoid making broad shared-writer refactoring or in-place mutation semantics larger than the issue requires.

## Addendum Log

- 2026-06-16 - Placeholder file created during issue import from `issues/uuid-recovery.md`.
- 2026-06-16 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live Workers deploy surfaces; Claude implementation position intentionally not read.
- 2026-06-16 - Codex implementation rebuttal written against Claude's independent implementation position; Claude's rebuttal addendum intentionally not read.
