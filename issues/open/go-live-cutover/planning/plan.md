# Planning Brief

Imported from seed: `issues/open/go-live-cutover.md`

## User Intent Snapshot

- **Requested change:** Make the `dev-cf-workers-deploy` go-live cutover a guided, safe, push-button flow that treats "replace an existing live site already serving on the target domain" as the expected path, not an unhandled edge case.
- **Outcome sought:** A go-live that (1) satisfies its own safety gate from real liveness, (2) preflights the target zone and plans an operator-confirmed record swap, and (3) performs an atomic cutover that never strands the new deployment without a serving hostname.
- **Why this matters now:** Replacing an existing live site is the operator's common launch case; today every such launch halts on an unsatisfiable gate, fails mid-attach against a populated zone, and can leave the brand-new site with no public URL requiring manual recovery.
- **Constraints and exclusions:** Destructive zone mutations stay operator-authorized; never persist account ids or secrets in config/logs/handoffs/evidence; the analytics-id gap in `issues/open/analytics-id-provisioning.md` is out of scope.
- **Decision trigger:** Operator answered the planning grill (Pages excluded; single issue; both durability models; framework deletes records after confirm). Remaining trigger: both consultant positions against this sharpened brief, then synthesis.

## Scope

In scope (systemic, shared deploy contract):

- Auto-source the `config_sync_smoke` gate evidence from genuine bring-up liveness so the gate is satisfiable through the normal flow.
- A go-live preflight that inspects the target zone, classifies greenfield vs. occupied, snapshots records, identifies conflicting apex web records, and presents an operator-confirmed cutover plan that preserves non-web records (mail, verification, delegation, subdomain). On confirmation the framework itself deletes only the conflicting apex web records via the CF API (operator-settled).
- A durable, secret-free pre-cutover snapshot artifact (`workers-go-live-precutover-snapshot.json`) written before any mutation in the deploy evidence dir, registered in `scripts/libraries/paths.ts`, via the shared `writeJsonAtomic` + a schema — the rollback reference and audit record.
- Transactional ordering / rollback in the attach path for **both** durability models (`config_declared` and `api_preserved`) so a rejected attach never strands the deployment with no serving hostname.
- The setup↔deploy division of labor for who produces the gate evidence.

## Non-Goals

- The originating project's specific deploy config, the one-off manual worker-config revert, and the specific zone/records from the incident session (incidental evidence, not the work).
- Analytics-ID wiring (`issues/open/analytics-id-provisioning.md`).
- **`dev-cf-pages-deploy` removal (operator-settled exclusion).** Pages is still the live deploy path for the PBN satellite-network blueprint (`per-site-deploy`) and the client-pitch-presentation blueprint (via `dev-create-pitch`), plus `admin-pbn-network-teardown` and hook tests. Only website blueprints moved to Workers. The skill stays untouched here; any future removal must first migrate those blueprints and belongs in a separate issue.

## Deliverables

- A satisfiable `config_sync_smoke` producer wired into the normal flow (bring-up or go-live — see Decision Framing).
- A go-live preflight stage that classifies the zone, emits an operator-confirmed cutover plan, and on confirmation deletes only the conflicting apex web records via CF API.
- The `workers-go-live-precutover-snapshot.json` artifact (new name in `paths.ts`, new schema) written pre-mutation as the durable rollback/audit reference.
- A transactional attach path (both durability models) with guaranteed serving hostname on failure.
- Updated `dev-cf-workers-deploy/SKILL.md` invariants and `.claude/docs/reference-index.md` framing to match the new occupied-zone, self-sufficient, atomic contract.

## Inputs Reviewed

- Seed report `issues/open/go-live-cutover.md` (diagnosis + recommended direction).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — gate `assertConfigSyncSmokeSettled` (L210-228); `runGoLive` cutover + `config_declared` attach-via-deploy (L448-524).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `config_sync_smoke` requires `durability_model`, `workers_dev_post_go_live`, `smoke_target`, `observed_at`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — go-live invariants (L187-203), subroutine map.
- `.claude/skills/dev-cf-workers-setup/SKILL.md` — guarded-smoke refuses `go_live` (L60, L81).
- `.claude/docs/reference-index.md` — deploy/setup responsibilities; greenfield go-live framing.

## Findings

- **Gate is unsatisfiable by the toolchain.** `assertConfigSyncSmokeSettled` only *reads* `config.go_live.config_sync_smoke` and halts `CONFIG_SYNC_SMOKE_REQUIRED` when absent or when `durability_model`/`workers_dev_post_go_live` mismatch. No skill writes that block; setup's guarded-smoke explicitly refuses `go_live`. Confirmed.
- **Gate is a precondition, so the producer must be an earlier observation.** The gate runs before any mutation; go-live cannot gate on evidence derived from its own post-mutation liveness. The natural producer is bring-up's workers.dev liveness (which already yields `smoke_target` + `observed_at`-shaped facts), or a go-live inline re-observation taken before the gate. (Fork — see Decision Framing.)
- **Preflight reads DNS but does not act on conflict.** `runGoLive` builds `dnsPreview` per custom domain and halts `DNS_CUTOVER_BLOCKED` only on an *unexpected record type*; apex A/AAAA/CNAME records of an existing site pass straight through as `attach_worker_custom_domain`, and the platform later rejects the attach ("already has externally managed DNS records"). There is no greenfield-vs-occupied classification and no planned record swap. Confirmed.
- **Non-atomicity is `config_declared`-specific.** In `config_declared`, `runGoLive` writes the go-live `wrangler.jsonc` (routes added, preview disabled) and then `wrangler deploy` performs the attach; a rejected deploy (`WRANGLER_DEPLOY_FAILED`) leaves the config mutated with no rollback → new deployment stranded. The `api_preserved` model attaches via REST *before* config mutation, so it does not strand. Confirmed.
- **The fix surface is one shared skill for websites.** Website blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`) all route deploy through `dev-cf-workers-deploy`; fixing it fixes every website blueprint's go-live. Confirmed in `local-business-website.md` (prep/bring_up/go_live → dev-cf-workers-deploy).

## Decision Framing

Operator grill (2026-06-22) resolved forks 1-4 and the snapshot location/lifecycle. Fork 5 remains for the consultant debate.

1. **Pages deploy disposition — RESOLVED: keep, exclude from this issue.** `dev-cf-pages-deploy` is still the live deploy path for the PBN satellite-network and client-pitch blueprints (plus teardown + hook tests); only website blueprints moved to Workers. Deleting it now would break PBN + pitch. Any future removal is a separate migration-then-delete issue.
2. **Issue shape — RESOLVED: single coherent issue.** Facets 1 and 3 share `deploy-core.ts` (not files-disjoint) and the occupied-zone acceptance couples preflight + atomicity (not acceptance-independent), so the series qualification bar fails. Plan as ordered workstreams.
3. **Durability-model coverage — RESOLVED: both models, uniform contract.** Preflight + safe-cutover holds for `config_declared` and `api_preserved`; `api_preserved` gets occupied-zone preflight too even though it cannot strand.
4. **Preflight destructive authority — RESOLVED: framework deletes after confirm.** Snapshot first; on explicit operator confirmation the framework deletes only the conflicting apex web records via CF API, preserving mail/verification/delegation/subdomain.
   - **Snapshot location — RESOLVED:** new `workers-go-live-precutover-snapshot.json` artifact in the deploy evidence dir, registered in `scripts/libraries/paths.ts`, written via `writeJsonAtomic` + a new schema, secret-free, BEFORE any mutation.
   - **Snapshot lifecycle — RESOLVED:** durable audit evidence, retained alongside the other `workers-*.json` evidence (operator chose durable over the original "temporarily" wording).
5. **`config_sync_smoke` producer ownership — OPEN (consultant-level).** Bring-up emits it from its liveness, or go-live re-observes inline before the gate. Left to the planning consultant debate; lean bring-up, since the gate is a precondition checked before any go-live mutation.

## Detailed Checklist

### Workstream A — Self-sufficient gate evidence
- [ ] Decide producer (bring-up vs go-live inline) per Decision Framing fork 5.
- [ ] Emit a schema-valid `config_sync_smoke` block (`durability_model`, `workers_dev_post_go_live`, `smoke_target`, `observed_at`) from real liveness, matching the project's settled `durability_model` and `workers_dev_post_go_live`.
- [ ] Remove the implicit expectation that a human/test fixture authors the block; keep `assertConfigSyncSmokeSettled` as the reader/validator.
- [ ] Verify: a greenfield go-live completes with no hand-authored evidence.

### Workstream B — Existing-site preflight + snapshot
- [ ] Add a preflight stage (extend `connectors/zone-resolve` / `validation/dns-cutover-preview`) that classifies the zone greenfield vs occupied.
- [ ] Register `workers-go-live-precutover-snapshot.json` in `scripts/libraries/paths.ts` and add a schema for it.
- [ ] Write the zone-record snapshot (secret-free) via `writeJsonAtomic` to the deploy evidence dir BEFORE any mutation; retain it as durable audit evidence.
- [ ] Identify exactly the conflicting apex web records; preserve mail/verification/delegation/subdomain records.
- [ ] Present an operator-confirmed cutover plan surfacing the "replaces a live site" implication.
- [ ] On explicit confirmation, the framework deletes only the conflicting apex web records via CF API (no silent deletion; nothing deleted without confirmation).
- [ ] Verify: occupied-zone go-live snapshots, detects the conflict before mutating, and deletes records only after explicit confirmation; non-web records preserved.

### Workstream C — Atomic cutover + rollback (both durability models)
- [ ] `config_declared`: gate the destructive `wrangler.jsonc` mutation + deploy on a bindable domain, or roll back the config mutation and redeploy on attach failure.
- [ ] `api_preserved`: apply the same occupied-zone preflight + confirmation; keep its REST-first attach non-stranding.
- [ ] Guarantee a serving hostname (preview retained or restored) whenever attach is rejected, using the pre-cutover snapshot as the rollback reference.
- [ ] Verify: a rejected attach leaves a working serving hostname and the snapshot-based rollback reference, no manual revert, for both models.

### Workstream D — Contract + docs
- [ ] Update `dev-cf-workers-deploy/SKILL.md` invariants to describe the occupied-zone path and atomic ordering.
- [ ] Update `.claude/docs/reference-index.md` go-live framing (currently greenfield-only).
- [ ] Resolve the setup↔deploy division-of-labor wording for gate-evidence production.

## Acceptance Criteria

- A go-live against an empty zone completes without hand-authored gate evidence; `config_sync_smoke` is produced automatically from real liveness.
- A go-live against an occupied zone writes the durable `workers-go-live-precutover-snapshot.json` before mutating, detects the conflict, and proceeds only after explicit operator confirmation — then the framework deletes only the conflicting apex web records via CF API, preserving all non-web records.
- A go-live whose attach is rejected leaves the new deployment with a working serving hostname and a snapshot-based rollback reference, for both `config_declared` and `api_preserved`; no manual config revert.
- The behavior holds for every blueprint with a `dev-cf-workers-deploy` go-live phase, not just the originating project.

## Done Means

The Workers go-live cutover is self-sufficient (gate satisfiable from real liveness), preflight-guarded (occupied zones detected, snapshotted, operator-confirmed, non-web records preserved), and atomic (a rejected attach never strands the new deployment), with SKILL.md and the reference index describing that contract.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-setup/SKILL.md`
- `.claude/docs/reference-index.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/skills/dev-create-pitch/SKILL.md`
- `issues/config.yaml`

## Doc/Code Tensions

- **Seed claim "no preflight that detects pre-existing records" vs. live code:** `runGoLive` *does* read DNS (`dnsPreview`) and `validation/dns-cutover-preview` requires confirmation, but the check only rejects unexpected *record types*; conflicting apex A/AAAA/CNAME records pass through and fail at the platform attach. The real gap is classification + record-swap planning, not the absence of any DNS read. Sharpened in Findings.
- **Operator premise "everything moved to Workers, delete Pages" vs. live code (RESOLVED):** Only the website blueprints route through `dev-cf-workers-deploy`. `dev-cf-pages-deploy` is still referenced by `.claude/workspaces/seo/blueprints/satellite-network.md` (`per-site-deploy`), `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` via `dev-create-pitch`, `admin-pbn-network-teardown`, `.claude/docs/reference-index.md`, `package.json`, and hook tests. No recent commit migrates them. Operator confirmed the premise was wrong and excluded Pages from this issue (grill fork 1).
- **Operator "temporarily saved" snapshot vs. chosen lifecycle:** the operator first described the snapshot as "temporarily saved" but then selected durable audit retention. Resolved to durable: `workers-go-live-precutover-snapshot.json` is kept alongside the other `workers-*.json` evidence rather than pruned after a clean cutover.
- **Reference-index greenfield framing vs. live behavior:** the index frames go-live as simply "attaches custom domains after operator confirmation," with no occupied-zone path and no mention of the non-atomic `config_declared` ordering. Diverged; Workstream D updates it.

## Addendum Log

- 2026-06-22 — Imported from seed `issues/open/go-live-cutover.md`; grounded against deploy-core.ts, schema, both SKILL.md files, reference-index, and website/seo/pitch blueprints. Recorded Pages-disposition tension and routed five forks to the operator planning grill.
- 2026-06-22 — Planning grill resolved: Pages excluded (still backs PBN + pitch); single issue; both durability models; framework deletes conflicting apex records after confirm; pre-cutover snapshot persisted as durable `workers-go-live-precutover-snapshot.json` via paths.ts + atomic write. Fork 5 (`config_sync_smoke` producer) left to the consultant debate.
