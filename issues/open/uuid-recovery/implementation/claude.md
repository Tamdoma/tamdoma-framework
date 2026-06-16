# Position

The approved planning decision is sound and the live code makes it cheaper than it looks, but it hides one execution hazard the planning brief only gestured at: **the resolved UUIDs are `const`s block-scoped inside `runBringUp`'s `try` (`deploy-core.ts:271-299`), so the `catch` at `deploy-core.ts:327-329` structurally cannot see them.** Every "record what was created on failure" requirement therefore depends on a single maneuver — a mutable recovery accumulator declared *above* the `try`, populated as each resource resolves. Get that wrong and the recovery block is empty exactly when it matters. This is the load-bearing implementation detail, not the schema edits.

The second clarifying fact: `config` is read once (`deploy-core.ts:261`) and `config.builds` is a mutable object, so the cleanest persistence is to **mutate `config.builds` in place and re-serialize the whole `config`**. That single move satisfies both the on-disk persistence and Codex's in-run-drift risk for free — the reconcile-read and the write target the same object, so they can never diverge within a run. No separate in-memory cache is needed.

Everything else is additive and low-risk: `builds` has no `required` array (`project-deploy.schema.json:38-46`), so a partially-populated block is already schema-valid at every incremental step, and `writeFailure` has a second caller (`deploy-core.ts:252`) so the recovery parameter must be optional to leave that path untouched.

# Recommended Direction

Execute in this order; each step is independently testable and leaves the tree green.

1. **Shared `writeYamlAtomic` first (`_shared/libraries/atomic-write/index.ts`).** Extract the existing mkdir + temp-path + rename-with-retry tail of `writeJsonAtomic` (`atomic-write/index.ts:17-29`) into an internal `writeAtomic(filePath, contents)` helper. Re-express `writeJsonAtomic` as `validate → JSON.stringify → writeAtomic` with its **public signature unchanged** (protects all 12 callers). Add `writeYamlAtomic(filePath, value, schema)` as `validate → dump(value, { lineWidth: 120, noRefs: true }) → writeAtomic`, importing `dump` from `js-yaml`. The dump options must match the existing `writeYaml` (`deploy-core.ts:83-86`) so `deploy.yaml` formatting does not drift. Land this with its own unit test before touching deploy-core.

2. **Schema + type additions (`project-deploy.schema.json`, `deploy-error.schema.json`, `contracts.ts`).**
   - Add `"repo_connection_uuid": { "type": "string" }` to `builds.properties` (`project-deploy.schema.json:40-44`); add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds`.
   - Add an optional `recovery` object to `DeployError` (`contracts.ts:204-211`) and `deploy-error.schema.json`: `worker_tag?`, `repo_connection_uuid?`, `build_token_uuid?`, `production_trigger_uuid?`, `preview_trigger_uuid?`, `first_build_uuid?` (all optional strings), and a required-within-the-block `readback_status` enum `["not_attempted_recorded_state_primary", "unavailable_api_version"]`. Keep `recovery` out of the top-level `required` array and keep `additionalProperties: false` at both levels.

3. **Recovery accumulator + reconcile/persist in `runBringUp` (`deploy-core.ts:257-331`).**
   - Declare `const recovery: RecoveryResources = { readback_status: "not_attempted_recorded_state_primary" }` (a mutable object) immediately after `const handoff` and *before* the `try`.
   - After `workerTag` resolves (270), set `recovery.worker_tag`.
   - After `connectRepository` (271): set `recovery.repo_connection_uuid`, mutate `config.builds.repo_connection_uuid`, `await writeYamlAtomic(handoff.inputs.project_config_path, config, projectDeploySchema)`.
   - After `firstBuildToken` (272): set `recovery.build_token_uuid`, mutate `config.builds.build_token_uuid`, persist. (Deliberate — when env/config omit it, `firstBuildToken` discovers it via `listBuildTokens()` and never writes it back, so a re-run re-lists: `deploy-core.ts:159-163`.)
   - Production trigger (273-285): `if (config.builds.production_trigger_uuid)` reuse it; else `createBuildTrigger` once, then set `recovery.production_trigger_uuid`, mutate `config.builds`, persist. Same shape for preview (286-298).
   - After `triggerBuild` (299): set `recovery.first_build_uuid`.
   - In the `catch` (327-329): pass `recovery` into the extended `writeFailure`.

4. **Extend `writeFailure` (`deploy-core.ts:70-81`).** Add an optional `recovery?: RecoveryResources` parameter; when present, attach it as `payload.recovery`. The pre-existing caller at `deploy-core.ts:252` passes nothing and stays byte-identical. Redaction unchanged — only resource IDs and the readback marker are recorded, never tokens or request bodies.

5. **Route `deploy.yaml` writes through the atomic writer.** Replace the local `writeYaml` (`deploy-core.ts:83-86`) usages on the bring-up path with `writeYamlAtomic`; leave `prep`'s `builds: {}` reset behavior (`projectConfigFromPrep`, `deploy-core.ts:116`) intact.

# Risks

- **Empty recovery block (the central risk).** If the accumulator is declared inside the `try` or only populated lazily, the `catch` records nothing — the exact failure this issue exists to fix. Mitigation: declare above the `try`, populate at each resolution point, and add a test that forces a liveness halt and asserts the recovery block carries connection + both triggers.
- **`js-yaml` dependency edge on `_shared`.** Adding `dump` to `_shared/libraries/atomic-write` makes `js-yaml` a transitive dep of every atomic-write consumer. It is already in the workspace, so no install — but the import edge is new. Acceptable; flag it in review.
- **`deploy.yaml` format drift.** If `writeYamlAtomic` uses different `dump` options than the current `writeYaml`, re-serialization reflows the file. Mitigation: identical `{ lineWidth: 120, noRefs: true }` options; assert a prep→bring-up round-trip does not reflow untouched keys.
- **`unavailable_api_version` is never emitted.** Because readback is dropped entirely (planning Fork 1), the code only ever writes `not_attempted_recorded_state_primary`. The second enum value is documentation of the known API limitation, not a runtime path. Keep it, but do not write dead code that pretends to attempt readback.
- **Stale recorded trigger UUID.** Inherited from planning: a dashboard-deleted trigger makes re-run reuse a dead UUID and `triggerBuild` halts loudly with `BUILDS_TRIGGER_FAILED` (`cf-rest.ts:151-161`). Accepted tradeoff; do not add a guard.

# Simpler Alternative

If review wants the smallest diff that still passes all five acceptance criteria: keep steps 2–4 exactly, but in step 1 skip the `writeAtomic` extraction and instead add `writeYamlAtomic` as a near-duplicate of `writeJsonAtomic` in the same `_shared` file. It still lands in the shared library (not a deploy-core-local copy, so it honors the planning decision), just without refactoring the JSON function's internals. Trade-off: ~10 lines of temp+rename duplication inside one file versus a slightly larger refactor that touches the JSON path's structure. I recommend the full extraction (step 1 as written) because the duplication is the precise smell the planning decision rejected, and the JSON path is unit-tested so the refactor is safe — but the near-duplicate is a defensible lower-risk fallback if the reviewer wants zero churn on `writeJsonAtomic`.

# Checklist

- [ ] `_shared/libraries/atomic-write/index.ts`: extract internal `writeAtomic`; re-express `writeJsonAtomic` (signature unchanged); add `writeYamlAtomic(filePath, value, schema)` using `dump(value, { lineWidth: 120, noRefs: true })`.
- [ ] Unit test: `writeYamlAtomic` validates before rename, writes atomically, and rejects a schema-invalid value.
- [ ] `project-deploy.schema.json`: add `repo_connection_uuid` string to `builds.properties`; `additionalProperties: false` preserved.
- [ ] `contracts.ts`: add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds`; add `RecoveryResources` type and optional `recovery?: RecoveryResources` on `DeployError`.
- [ ] `deploy-error.schema.json`: add optional `recovery` object (resource-id fields + required `readback_status` enum), `recovery` not in top-level `required`, `additionalProperties: false` at both levels.
- [ ] `deploy-core.ts`: declare `recovery` accumulator above the `try`; populate at worker-tag, connection, token, each trigger, first-build resolution.
- [ ] `deploy-core.ts`: persist `config.builds` via `writeYamlAtomic` after connection, token, and each trigger (mutating the read `config` object so reconcile reads the fresh value).
- [ ] `deploy-core.ts`: reconcile-then-create each trigger independently against `config.builds.production_trigger_uuid` / `preview_trigger_uuid`.
- [ ] `deploy-core.ts`: extend `writeFailure` with optional `recovery`; pass it from the bring-up `catch`; leave the `deploy-core.ts:252` caller unchanged.
- [ ] Replace bring-up `writeYaml` usage with `writeYamlAtomic`; leave `prep`'s `builds: {}` reset intact.
- [ ] Test: forced liveness halt leaves `deploy.yaml builds:` populated with connection + token + both trigger UUIDs, and `deploy-error.json` carries the recovery block with `readback_status: not_attempted_recorded_state_primary`.
- [ ] Test: re-run with populated `builds:` issues zero `createBuildTrigger` POSTs.
- [ ] Test: clean dry-run/end-to-end run persists the same terminal evidence UUIDs as today (no regression); `deploy.yaml` untouched keys do not reflow.
- [ ] Test: recovery artifact contains no secret/token strings.
- [ ] `bun run hooks:typecheck` and the skill's existing deploy fixture/verification harness green.

## Rebuttal Addendum

Responding to Codex's independent implementation position (not its rebuttal). We converge on every load-bearing point: recorded-state-first reconcile in `deploy-core.ts` with `createBuildTrigger` left a pure POST, incremental persistence of `repo_connection_uuid` / `build_token_uuid` / both trigger UUIDs to `deploy.yaml` *before* `triggerBuild`→`pollBuild`→`checkLiveness`, additive `repo_connection_uuid` on the config schema/type, an optional typed `recovery` block on `DeployError` fed from a local value (not broad catch logic), and `writeYamlAtomic` as an additive sibling that leaves `writeJsonAtomic`'s signature untouched. Both of us also flag that `implementation/plan.md` is still a placeholder synthesis must rewrite. No fork on direction. Three deltas, all sharpenings:

**1. Adopt Codex's single persistence helper over my repeated inline mutate-and-write — but it cannot also carry the recovery accumulator.** My position prescribed `config.builds.X = uuid; await writeYamlAtomic(...)` repeated at each resolution point. Codex's "small persistence helper that merges one builds-field update, writes the full config back, and syncs in-memory `config.builds` in the same step" is the DRYer, safer shape: one function at four call sites makes the "wrote disk but forgot to sync memory" (or vice-versa) bug unrepresentable. I concede this and fold in my own rationale for *why* it is safe — `config` is read exactly once (`deploy-core.ts:261`) and is the single live object both the reconcile-read and the persist target share, so a helper that mutates that one object keeps disk and memory identical by construction. **But** the re-read pins a limit Codex's framing blurs: `config` is declared *inside* the `try` (261), while the recovery accumulator must live *above* the `try` (between `const handoff` at 259 and the `try` at 260) so the `catch` can see it. The helper therefore handles only the config/persistence side; each resolution point still needs a second, separate write into the above-`try` recovery object. They are two state holders in two scopes, populated at the same moments — not one. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:257-331`

**2. The recovery accumulator's scope is the load-bearing detail Codex's "local recovery context" leaves unpinned.** Codex says the recovery block is "fed from a local `recovery` value in `runBringUp`, not from broad catch logic," and the checklist says "maintain a local recovery context as resources are resolved." Right instinct, but the re-read shows it is not enough to say "local": every UUID `const` (270-299) is block-scoped inside the single `try`, and the `catch` (327-329) is a sibling that structurally cannot read them. If the recovery value is declared anywhere inside the `try`, the catch records an empty block — the exact failure this issue exists to fix. The accumulator must be declared above the `try` and mutated at each resolution point. I am strengthening Codex's item, not disputing it. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:259-329`

**3. Reaffirm the synthesized decision's internal-core extraction for `writeYamlAtomic`; Codex's "leave the JSON signature untouched" is honored by extraction, not threatened by it.** Codex frames the sibling as "sharing the same mkdir, temp-file, rename, retry, and schema-validation discipline" — which reads as either a shared internal core or a near-duplicate. The synthesized planning decision (Fork 5) already resolved this to a sibling sharing an internal core, and the re-read confirms the core is trivially extractable: lines 17-29 with the serialized string as a parameter, only line 19's `JSON.stringify` being JSON-specific. Extraction satisfies Codex's hard constraint precisely — `writeJsonAtomic`'s public signature and serialization are unchanged; only its internals are factored — and avoids the second copy of the temp+rename+retry loop that both the planning positions argued against. The near-duplicate stays my documented zero-churn fallback only if review wants no structural change to the JSON path. `.claude/skills/_shared/libraries/atomic-write/index.ts:15-30`

Net: no disagreement on direction. I adopt Codex's persistence-helper structure (bounding it to the config side), sharpen Codex's "local recovery context" to the explicit above-`try` scope requirement, and reaffirm extracting the shared atomic-write core over a near-duplicate. The one residual nuance for synthesis: `readback_status` carries both `not_attempted_recorded_state_primary` and `unavailable_api_version`, but with readback dropped only the first is ever written — keep the second as documentation, not as a code path that pretends to attempt readback.

## Addendum Log

- 2026-06-16 — Placeholder file created during issue import from `issues/uuid-recovery.md`.
- 2026-06-16 — Initial independent implementation position written from `implementation/plan.md` (scaffold) and the approved `planning/plan.md` decision, grounded against live `deploy-core.ts` (`runBringUp` 257-331, `writeFailure` 70-81, `writeYaml` 83-86, `firstBuildToken` 159-163), `contracts.ts` (`DeployError` 204-211), `project-deploy.schema.json` (`builds` 38-46), `deploy-error.schema.json`, and `_shared/libraries/atomic-write/index.ts`. Did not read `implementation/codex.md` (pending peer position).
- 2026-06-16 — Rebuttal addendum written against Codex's independent implementation position. Re-confirmed the `runBringUp` try/catch scoping (`deploy-core.ts:257-331`, all UUID consts inside the try, catch a blind sibling) and the extractable atomic-write core (`_shared/libraries/atomic-write/index.ts:15-30`); did not read Codex's rebuttal addendum (pending).
