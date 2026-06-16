# Implementation Brief — uuid-recovery

Seed: `issues/uuid-recovery.md`
Inherited planning brief: `issues/open/uuid-recovery/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: Make the `bring_up` Cloudflare wiring step idempotent and self-recording — persist each created resource identity (`repo_connection_uuid`, `build_token_uuid`, both trigger UUIDs) to `deploy.yaml` the instant it resolves, reconcile against those recorded values on re-run instead of POSTing duplicate triggers, and record what was created in the failure artifact when a post-creation step throws.
- **Execution outcome sought**: `bring_up` records each Cloudflare resource identity to `deploy.yaml` (and an explicit recovery record on failure) the moment it is created; a re-run reuses recorded triggers instead of POSTing duplicates.
- **Why this implementation matters now**: The strand-and-duplicate crash window is the default outcome for index-less landing packages; recovery currently depends on manual dashboard archaeology.
- **Constraints and exclusions**: No deploy gate weakened (first build must reach success before liveness); secret/token redaction unchanged; wiring-only scope; `prep`'s `builds: {}` reset preserved (recovery covers `bring_up` re-run, not fresh `prep`).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Implementation synthesis complete and converged; awaiting approval to advance to execution.

## Implementation Scope

Five surfaces, all already named by the approved planning decision:

- `.claude/skills/_shared/libraries/atomic-write/index.ts` — add `writeYamlAtomic` beside `writeJsonAtomic`, sharing one extracted internal core.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — recovery accumulator above the `try`, a single persistence helper, recorded-state reconcile before each trigger POST, extended `writeFailure`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `repo_connection_uuid` on `ProjectDeployConfig.builds`; `RecoveryResources` type; optional `recovery` on `DeployError`.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `repo_connection_uuid` in `builds.properties`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — optional `recovery` object with `readback_status` enum.
- The skill's existing deploy test/verification harness — new and extended coverage.

## Non-Goals

Inherits the planning brief's non-goals and adds no new scope:

- No Cloudflare list/readback methods (`listBuildTriggers`/connection-list); the deployed API version returns 404/empty, so idempotency is recorded-state only.
- No weakening of the deploy gate: `triggerBuild → pollBuild(success) → checkLiveness → terminal evidence` ordering is unchanged; only config persistence moves earlier.
- No change to `prep` (`projectConfigFromPrep` still resets `builds: {}`), to repo provisioning, to `go_live`, or to liveness-root behavior.
- No change to `writeJsonAtomic`'s public signature or serialization; no change to the two non-bring-up `writeFailure` callers.
- No tokens, secrets, or request bodies in any artifact; redaction posture unchanged.

## Deliverables

1. `writeYamlAtomic` exported from `_shared/libraries/atomic-write`, sharing an extracted internal `writeAtomic` core with `writeJsonAtomic` (JSON public surface unchanged).
2. `repo_connection_uuid` added additively to the `builds` config type and schema.
3. Optional typed `recovery` block on `DeployError` and `deploy-error.schema.json`.
4. `runBringUp` reshaped: above-`try` recovery accumulator + single persistence helper + recorded-state trigger reconcile.
5. `writeFailure` extended with an optional `recovery` parameter, fed only from the bring-up catch.
6. Test coverage for forced-liveness-failure persistence, zero-duplicate re-run, clean-run evidence parity, recovery-artifact secret-freeness, and `writeYamlAtomic` validation.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: one shared atomic-write core (not a near-duplicate), one persistence helper as the single point where disk and in-run state advance together (not scattered inline writes), and additive schema/type fields (no restructuring of the closed schemas).

## Risks

- **Empty recovery block (central risk).** Every resolved UUID is a `const` block-scoped inside `runBringUp`'s `try` (`deploy-core.ts:271-299`); the `catch` (`deploy-core.ts:327-329`) is a sibling that cannot read them. If the recovery accumulator is declared inside the `try` or populated lazily, the failure artifact is empty exactly when it matters. Mitigation: declare the accumulator above the `try` (between `const handoff` at 259 and the `try` at 260), populate at each resolution point, and assert it in a forced-halt test.
- **Stale recorded trigger UUID.** A dashboard-deleted trigger makes a re-run reuse a dead UUID; `triggerBuild` then halts loudly with `BUILDS_TRIGGER_FAILED` (`cf-rest.ts:151-161`). Accepted tradeoff — loud, not silent, and avoids duplicate creation. Do not add a guard; the recovery record makes the reused UUID visible.
- **`deploy.yaml` format drift.** A different `dump` configuration would reflow untouched keys. Mitigation: `writeYamlAtomic` uses the identical `{ lineWidth: 120, noRefs: true }` options as the current `writeYaml` (`deploy-core.ts:83-86`); assert a `prep → bring_up` round-trip does not reflow untouched keys.
- **Shared-writer blast radius.** `writeJsonAtomic` has many callers across skills. Mitigation: extract only the internal core; keep the JSON public signature and serialization byte-identical and cover it with a focused test.
- **`js-yaml` transitive-dep edge on `_shared`.** Importing `dump` into `_shared/libraries/atomic-write` makes `js-yaml` a transitive dep of every atomic-write consumer. It is already in the workspace (no install); flag the new import edge in review.
- **`unavailable_api_version` is never emitted.** Because readback is dropped, the runtime only ever writes `not_attempted_recorded_state_primary`. The second enum value is documentation of the known API limitation, not a runtime path. Keep it; do not add dead readback code to exercise it.

## Ordered Execution Structure

Each step is independently testable and leaves the tree green.

### Step 1 — Shared atomic-write core (`_shared/libraries/atomic-write/index.ts`)

- Extract an internal `writeAtomic(filePath, contents: string)` from the existing `mkdir` + temp-path + `writeFile` + rename-with-retry tail of `writeJsonAtomic` (`atomic-write/index.ts:17-29`).
- Re-express `writeJsonAtomic` as `assertValidSchema(value) → JSON.stringify → writeAtomic`, **public signature and serialization unchanged**.
- Add `writeYamlAtomic(filePath, value, schema)` as `assertValidSchema(value) → dump(value, { lineWidth: 120, noRefs: true }) → writeAtomic`, importing `dump` from `js-yaml`.
- Decision (merged): extract the shared core; do **not** ship a near-duplicate YAML writer and do **not** mandate a separate commit order. Cover both functions with focused unit tests.

### Step 2 — Schema + type additions

- `project-deploy.schema.json`: add `"repo_connection_uuid": { "type": "string" }` to `builds.properties`; keep `additionalProperties: false`; `builds` keeps no `required` array, so partially-populated blocks stay schema-valid at every incremental step.
- `contracts.ts`: add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds`; add a `RecoveryResources` type; add optional `recovery?: RecoveryResources` to `DeployError`.
- `deploy-error.schema.json`: add an optional `recovery` object with optional string fields `worker_tag`, `repo_connection_uuid`, `build_token_uuid`, `production_trigger_uuid`, `preview_trigger_uuid`, `first_build_uuid`, and a required-within-the-block `readback_status` enum `["not_attempted_recorded_state_primary", "unavailable_api_version"]`. Keep `recovery` out of the top-level `required` array; keep `additionalProperties: false` at both levels.

### Step 3 — Persistence helper + recovery accumulator in `runBringUp` (`deploy-core.ts:257-331`)

- **Single persistence helper.** Add one helper in `deploy-core.ts` whose contract is: one `builds`-field update enters, the helper writes schema-valid YAML atomically via `writeYamlAtomic` to `handoff.inputs.project_config_path`, and the caller continues with the same updated state it just persisted. Whether the helper mutates the live `config` object or returns the next config is an implementation detail; the contract — not informal object mutation — is the anti-drift guarantee. This helper is the **only** place disk state and in-run state advance together.
- **Recovery accumulator (separate state holder).** Declare a mutable `RecoveryResources` accumulator, initialized `{ readback_status: "not_attempted_recorded_state_primary" }`, **above** the `try` (between `const handoff` at 259 and the `try` at 260) so the `catch` can read it. `config` stays inside the `try` (it is read at 261 and a malformed config must still route through the catch); the accumulator and `config` are two holders populated at the same points.
- Populate and persist in order:
  - After `workerTag` (270): set `recovery.worker_tag` (not persisted to config; it is evidence-only).
  - After `connectRepository` (271): set `recovery.repo_connection_uuid`; persist `repo_connection_uuid` via the helper.
  - After `firstBuildToken` (272): set `recovery.build_token_uuid`; persist `build_token_uuid` via the helper. (Deliberate: when env/config omit it, `firstBuildToken` list-discovers it via `listBuildTokens()` and never writes it back — `deploy-core.ts:159-163` — so persistence makes the discovered token deterministic on re-run.)
  - Production trigger (273-285): if `config.builds.production_trigger_uuid` is present, reuse it and skip the POST; else `createBuildTrigger` once, set `recovery.production_trigger_uuid`, persist. Same shape for preview (286-298).
  - Use the reused/created production trigger UUID for `triggerBuild` (299); after it, set `recovery.first_build_uuid`.
- In the `catch` (327-329): pass `recovery` into the extended `writeFailure`.

### Step 4 — Extend `writeFailure` (`deploy-core.ts:70-81`)

- Add an optional `recovery?: RecoveryResources` parameter; when present, attach it as `payload.recovery`.
- The two non-bring-up callers (`deploy-core.ts:252` and `:396`) pass nothing and stay byte-identical.
- Redaction unchanged — only resource IDs and the `readback_status` marker are recorded, never tokens or request bodies.

### Step 5 — Route bring-up `deploy.yaml` writes through the atomic writer

- The persistence helper from Step 3 writes via `writeYamlAtomic`; this is the bring-up `deploy.yaml` write path.
- Leave `prep`'s `builds: {}` reset (`projectConfigFromPrep`, `deploy-core.ts:116`) intact.
- If `writeYaml` (`deploy-core.ts:83-86`) has no remaining callers after this change, remove it (DRY); if non-bring-up callers remain, leave them untouched to keep the diff minimal.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-16
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready (implementation QA pass clean; lifecycle has not advanced to C-ready)
- Summary: No contract findings. The worktree diff satisfies the implementation plan's recovery persistence, trigger reuse, schema closure, redaction, and deploy-gate-order requirements.

#### Fix Checklist
- [x] No required fixes found in this QA pass.

## Regression Checklist

- [x] `writeYamlAtomic` unit test: validates the value before rename, writes atomically, and rejects a schema-invalid value.
- [x] `writeJsonAtomic` behavior preserved: existing callers and their tests stay green; serialization byte-identical.
- [x] Forced liveness halt: `deploy.yaml builds:` is populated with `repo_connection_uuid` + `build_token_uuid` + both trigger UUIDs, and `deploy-error.json` carries the `recovery` block with `readback_status: not_attempted_recorded_state_primary`.
- [x] Re-run with a populated `builds:` issues zero `createBuildTrigger` POSTs.
- [x] Clean dry-run/end-to-end run persists the same terminal evidence UUIDs as today (no regression); untouched `deploy.yaml` keys do not reflow.
- [x] Recovery artifact contains no secret/token strings.
- [x] Deploy gate ordering (`triggerBuild → pollBuild(success) → checkLiveness → terminal evidence`) unchanged.
- [x] `prep`'s `builds: {}` reset behavior intact.
- [x] `additionalProperties: false` preserved on both `project-deploy.schema.json` `builds` and `deploy-error.schema.json` `recovery`.
- [x] `bun run hooks:typecheck` and the `dev-cf-workers-deploy` verification harness green.

## Rollout Notes

- Land Step 1 with its unit test, then Steps 2–5; each step keeps the tree green, but no specific cross-file commit order is mandated beyond having `writeYamlAtomic` exist before the persistence helper calls it.
- New runtime field `repo_connection_uuid` is additive and optional; existing `deploy.yaml` files without it remain schema-valid.
- The recovery block is additive and optional; existing `deploy-error.json` consumers are unaffected.

## Done Means

`bring_up` writes each Cloudflare resource UUID to `deploy.yaml` the moment it is created, reuses those recorded UUIDs on re-run so no duplicate triggers are POSTed, and — when a post-creation step throws — writes a `deploy-error.json` recovery block naming what was created and stating that readback was not attempted, all without weakening the deploy gate, changing `prep`, or altering redaction.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/_shared/libraries/atomic-write/index.ts`

## Doc/Code Tensions

- `writeFailure` has **three** callers (`deploy-core.ts:252`, `:328`, `:396`), not the single "second caller" Claude's independent position implied. Confirmed this synthesis turn; the recovery parameter must be optional and only the bring-up catch (`:328`) passes it, leaving the other two byte-identical.
- `writeYaml` (`deploy-core.ts:83-86`) is `mkdir` + plain `writeFile` with `dump(value, { lineWidth: 120, noRefs: true })` and **no schema validation**, while `deploy.yaml` is schema-validated on read — confirming the incremental persistence path needs a schema-validating atomic writer and must reuse the same dump options. Confirmed this synthesis turn.
- `_shared/libraries/atomic-write` `writeJsonAtomic` is JSON-only (`JSON.stringify`, `atomic-write/index.ts:15-30`) and cannot serialize YAML; the additive sibling `writeYamlAtomic` sharing an extracted internal core is required. Confirmed this synthesis turn.

## Addendum Log

- 2026-06-16 - Review - Codex; Checked by agent: Codex; Checker LLM: GPT-5 Codex (current session); Addendum authored by: Codex. Implementation QA pass found no required fixes. Verified with `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run hooks:typecheck`.

- 2026-06-16 — Placeholder implementation brief created during issue import from `issues/uuid-recovery.md`. Awaiting planning approval before implementation positions are written.
- 2026-06-16 — Implementation synthesis: rewrote the placeholder brief into the merged execution plan from both consultant independent positions and both rebuttal addendums. Near-total convergence; resolved two micro-forks (persistence shape → single named helper with mutate-or-return left as an impl detail; atomic-write → extract shared core, drop the near-duplicate fallback and the mandated commit order). Grounded against live `deploy-core.ts` (`writeFailure` three callers at 252/328/396, `writeYaml` 83-86, `runBringUp` 257-331), `contracts.ts`, `cf-rest.ts`, both schemas, and `_shared/libraries/atomic-write/index.ts`.
