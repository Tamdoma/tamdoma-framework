# Position

Codex's implementation position is: do the repair as one ordered reshaping of `dev-cf-workers-deploy`, with the synthesized planning decision as the controlling contract because `implementation/plan.md` still contains placeholder text from seed import. Implementation synthesis must rewrite that execution brief before this issue can become `I-ready`; code execution should not start from the current placeholder implementation plan.

The lowest-complexity implementation path is to extend the existing deploy pipeline instead of adding a sidecar cutover helper. The current flow already has the right phase boundaries: prep writes preview-safe config, bring-up establishes and verifies the Worker, and go-live performs confirmed custom-domain mutation (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The gap is that those boundaries do not yet carry the occupied-zone and rollback contract.

The first code move should be to make bring-up persist `go_live.config_sync_smoke` after successful non-dry-run workers.dev liveness. `runGoLive` already treats that block as a pre-mutation prerequisite, while `runBringUp` already observes workers.dev liveness and has the project config path available (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Keep `assertConfigSyncSmokeSettled` as a validator; do not make go-live silently manufacture its own primary evidence after the gate.

The second move should be to introduce explicit typed DNS cutover data in `contracts.ts`, backed by a new pre-cutover snapshot schema and artifact name. The snapshot should capture the authoritative records selected before mutation, including every field required to recreate each deleted record, rather than relying on Cloudflare defaults as a recovery fallback (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts`). The existing `dnsRecords` return type omits `ttl`, so implementation should widen that read model before writing a restore-capable snapshot (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

The third move should be to add DNS mutation methods to the existing `createCfRestClient`: one typed delete and one typed create/restore. They should reuse the current `request` wrapper, dry-run shaping, redaction, halt mapping, and Cloudflare transport behavior; no parallel Cloudflare client is warranted (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/_shared/libraries/atomic-write/index.ts`).

The fourth move should be to refactor go-live into named pure selection helpers plus one ordered mutation sequence: read exact-host records, split preserved vs conflicting records, write the snapshot atomically, delete only confirmed conflicting apex `A`/`AAAA`/`CNAME` records, attach the custom domain, verify readiness, then write final evidence. `config_declared` should render the go-live Wrangler config for the deploy attempt and persist `wrangler.jsonc` only after successful attach; the current implementation writes `wrangler.jsonc` before the deploy attempt, which is the local stranding root cause (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

The failure branch must be narrow and mutation-aware. If DNS records were deleted and attach/deploy fails before a serving route is proven, restore those deleted records from `workers-go-live-precutover-snapshot.json`, then write terminal failure evidence and rethrow the original halt. Do not use a broad catch-all or success-shaped recovery. Today `runGoLive` only writes failure evidence for `ReadinessHalt` or `DeployHalt` and rethrows; the rollback branch should fit that existing typed-halt shape (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

# Recommended Direction

1. Populate the implementation synthesis from the planning decision before execution. The current `implementation/plan.md` says "Pending planning synthesis" even though `planning/plan.md` is synthesized and state is `I-draft`; synthesis should turn the planning workstreams into the execution-grade contract.

2. Add the snapshot artifact surface first:
   - Add `PRE_CUTOVER_SNAPSHOT_NAME = "workers-go-live-precutover-snapshot.json"` in `paths.ts`.
   - Add a dedicated snapshot schema rather than overloading `deploy-log.schema.json`.
   - Add exact contract types in `contracts.ts`: DNS record read shape, deleted record snapshot shape, cutover plan shape, and rollback result shape.
   - Extend `GoLiveEvidence` and `deploy-log.schema.json` with snapshot path / cutover summary fields only after the snapshot model is settled.

3. Make bring-up write the smoke block through `writeYamlAtomic`.
   - Source `smoke_target` from the first successful workers.dev route or the configured base URL.
   - Source `observed_at` from the same successful bring-up observation time.
   - Preserve dry-run behavior: dry-run bring-up writes shaped evidence but does not claim real config-sync smoke.

4. Extend `CfRestClient` in place.
   - Widen `dnsRecords` to include restore-required fields, especially `ttl`.
   - Add `deleteDnsRecord(zoneId, recordId)` under `validation/dns-cutover-preview` or a more precise connector phase if the plan chooses one.
   - Add `createDnsRecord(zoneId, record)` for rollback, returning the restored record id or status.
   - Add focused tests for request path, method, body, dry-run result, and redacted error behavior.

5. Refactor go-live in small helper slices.
   - `conflictingApexWebRecords(hostname, records)` should select only exact-host `A`/`AAAA`/`CNAME`.
   - `recordsAlreadyCorrectForWorker(...)` should remove already-correct records from deletion, preserving idempotent retries.
   - `buildCutoverPlan(...)` should produce explicit deleted/preserved lists for evidence and operator confirmation.
   - `writePrecutoverSnapshot(...)` should use `writeJsonAtomic` before the first delete.

6. Make `config_declared` render-dont-commit.
   - Write the go-live Wrangler config to a temporary attempt path or feed a rendered path that is not the durable project `wrangler.jsonc`.
   - Run `wrangler deploy` with that attempt config.
   - Replace durable `wrangler.jsonc` only after success.
   - Verify that a forced deploy failure leaves the original preview-safe file unchanged.

7. Make rollback an explicit sub-flow.
   - Track deleted records in memory after each successful delete.
   - On typed attach/deploy failure before readiness, recreate only those deleted records.
   - Write failure evidence that includes rollback status without swallowing the original failure.
   - Do not restore records that were not successfully deleted in this run.

8. Update the skill docs and reference index last, after tests lock the new behavior.
   - `SKILL.md` should describe bring-up-owned smoke, occupied-zone preflight, snapshot-first deletion, render-dont-commit, and framework-owned rollback.
   - `.claude/docs/reference-index.md` should stop describing go-live as greenfield-only.

# Risks

- The implementation plan is stale. The immediate workflow risk is that a later implement pass might execute from placeholder text instead of the synthesized planning decision. Implementation synthesis should repair `implementation/plan.md` before `I-ready`.

- Snapshot fidelity is the sharpest correctness risk. If the DNS read model does not capture every restore-required field, rollback becomes approximate, which conflicts with the planning decision. I recommend extending the CF read model rather than restoring with Cloudflare defaults (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

- The rollback branch can accidentally become a broad "try to clean up anything" catch. Keep it keyed to typed `DeployHalt` failures after successful framework-owned deletion and before proven serving readiness (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

- `config_declared` temp rendering needs careful test coverage so the durable `wrangler.jsonc` stays preview-safe on failure and becomes go-live config only on success (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

- Current fixtures manually inject `config_sync_smoke`, so tests can pass without proving the real prep -> bring-up -> go-live path. That fixture pattern must be retired for at least one end-to-end lane (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).

# Simpler Alternative

The simpler-but-insufficient alternative is to only auto-write `config_sync_smoke` during bring-up and make the occupied-zone error message more explicit. That would solve the unsatisfiable gate and improve diagnosis, but it would leave the common "replace existing live site" path blocked by Cloudflare attach rejection and would not satisfy the atomic rollback contract. I do not recommend it.

A reasonable implementation simplification is to avoid a large orchestration abstraction. Use local pure helpers plus the existing `runGoLive` sequence, existing CF client, existing schema files, and existing atomic-write helper. That keeps the change small while still satisfying the full issue.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says "Pending planning synthesis" and so the execution contract names the exact target files, schemas, tests, and rollback lanes.
- [ ] Add `workers-go-live-precutover-snapshot.json` to `paths.ts`.
- [ ] Add a dedicated JSON schema for the pre-cutover snapshot.
- [ ] Add typed DNS snapshot/cutover/rollback contracts in `contracts.ts`.
- [ ] Extend `CfRestClient.dnsRecords` with restore-required fields, including `ttl`.
- [ ] Add typed CF REST DNS delete and create/restore methods using the existing request wrapper.
- [ ] Make non-dry-run bring-up persist schema-valid `go_live.config_sync_smoke` after successful workers.dev liveness.
- [ ] Keep go-live smoke handling as validation, with optional bounded revalidation only after existing evidence is present.
- [ ] Refactor go-live DNS handling into exact-host classification, preserved/deleted lists, snapshot write, confirmed delete, attach, readiness, and evidence.
- [ ] Implement render-dont-commit for `config_declared` so failed attach deploys do not persist the go-live Wrangler config.
- [ ] Add rollback that restores successfully deleted DNS records on typed attach/deploy failure before readiness.
- [ ] Preserve `api_preserved` REST-first non-stranding behavior while giving it the same occupied-zone preflight, snapshot, and rollback contract.
- [ ] Update `GoLiveEvidence`, deploy-log schema, and failure evidence only with fields the tests assert.
- [ ] Update `SKILL.md`, `reference-index.md`, and the small cutover subroutines to match the new contract.
- [ ] Test greenfield go-live with bring-up-produced smoke and no hand-authored fixture block.
- [ ] Test occupied-zone preflight preserves non-web and non-exact-host records.
- [ ] Test deletion is confirmation-gated and deletes only exact-host apex web records.
- [ ] Test failure after DNS deletion but before attach success restores records and rethrows.
- [ ] Test `config_declared` deploy failure leaves durable `wrangler.jsonc` unchanged.
- [ ] Test successful `config_declared` persists durable go-live config only after attach success.
- [ ] Test dry-run writes shaped evidence without CF mutation.
- [ ] Run the deploy-core test suite and any framework verification command named by the synthesized implementation plan.

## Rebuttal Addendum

Claude's implementation position is strong on the parts that matter most: it correctly treats the rollback branch as the load-bearing edit, not as a cosmetic extension of existing failure evidence. The live `runGoLive` catch currently writes `workers-deploy-error.json` for typed halts and rethrows; it has no mutation-aware restore path, so any implementation plan that buries rollback under "evidence" would miss the root safety contract (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). I agree with Claude that the deleted-record set must be carried in `runGoLive` scope or recovered from the just-written snapshot, and that tests must force failure after deletion but before proven serving readiness.

I also agree with Claude's concrete bring-up producer shape. A dedicated `persistConfigSyncSmoke` alongside `persistBuildResource` is a good host-codebase fit because it writes a different project-config branch and still reuses `writeYamlAtomic` with `projectDeploySchema` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `.claude/skills/_shared/libraries/atomic-write/index.ts`). The implementation plan should preserve the non-dry-run boundary: dry-run bring-up may write shaped evidence, but it must not claim real smoke from a skipped liveness probe.

Claude's strongest addition over my initial position is the confirmation mechanics. `runGoLive` is handoff-driven and already has a single `confirm_cutover` boolean, so the implementation should not invent per-record prompts or a new interactive confirmation surface (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`). The synthesis should specify a two-pass shape inside the existing model: unconfirmed or dry-run go-live computes and emits the exact deletion/preservation plan without mutating, and confirmed go-live re-computes the authoritative zone state, snapshots it, then deletes the selected records. A plan-hash confirmation would be stronger audit machinery, but it is extra mechanism beyond the current handoff contract and not required by the planning decision.

My one material narrowing is around Claude's proposed "client/DNS-ops seam." I agree that the occupied-zone and post-deletion-failure paths must be testable without a live Cloudflare zone, and the current tests already show the problem by manually injecting `config_sync_smoke` and by only injecting readiness dependencies (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`). But the implementation plan should phrase this as the smallest possible dependency injection: a typed `CfRestClient` factory or `GoLiveDependencies` parameter local to `runGoLive`, mirroring `readinessDependencies`, not a parallel DNS-ops abstraction, not new handoff fields, and not a second Cloudflare client. Production code should still use `createCfRestClient` and its existing transport, dry-run shaping, halt mapping, and redaction (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

I would also tighten one ordering detail in synthesis: the pre-cutover snapshot should be written only from the authoritative records selected for the confirmed mutation path, before the first delete. The preview/dry-run pass can emit a proposed plan in go-live evidence, but it should not create the durable rollback artifact as if a mutation occurred unless the implementation plan intentionally names it as preview evidence. That keeps `workers-go-live-precutover-snapshot.json` a rollback/audit record for real cutover mutation, consistent with the planning decision and the existing evidence-file pattern (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`).

On `api_preserved`, Claude is right to call out the regression risk: once the framework deletes conflicting apex records before a REST attach, `api_preserved` no longer has its old REST-first non-stranding property. That does not change the planning decision; it makes the shared restore branch mandatory for both models. The synthesis should say this plainly so implementation tests do not assume `api_preserved` is inherently safe after deletion (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

Net: accept Claude's sharper sequencing, rollback emphasis, confirmation reuse, and `ttl` fidelity requirement; narrow the testability seam to the minimum typed injection needed to exercise the same `createCfRestClient` contract; keep the snapshot artifact tied to real mutation unless synthesis explicitly defines separate preview evidence. With those adjustments, Claude's position and mine converge enough for implementation synthesis.

## Addendum Log

- 2026-06-22 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and the live `dev-cf-workers-deploy` code surfaces; did not read Claude's implementation consultant file.
- 2026-06-22 - Codex implementation rebuttal written against Claude's independent implementation position, with the peer rebuttal section intentionally unread; accepted rollback/confirmation sequencing and narrowed the proposed test seam.
