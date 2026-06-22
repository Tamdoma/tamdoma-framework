# Implementation Brief

Imported from seed: `issues/open/go-live-cutover.md`
Inherited decision context: `planning/plan.md` (synthesized and approved).

## Inherited Intent Snapshot

- **Requested change:** Make the `dev-cf-workers-deploy` go-live cutover self-sufficient, preflight-guarded, and atomic for the "replace an existing live site" case.
- **Execution outcome sought:** Bring-up auto-produces the `config_sync_smoke` gate evidence from real liveness; go-live classifies the zone greenfield-vs-occupied, snapshots it, deletes only the conflicting apex web records after explicit operator confirmation, and performs an atomic attach with a framework-owned rollback for both durability models so a rejected attach never strands the new deployment.
- **Why this implementation matters now:** Replacing an existing live site is the operator's common launch case; today every such launch halts on an unsatisfiable gate, fails mid-attach against a populated zone, and can leave the brand-new site with no public URL requiring manual recovery.
- **Constraints and exclusions:** Destructive zone mutations stay operator-authorized; never persist account ids or token secrets in config/logs/handoffs/evidence or the pre-cutover snapshot; Pages (`dev-cf-pages-deploy`) stays untouched; the analytics-id gap (`issues/open/analytics-id-provisioning.md`) is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning approved and this implementation synthesis marked execution-ready.

## Implementation Scope

One ordered reshaping of `dev-cf-workers-deploy`; no sidecar skill, no parallel cutover module. Target surfaces:

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runBringUp` (gate producer), `runGoLive` (preflight, snapshot, confirmed delete, render-don't-commit attach, framework-owned restore catch, dependency-injection seam).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — widen `dnsRecords` read with `ttl`; add typed `deleteDnsRecord` and `createDnsRecord`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts` — register the pre-cutover snapshot artifact name.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — typed DNS read shape (with `ttl`), deleted-record snapshot shape, cutover plan shape, rollback result shape, `config_sync_smoke` producer shape.
- `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json` — new secret-free schema for the snapshot artifact.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` + `GoLiveEvidence` — snapshot-path / cutover-summary fields (only those tests assert; secret-free).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `.claude/docs/reference-index.md` — occupied-zone, self-sufficient, atomic contract.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — regressions; retire the hand-authored `config_sync_smoke` fixture for at least one end-to-end lane.

## Non-Goals

- `dev-cf-pages-deploy` removal or migration (still backs PBN satellite-network, client-pitch, teardown, hook tests).
- Analytics-ID wiring (`issues/open/analytics-id-provisioning.md`).
- A new interactive confirmation surface, per-record prompts, or a plan-hash-bound confirmation token — the existing single `confirm_cutover` boolean in the handoff is the authorization.
- A second Cloudflare client or a parallel DNS-ops abstraction — extend `createCfRestClient` in place.

## Deliverables

- `runBringUp` writes a schema-valid `go_live.config_sync_smoke` block from genuine non-dry-run workers.dev liveness, through the existing atomic config-write lane; `assertConfigSyncSmokeSettled` stays reader/validator only.
- A go-live preflight that reads the authoritative zone, classifies greenfield vs occupied, builds an explicit cutover plan (deleted vs preserved), and on explicit confirmation deletes only the conflicting apex web records via a new typed CF delete.
- A durable, secret-free `workers-go-live-precutover-snapshot.json` written from the confirmed-mutation record set before the first delete; registered in `paths.ts`; written via `writeJsonAtomic` against a new schema.
- Two typed CF REST primitives on `createCfRestClient` (`deleteDnsRecord`, `createDnsRecord`) plus a `ttl`-widened `dnsRecords` read.
- An atomic attach path for both durability models: render-don't-commit for `config_declared`, plus a framework-owned snapshot-driven DNS restore on a post-deletion attach failure, inside the existing typed-halt catch.
- A minimal typed dependency-injection seam in `runGoLive` (mirroring `readinessDependencies`) so the occupied/restore paths are testable without a live Cloudflare zone.
- Updated `SKILL.md` invariants and `reference-index.md` framing; regression suite covering greenfield, occupied, confirmation-gating, post-deletion failure restore (both models), render-don't-commit, and dry-run.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every facet extends an existing primitive: the gate gains a *producer* mirroring `persistBuildResource`; the cutover *reshapes* the existing `dnsPreview` read into classify → snapshot → plan → delete; the snapshot is one more `writeJsonAtomic` artifact in the `paths.ts` registry; the CF primitives reuse the existing `request` wrapper; the test seam mirrors `readinessDependencies`.

## Risks

- **The framework-owned restore catch is the load-bearing edit (highest risk).** The live `runGoLive` catch only writes failure evidence and rethrows (`deploy-core.ts` L519-523) — there is no mutation-aware recovery. A bug here reproduces the exact incident this issue exists to prevent (DNS deleted, nothing restored). Mitigation: drive it with a regression that forces failure *after* deletion but *before* a proven serving route and asserts the exact records reappear, for **both** durability models; the restored set comes only from in-scope memory or the on-disk snapshot, never re-derived.
- **No injection seam = untestable occupied path.** `createCfRestClient` is constructed inside `runGoLive` (`deploy-core.ts` L458). Without a minimal typed seam mirroring `readinessDependencies` (L448, L494), the classify/delete/restore paths can only run against live Cloudflare. Mitigation: add the smallest typed injection (a `CfRestClient` factory / `GoLiveDependencies` param); production still uses `createCfRestClient` with its existing transport, dry-run shaping, halt mapping, and redaction.
- **`api_preserved` regression.** Folding it into the shared delete-then-attach preflight removes its prior REST-first non-stranding property in the occupied case (`deploy-core.ts` L473-476). Mitigation: the restore regression must cover `api_preserved` explicitly; do not assume it stays inherently safe after deletion.
- **`ttl` fidelity.** `dnsRecords` returns `{id, name, type, content, proxied}` and omits `ttl` (`cf-rest.ts` L188-197); a restore from the as-is read drifts to default `ttl` (auto). Mitigation: widen the read to include `ttl` before writing a restore-capable snapshot.
- **Snapshot secret hygiene.** Bring-up evidence persists `cf_account_id` (`deploy-core.ts` L425); the planning brief forbids account ids in any cutover artifact. Mitigation: the snapshot and the go-live cutover-summary carry record ids/names/types/content/proxied/ttl + `zone_id` + hostnames + timestamps only — never copy the bring-up evidence shape wholesale.
- **Render-don't-commit + Workers Builds.** The durable `wrangler.jsonc` is what CI rebuilds use. Mitigation: verify a *successful* go-live still leaves the durable file as the go-live config (custom domains retained) and a *failed* attach leaves the preview-safe config untouched.
- **Fixture masking.** Current tests hand-inject `config_sync_smoke`, so they can pass without proving the real prep → bring-up → go-live path. Mitigation: retire the hand-authored block for at least one end-to-end lane; reserve manual injection for negative cases.

## Ordered Execution Structure

### Step 0 — Foundation surfaces (enables tests)
1. `paths.ts`: add `WORKERS_GO_LIVE_PRECUTOVER_SNAPSHOT_NAME = "workers-go-live-precutover-snapshot.json"` alongside the other `workers-*.json` names.
2. `data/precutover-snapshot.schema.json`: new secret-free schema (zone records with `id`/`name`/`type`/`content`/`proxied`/`ttl`, `zone_id`, hostnames, timestamps).
3. `contracts.ts`: add the typed DNS read shape (with `ttl`), deleted-record snapshot shape, cutover plan shape (`deleted[]` / `preserved[]`), rollback result shape, and the `config_sync_smoke` producer shape.
4. `cf-rest.ts`: widen `dnsRecords` to return `ttl`; add `deleteDnsRecord(zoneId, recordId)` (DELETE `/zones/{zone}/dns_records/{id}`) and `createDnsRecord(zoneId, record)` (POST `/zones/{zone}/dns_records`) on `CfRestClient`, reusing the `request` helper (transport, halt mapping, redaction, dry-run shaping, retry). Map the mutation halt to a `connectors/*` phase (e.g. `connectors/dns-record-mutate`), not the `validation/dns-cutover-preview` lane — deletion/creation is transport mutation, not preview.
5. `deploy-core.ts`: add a minimal typed dependency-injection seam to `runGoLive` (a `CfRestClient` factory / `GoLiveDependencies` param mirroring `readinessDependencies`, `deploy-core.ts` L448/L494); default to `createCfRestClient`.

### Workstream A — bring-up produces `config_sync_smoke`
1. Add `persistConfigSyncSmoke` writing `config.go_live.config_sync_smoke = { durability_model, workers_dev_post_go_live, smoke_target, observed_at }` via the existing `writeYamlAtomic(configPath, nextConfig, projectDeploySchema)` lane (`deploy-core.ts` L190), mirroring `persistBuildResource` (it writes under `go_live`, not `builds`, so it cannot reuse `persistBuildResource` directly, L182-192).
2. Call it in `runBringUp` only after a genuine, non-dry-run, non-skipped liveness check succeeds (`deploy-core.ts` L417). Source `smoke_target` from the workers.dev URL `checkLiveness` actually probed (`config.worker.workers_dev_url`), **not** a configured-base fallback; source `observed_at` from that same liveness observation timestamp.
3. Gate the write on `!dryRun` and a non-skipped liveness result — dry-run bring-up returns `{ skipped: true }` and must never emit smoke from a skipped probe.
4. Keep `assertConfigSyncSmokeSettled` reader/validator only (`deploy-core.ts` L210-228). The schema already requires the four fields (`data/project-deploy.schema.json`) — no schema change here.

### Workstream B — occupied-zone preflight + snapshot
1. Replace the type-only `dnsPreview` check (`deploy-core.ts` L460-466) with named pure helpers, per custom domain:
   - `conflictingApexWebRecords(hostname, records)` — select only exact-host (`record.name === hostname`) apex `A`/`AAAA`/`CNAME`.
   - `recordsAlreadyCorrectForWorker(...)` — exclude any record already identical to the worker's managed custom-domain target (`expectedCustomDomainTarget`, `deploy-core.ts` L280-281; same normalized comparison the readiness check uses, L323) so re-runs and rollback-retries stay idempotent.
   - `buildCutoverPlan(...)` — produce explicit `deleted[]` / `preserved[]` lists for evidence and confirmation.
2. Classify greenfield (no conflicting apex web record) vs occupied.
3. Two-pass confirmation inside the existing handoff model (`confirm_cutover` boolean, `deploy-core.ts` L452): an unconfirmed or dry-run go-live computes and emits the exact deletion/preservation plan in go-live evidence **without mutating and without writing the durable snapshot**; a confirmed go-live re-reads the authoritative zone, writes the durable snapshot from the confirmed-mutation record set **before the first delete**, then deletes the selected records via the new typed CF delete.
4. `writePrecutoverSnapshot(...)` uses `writeJsonAtomic` into the evidence dir (`path.dirname(handoff.outputs.log_path)`, L515-516) against `precutover-snapshot.schema.json`; secret-free; durable audit retention.
5. Preserve every other name/type (mail/verification/delegation/subdomain) by construction.

### Workstream C — atomicity + framework-owned rollback (both models)
1. `config_declared` render-don't-commit: render the go-live config (`wranglerGoLiveConfigFromProject`, `deploy-core.ts` L152-160) to a temp config path, `wrangler deploy --config <temp>` to attach, and persist the durable `wrangler.jsonc` **only after** the deploy succeeds. On failure the durable file stays the preview-safe config prep wrote (`wranglerConfigFromProject`, `customDomains: []`, `workersDev: false`, L137-150) — no restore step needed for the local config.
2. Framework-owned DNS rollback (both models): hold the deleted-record set in `runGoLive` scope; in the catch, if records were deleted and the attach failed (`WRANGLER_DEPLOY_FAILED` for `config_declared`, `CF_CUSTOM_DOMAIN_FAILED` for `api_preserved`, `deploy-core.ts` L475/L483), recreate them from the snapshot via the new typed CF create **before** `writeFailure(...)` and the rethrow (L519-523). Keep the branch narrow and keyed to those typed halts — no broad catch-all, no success-shaped recovery; never restore a record not successfully deleted this run.
3. Fold `api_preserved` into the shared preflight + delete + restore; document that it forfeits REST-first non-stranding in the occupied case.
4. Reuse `collectCustomDomainReadiness` (`deploy-core.ts` L488-494) for the post-swap convergence wait; no parallel wait.
5. Link the audit trail: extend `GoLiveEvidence` + `deploy-log.schema.json` with the snapshot path and a secret-free cutover summary (deleted/preserved record identities), adding only fields the tests assert.

### Workstream D — contract + docs
1. Update `dev-cf-workers-deploy/SKILL.md` invariants: bring-up-owned smoke, occupied-zone preflight, snapshot-first deletion, render-don't-commit, framework-owned rollback.
2. Update `.claude/docs/reference-index.md` go-live framing (currently greenfield-only).
3. Resolve the setup↔deploy division-of-labor wording for gate-evidence production.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-22
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Required stale unconfirmed-go-live documentation and halt-code drift is repaired; runtime implementation, schemas, and verification now match the issue contract.

#### Fix Checklist
- [x] Update `.claude/skills/dev-cf-workers-deploy/subroutines/validation/dns-cutover-preview.md` so it matches the implemented contract: unconfirmed go-live emits the occupied-zone cutover plan without mutation, while confirmed go-live is required before DNS deletion or custom-domain attach.
  - [x] Remove or reword the stale `CUTOVER_NOT_CONFIRMED` halt claim from that subroutine surface.
  - [x] Re-run `bun run skills:scan` after the doc repair.

### Review - Claude

- Last review date: 2026-06-22
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms the `CUTOVER_NOT_CONFIRMED` drift is fully repaired — the halt code is gone from every `.claude` surface (grep: 0 matches), the cutover-preview subroutine and quickref now describe non-mutating plan emission, and the enum/parity-test no longer carry the dead code. Re-ran the full suite clean (typecheck, 56/56 deploy-core tests, skills:scan COMPLIANT, contracts:verify ok, reference-index drift empty). Both my and Codex's fix items are verified-and-checked; no open items remain.

#### Fix Checklist
- [x] Reconcile the remaining `CUTOVER_NOT_CONFIRMED` drift left by removing the unconfirmed-go-live halt (Codex's item covers `subroutines/validation/dns-cutover-preview.md`; this item covers the adjacent surfaces it does not name).
  - [x] `kit/quickref.md` L49 still lists `CUTOVER_NOT_CONFIRMED` as a go-live halt; reword or remove to match the two-pass preview behavior.
  - [x] The halt code is now defined-but-never-thrown (`scripts/libraries/halt-codes.ts` L21, `data/deploy-error.schema.json` enum, enum-parity test in `test/deploy-core.test.ts` ~L1723). In the same pass, either drop the dead code across enum/quickref/test or, if intentionally retained, ensure no surface advertises it as go-live's unconfirmed behavior.

##### Verified clean (no fix required)
- Workstream A — `persistConfigSyncSmoke` via the atomic config-write lane; dry-run/skipped probe emits no smoke; `smoke_target` is the actually-probed URL.
- Workstream B — pure selection helpers; exact-host apex A/AAAA/CNAME minus already-correct records; durable snapshot written before first delete only on the confirmed-mutation path; unconfirmed/dry-run emits plan without snapshot or mutation.
- Workstream C — render-don't-commit (durable `wrangler.jsonc` persisted only after temp-config deploy success); framework-owned restore keyed to the two typed halts, restoring exact records for both durability models; `GoLiveDependencies` injection seam present.
- Secret hygiene — snapshot/summary/evidence carry only record fields + zone_id + hostnames + timestamps; asserted by tests (no `account-1`/token leak).

##### Residual notes (non-blocking)
- The rendered temp Wrangler config (`wrangler.jsonc.<run_id>.tmp`) is left in the evidence dir after a `config_declared` go-live; harmless audit-dir residue.
- If `restoreDeletedRecords` itself throws, the restore error propagates and the original failure evidence is not written; the pre-cutover snapshot is already on disk, so deleted records remain recoverable. No regression covers a restore-time mutation failure.

## Regression Checklist

- [x] Prep + bring-up produces a schema-valid `config_sync_smoke` with **no** hand-authored fixture; greenfield go-live then completes (retire the injected fixture for this lane).
- [x] Dry-run bring-up writes shaped evidence but does **not** claim smoke from a skipped probe.
- [x] `smoke_target` equals the actually-probed workers.dev URL; `observed_at` matches the liveness observation.
- [x] Occupied-zone go-live writes the durable snapshot before mutating; `MX`/`TXT`/`NS`/`SRV`/`CAA`/subdomain and non-exact-host records preserved.
- [x] Deletion is confirmation-gated: unconfirmed/dry-run emits the plan in evidence and mutates nothing (no durable snapshot); confirmed deletes only exact-host apex `A`/`AAAA`/`CNAME`.
- [x] Records already identical to the worker's managed target are excluded from deletion (idempotent re-run / rollback-retry).
- [x] Failure forced *after* DNS deletion but *before* a proven serving route restores the exact records (id/name/type/content/proxied/ttl) and rethrows — asserted for **both** `config_declared` and `api_preserved`, no manual repair.
- [x] `config_declared` deploy failure leaves the durable `wrangler.jsonc` unchanged (preview-safe).
- [x] Successful `config_declared` persists the durable go-live config (custom domains retained for later CI rebuilds) only after attach success.
- [x] Dry-run writes shaped evidence with no CF mutation.
- [x] `cf-rest.ts` unit tests: request path, method, body, dry-run result, redacted error for `deleteDnsRecord` and `createDnsRecord`; `dnsRecords` returns `ttl`.
- [x] No account id or token appears in the snapshot, the go-live cutover summary, or any failure evidence.
- [x] `bun run hooks:typecheck` and the deploy-core test suite pass; schema/skill-shape/docs-index drift checks pass.

## Rollout Notes

- The change is internal to one skill; no migration of existing projects is required. Existing projects that already hand-authored `config_sync_smoke` keep working (the reader/validator is unchanged); new runs produce the block automatically.
- The snapshot artifact is additive and secret-free; no change to handoff inputs beyond reusing the existing `confirm_cutover` boolean.
- Verify a full greenfield and a full occupied lane against the test harness before any live cutover; the destructive path is operator-confirmed only.

## Done Means

The Workers go-live cutover is self-sufficient (gate satisfiable from real bring-up liveness), preflight-guarded (occupied zones detected, snapshotted, operator-confirmed, non-web records preserved), and atomic (a rejected attach never strands the new deployment — render-don't-commit for the local config, framework-owned snapshot restore for deleted DNS, both durability models), with `SKILL.md` and the reference index describing that contract and the regression suite proving it with no hand-authored gate fixture.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/_shared/libraries/atomic-write/index.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/dns-cutover-preview.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

- **CF REST client has no DNS mutation primitive (confirmed):** `cf-rest.ts` exposes `dnsRecords` (read) and `attachCustomDomain` but no record delete and no record create/restore (L7-18, L188-197, L226). Both new typed primitives are necessary capability additions to `createCfRestClient`, not new abstractions.
- **`dnsRecords` read omits `ttl` (confirmed):** the read returns `{id, name, type, content, proxied}` (`cf-rest.ts` L188-197). Exact restoration needs every field the create call requires; the read is widened to include `ttl` so the snapshot restores records exactly rather than drifting to Cloudflare default `ttl` (auto).
- **`runGoLive` catch has no rollback (confirmed):** the catch writes failure evidence and rethrows only (`deploy-core.ts` L519-523); the mutation-aware restore branch is new work, keyed to the existing typed halts.
- **`runGoLive` constructs its CF client internally (confirmed):** `createCfRestClient` is built inside `runGoLive` (`deploy-core.ts` L458) with only `readinessDependencies` injectable (L448, L494); a minimal typed CF-client seam is required for deterministic occupied/restore regressions.
- **Bring-up evidence carries `cf_account_id` (confirmed):** `deploy-core.ts` L425. The snapshot and cutover summary must not copy that shape; they stay account-id-free per the planning constraint.
- **Reference-index greenfield framing vs live behavior:** the index frames go-live as greenfield-only attach-after-confirmation, with no occupied-zone path and no mention of the non-atomic `config_declared` ordering. Diverged; Workstream D updates it.
- **DNS cutover preview surfaces now match the two-pass go-live contract (confirmed):** `.claude/skills/dev-cf-workers-deploy/subroutines/validation/dns-cutover-preview.md` and `kit/quickref.md` now describe unconfirmed/dry-run `go_live` as a non-mutating plan emission, while confirmed `go_live` is required before DNS deletion and attach mutation.
- **Obsolete unconfirmed-go-live halt code removed (confirmed):** `CUTOVER_NOT_CONFIRMED` is gone from `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, and the enum-parity fixture in `test/deploy-core.test.ts`; no deploy-skill surface still advertises it.

## Addendum Log

- 2026-06-22 - Review - Claude - Checked by agent: Claude; Checker LLM: Claude Opus 4.8 (claude-opus-4-8); Addendum authored by: Claude. Re-check after the repair pass: independently verified `CUTOVER_NOT_CONFIRMED` is fully removed across the `.claude` tree (grep 0 matches), the cutover-preview subroutine and quickref describe non-mutating plan emission, and the enum/parity-test dead code is gone. Re-ran the full suite clean (typecheck, 56/56 deploy-core tests, skills:scan COMPLIANT, contracts:verify ok, reference-index drift empty). Refreshed my subsection to C-ready / merge-ready. Both reviewer subsections now clean; composed target C-ready equals current phase, so held without transition. Merge-ready, awaiting operator approval.
- 2026-06-22 - Review - Codex - Checked by agent: Codex; Checker LLM: GPT-5 Codex (current session); Addendum authored by: Codex. Repaired and verified all open Codex and Claude review items: the DNS cutover preview subroutine now describes non-mutating plan emission, `CUTOVER_NOT_CONFIRMED` was removed from quickref/halt-code/schema/parity-test surfaces, deploy-core tests pass, typechecks pass, skills:scan is compliant, docs drift audit is ok, and contracts:verify exits ok with unrelated pre-existing warnings.
- 2026-06-22 - Review - Codex - Checked by agent: Codex; Checker LLM: GPT-5 Codex (current session); Addendum authored by: Codex. Found one required doc-surface repair: the DNS cutover preview subroutine still describes the old unconfirmed go-live halt behavior even though runtime now emits a non-mutating plan.
- 2026-06-22 - Review - Claude - Checked by agent: Claude; Checker LLM: Claude Opus 4.8 (claude-opus-4-8); Addendum authored by: Claude. Verified runtime/schemas/tests against the full contract: typecheck clean, 56/56 deploy-core tests pass, skills:scan COMPLIANT, contracts:verify ok, reference-index drift audit empty, secret-hygiene asserted. No runtime fixes. Independently confirmed Codex's stale-doc finding and added the adjacent stale-surface cluster (quickref L49 + the now-unthrown `CUTOVER_NOT_CONFIRMED` halt code in halt-codes.ts/enum/parity-test). Held at C-fix; not merge-ready until the doc/halt-code drift is reconciled.
- 2026-06-22 — Placeholder implementation brief created during seed import; populate after planning synthesis.
- 2026-06-22 — Implementation synthesis: judged both independent implementation positions plus both rebuttal addendums. Both converged on the whole shape (pipeline extension, bring-up-owned smoke, two typed CF primitives, `ttl`-widened read, render-don't-commit, narrow mutation-aware restore catch, named pure helpers, docs last). Resolved three refinements on evidence: (1) the test seam is the minimal typed `GoLiveDependencies`/client-factory injection mirroring `readinessDependencies`, not a parallel DNS-ops abstraction; (2) the durable snapshot is written only on the confirmed-mutation path before the first delete, while the unconfirmed/dry-run pass emits the plan in go-live evidence without the durable artifact; (3) `smoke_target` is the actually-probed workers.dev URL, not a configured-base fallback. Confirmation reuses the single `confirm_cutover` boolean (two-pass), and the shared restore is mandatory for both durability models (`api_preserved` forfeits REST-first non-stranding in the occupied case). No implementation fork remains; execution plan ready to approve.
