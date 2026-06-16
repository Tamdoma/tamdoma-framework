# Position

The seed frames four directions (add list/readback, reconcile-first, incremental persistence, recovery record) as if they were co-equal. They are not. The field finding settles it: live list endpoints return 404/empty on the deployed API version (`issues/uuid-recovery.md`, Field Findings). That single fact makes API readback structurally unable to carry the idempotency contract. The load-bearing fix is **recorded-state reconciliation persisted into `deploy.yaml`'s existing `builds:` block** (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`); everything else is supporting or optional.

The good news is the host already gives us almost the entire mechanism. `deploy.yaml` is written in `prep` and read at the top of `bring_up` via `readProjectConfig`, and `firstBuildToken` already consumes `config.builds.build_token_uuid` as recorded input (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:159-163,261`). The `builds:` block was clearly designed to hold exactly these UUIDs. The defect is not a missing abstraction — it is that bring-up never *writes back* to the surface it already reads from, and persists everything only in the terminal evidence after the failure-prone liveness step (`deploy-core.ts:302-325`).

# Recommended Direction

Reshape the existing read-only `builds:` consumption into a read-write reconcile loop, and extend the existing failure artifact rather than inventing parallel machinery.

1. **Reconcile-by-recorded-state, in `deploy-core.ts`, not in the REST helper.** Before each `createBuildTrigger`, check `config.builds.production_trigger_uuid` / `preview_trigger_uuid`; if present, reuse and skip the POST. Keep `createBuildTrigger`'s signature pure — reuse is an orchestration decision, not a mode flag on the POST helper (avoids a flag-parameter that switches logic). `connectRepository` stays untouched: it is already an idempotent PUT (`cf-rest.ts:98-116`).

2. **Persist incrementally to `deploy.yaml builds:` the instant each identity resolves**, before `triggerBuild`/`pollBuild`/`checkLiveness`. Order: write `repo_connection_uuid` after `connectRepository`; write each trigger UUID immediately after its POST; carry `build_token_uuid` too. Use an atomic write — today `deploy.yaml` goes through `writeYaml` → plain `writeFile` (`deploy-core.ts:83-86`), which can corrupt the config if a crash lands mid-write. Mirror the `writeJsonAtomic` discipline already used for evidence.

3. **Add `repo_connection_uuid` to the `builds` schema and `ProjectDeployConfig.builds` type** (additive, `additionalProperties:false` preserved). This is the one genuinely new field; acceptance criterion 2 requires the connection identity to be recoverable on a clean re-run, and the block has no slot for it today.

4. **Extend the existing `writeFailure`/`DeployError` artifact** (`deploy-core.ts:70-81`, `contracts.ts:204-211`) so a post-mutation throw records created-resource identity and states explicitly that readback was unavailable. The catch path already fires and already writes `deploy-error.json` — it just omits the UUIDs. Extending it is strictly less complexity than a new recovery file.

5. **Drop list-endpoint work from the contract.** If anyone wants a best-effort readback, it may be added only as a non-gating convenience that degrades to "unavailable" on 404/empty — it must never be the thing that decides whether a trigger is duplicated.

# Risks

- **Stale recorded UUID.** A recorded trigger could have been deleted in the dashboard; without readback we reuse a dead UUID and `triggerBuild` halts with `BUILDS_TRIGGER_FAILED` (`cf-rest.ts:151-161`). This is loud, not silent, and the seed's accepted record-gap tradeoff already tolerates it. Mitigation: document it; do not paper over it with a guard.
- **Atomicity of mid-pipeline `deploy.yaml` writes.** If incremental writes are non-atomic, a crash mid-write corrupts the config the re-run depends on — turning a recovery feature into a new failure mode. Hard requirement: atomic YAML write.
- **Prep overwrites `builds: {}`.** A re-run that re-runs `prep` wipes recorded UUIDs (`projectConfigFromPrep` line 116). Must be explicit in scope: recovery covers `bring_up` re-run, not fresh prep.
- **Schema/regression coupling.** `deploy.yaml` is schema-validated on read (`readProjectConfig` → `assertValidSchema`). The new field and any partially-written `builds:` block must remain schema-valid at every incremental step, or a recovered re-run fails validation before it can reconcile.

# Simpler Alternative

If the appetite is minimal: do **only** steps 2 + 3 (incremental persistence of all three UUIDs to `deploy.yaml builds:`, plus the connection-UUID schema field) and the reconcile read in step 1. Skip the recovery-record extension (step 4) entirely. Rationale: once UUIDs are durably in `deploy.yaml` before liveness, the re-run reconcile already prevents duplicate triggers and already recovers the identities — which satisfies acceptance criteria 1 and 2 outright. The recovery record (criterion 3) only adds value for the case where even `deploy.yaml` could not be written; that is a strictly smaller failure surface, and the existing `deploy-error.json` already names the phase. This is the lowest-net-complexity change that satisfies the core intent, and it touches no REST client code at all.

The trade-off: criterion 3 ("records the created resources… and says so explicitly") is only fully met by step 4. I would still recommend step 4, but as a cheap extension of an artifact that already exists — not as a reason to expand scope into list endpoints.

# Checklist

- [ ] Add `repo_connection_uuid?: string` to `ProjectDeployConfig.builds` (`contracts.ts`) and the `builds` object in `project-deploy.schema.json`, preserving `additionalProperties: false`.
- [ ] Add an atomic YAML write helper (or route incremental writes through one) so `deploy.yaml` updates cannot corrupt on crash.
- [ ] In `runBringUp`: persist `repo_connection_uuid` after `connectRepository`; reconcile-then-persist each trigger UUID; persist `build_token_uuid`.
- [ ] Guard each `createBuildTrigger` with a recorded-state check on the matching `builds:` field; reuse and skip POST when present.
- [ ] Extend `writeFailure`/`DeployError` to carry created-resource identity and an explicit readback-unavailable marker; keep redaction intact.
- [ ] Confirm terminal evidence write (303-325) and clean-run UUIDs are unchanged.
- [ ] Tests: simulated liveness throw leaves `builds:` populated; re-run issues zero duplicate POSTs; clean run byte-compatible; recovery record secret-free.
- [ ] `bun run hooks:typecheck` + skill fixture harness green.

## Rebuttal Addendum

Responding to Codex's independent position (not its rebuttal). We converge on the load-bearing decision: recorded-state-first idempotency, `deploy.yaml builds:` as the primary re-run surface, no new Cloudflare list/trigger methods, additive `repo_connection_uuid`, reconcile decided in `deploy-core.ts` rather than inside `createBuildTrigger`, and the existing failure artifact extended rather than replaced. There is no fork on the core path. Four deltas:

**1. I concede the Simpler-Alternative fork to Codex.** My independent position offered "steps 2+3+reconcile only, drop the recovery record (step 4)" as the minimal version. Codex keeps the recovery-record extension in the core, citing the brief's acceptance criterion that the lane must say what was created when readback is unavailable. Codex is right on the literal criterion. But the grounding sharpens *why*: incremental persistence already satisfies the "records the created resources before proceeding to failure-prone steps" clause — the `deploy.yaml builds:` write *is* that record. What step 4 uniquely supplies is the "and says so explicitly" clause for the dashboard-archaeology case where even `deploy.yaml` could not be written. So the minimal scope is steps 1+2+3+4, with step 4 reduced to a readback-status marker plus an echo of the known UUIDs in `deploy-error.json` — not a new file and not list-endpoint work. My "drop step 4" minimal variant should be withdrawn; the floor is steps 1–4.

**2. Codex's build-token persistence is sharper than mine, and grounding confirms it.** My checklist said "persist `build_token_uuid` too" almost in passing. Codex makes it a deliberate step *because the token can be discovered by listing*. Confirmed: `firstBuildToken` returns the account/config token when present but otherwise falls back to `client.listBuildTokens()` and takes `tokens[0]` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:159-163`), and the caller passes `account.resolved_build_token_uuid ?? config.builds.build_token_uuid ?? null` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:272`). When both are null the token is list-discovered and never written back, so a re-run re-lists. Persisting `build_token_uuid` after resolution makes that discovered token deterministic on re-run. I adopt Codex's framing: persist the token specifically, not incidentally.

**3. Endorse Codex's typed `readback_status` enum.** Codex proposes explicit values such as `not_attempted_recorded_state_primary` and `unavailable_api_version` on the recovery block. My position said only "state explicitly that readback was unavailable." Codex's enum makes acceptance criterion 3's "says so explicitly" machine-checkable and distinguishes "we chose recorded-state, never tried readback" from "readback failed on this API version" — a real distinction for the operator. Adopt it.

**4. One refinement that improves on both of us: reshape the shared atomic-write primitive, do not copy it.** Codex step 2 proposes "a deploy-core-local atomic YAML config writer, reusing the same temp-file-and-rename discipline as `writeJsonAtomic`." Grounding shows the constraint and the better move. `writeJsonAtomic` is JSON-only — it `JSON.stringify`s the value and Ajv-validates the schema before rename (`.claude/skills/_shared/libraries/atomic-write/index.ts:15-30`); it genuinely cannot be pointed at `deploy.yaml`, so Codex is correct that direct reuse is impossible. But a *deploy-core-local* writer creates a second copy of the temp+rename+retry loop — exactly the parallel-path outcome both our independent positions argued against. The host-fit move is to reshape the shared library to take a serializer (json|yaml) so one atomic temp+rename+retry+validate primitive serves both formats. That also gives schema-validated atomic YAML for free, satisfying both our risk notes in one place (Codex: "atomic YAML writing needs schema validation before rename"; mine: "must remain schema-valid at every incremental step"). Today `writeYaml` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:83-86`) is plain `writeFile` with no validation; routing it through a generalized shared writer fixes atomicity and validation together. I'd raise this from a deploy-core-local helper to a small reshape of `_shared/libraries/atomic-write`.

Net: no disagreement on direction; I withdraw my "drop step 4" minimal variant, adopt Codex's build-token and `readback_status` precision, and propose reshaping the shared atomic-write library rather than copying its discipline into `deploy-core.ts`.

## Addendum Log

- 2026-06-16 — Initial independent planning position written from `planning/plan.md` and live grounding (`cf-rest.ts`, `deploy-core.ts`, `contracts.ts`, `project-deploy.schema.json`). Did not read `codex.md` (pending).
- 2026-06-16 — Rebuttal addendum written against Codex's independent position. Grounded the build-token list-discovery path (`deploy-core.ts:159-163,272`) and the JSON-only shared atomic writer (`_shared/libraries/atomic-write/index.ts:15-30`); did not read Codex's rebuttal addendum.
