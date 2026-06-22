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
- Two typed CF REST primitives added to `createCfRestClient` — a DNS-record delete and a DNS-record create/restore — since the client today has neither (`cf-rest.ts`).
- A transactional attach path (both durability models): render-don't-commit for `config_declared`, plus framework-owned snapshot-driven DNS restore on failure, with a guaranteed serving hostname.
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

Operator grill (2026-06-22) resolved forks 1-4 and the snapshot location/lifecycle. Fork 5 and the `config_declared` atomicity shape were routed to the consultant debate; both are now resolved by the synthesis below. No open fork remains.

1. **Pages deploy disposition — RESOLVED: keep, exclude from this issue.** `dev-cf-pages-deploy` is still the live deploy path for the PBN satellite-network and client-pitch blueprints (plus teardown + hook tests); only website blueprints moved to Workers. Deleting it now would break PBN + pitch. Any future removal is a separate migration-then-delete issue.
2. **Issue shape — RESOLVED: single coherent issue.** Facets 1 and 3 share `deploy-core.ts` (not files-disjoint) and the occupied-zone acceptance couples preflight + atomicity (not acceptance-independent), so the series qualification bar fails. Plan as ordered workstreams.
3. **Durability-model coverage — RESOLVED: both models, uniform contract.** Preflight + safe-cutover holds for `config_declared` and `api_preserved`; `api_preserved` gets occupied-zone preflight too even though it cannot strand.
4. **Preflight destructive authority — RESOLVED: framework deletes after confirm.** Snapshot first; on explicit operator confirmation the framework deletes only the conflicting apex web records via CF API, preserving mail/verification/delegation/subdomain.
   - **Snapshot location — RESOLVED:** new `workers-go-live-precutover-snapshot.json` artifact in the deploy evidence dir, registered in `scripts/libraries/paths.ts`, written via `writeJsonAtomic` + a new schema, secret-free, BEFORE any mutation.
   - **Snapshot lifecycle — RESOLVED:** durable audit evidence, retained alongside the other `workers-*.json` evidence (operator chose durable over the original "temporarily" wording).
5. **`config_sync_smoke` producer ownership — RESOLVED (synthesis): bring-up owns the producer.** Both consultants converged on bring-up. The gate `assertConfigSyncSmokeSettled` is a precondition checked first in `runGoLive` (`deploy-core.ts` L455), before any DNS read, attach, config mutation, or readiness probe; go-live cannot satisfy a precondition from its own post-mutation liveness without blurring the `CONFIG_SYNC_SMOKE_REQUIRED` boundary. Bring-up already runs genuine workers.dev liveness (`checkLiveness`, `deploy-core.ts` L241-278) yielding the exact `smoke_target` + `observed_at` facts the schema requires. Go-live inline re-observation is permitted only as a **bounded revalidation** of already-recorded evidence, never as the primary producer.
6. **`config_declared` atomicity shape — RESOLVED (synthesis): render-don't-commit + framework-owned DNS rollback.** Both consultants converged across two rebuttal rounds. Prevent the local-config stranding root cause by rendering the go-live Wrangler config for the deploy *attempt* and persisting the durable `wrangler.jsonc` only after the attach deploy succeeds; and, separately, give every destructive DNS mutation a **framework-owned** rollback. Operator-driven DNS restore is rejected as insufficient (it is audit evidence, not atomic cutover). Codex's "order the attach before any destructive mutation" escape hatch is infeasible: a conflicting apex record is exactly what makes Cloudflare reject the attach (`attachCustomDomain` POST `/workers/domains`, `cf-rest.ts` L226-246; `config_declared` attach is `wrangler deploy`, `deploy-core.ts` L483), so clear-then-attach is forced and framework-owned auto-restore is the sole, mandatory safety net.

## Judge Synthesis

Both consultants independently converged on the whole issue shape, then closed their two remaining differences across one operator-requested extra rebuttal round. Judged on host-codebase fit and the six review lenses, neither residual difference is a real fork; both resolve cleanly on the evidence.

- **Issue shape, surface, and the reshape principle (agreed).** One ordered repair to `dev-cf-workers-deploy`, not a series and not a parallel skill. Every facet extends an existing primitive: the gate stays a reader/validator and gains a *producer*; the cutover *reshapes* the existing `dnsPreview` read into classify → snapshot → plan → delete rather than adding a second reader; the snapshot is one more `writeJsonAtomic` artifact in the `paths.ts` registry. Pages stays untouched. This is the host-codebase grain (a `validation/preflight` lane and the `validation/dns-cutover-preview` / `connectors/zone-resolve` subroutine names already exist), so the DRY and Systems lenses both favor reshape over bolt-on.

- **Fork 5 — `config_sync_smoke` producer (resolved to bring-up).** A precondition cannot be sourced from the liveness of the mutation it guards. Bring-up's `checkLiveness` already produces the schema-required facts. Go-live inline re-observation is admitted only as bounded revalidation. The Intent and Security lenses both favor this: it keeps `CONFIG_SYNC_SMOKE_REQUIRED` a meaningful boundary and assigns evidence production to the phase that legitimately observes it.

- **`config_declared` atomicity (resolved to render-don't-commit + framework-owned DNS rollback).** This was the one genuine disagreement, and the rebuttal rounds collapsed it. Prevention beats recovery for the local config (don't persist `wrangler.jsonc` until the attach succeeds — lower complexity *and* removes the stranding root cause). For the destructive DNS side, prevention is not available: the occupied apex record is precisely what blocks the attach, so it must be cleared first, which means a post-deletion attach failure mutates the zone. That mutation requires a framework-owned restore from the snapshot inside the same catch path — the current catch only writes failure evidence and rethrows (`deploy-core.ts` L519-523), so a mutation-aware recovery branch is new work. Operator-driven restore is rejected. The QA and Systems lenses drove this: a destructive action without an automatic inverse is not atomic.

- **Deletion predicate (resolved to shape-based, minus already-correct).** Select for deletion only exact-host apex `A`/`AAAA`/`CNAME` from the authoritative zone read; preserve every other name/type by construction (rejecting resolver-inference as fragile). Exclude any record already identical to the worker's managed custom-domain record so that re-runs and rollback-retries stay idempotent and never reopen a propagation gap.

- **CF REST capability gap (grounded contract requirement).** Confirmed against `cf-rest.ts`: the client has `attachCustomDomain` but **no record-delete and no record-create/restore** primitive (L7-18, L226). The framework-owned cutover therefore requires *both* a typed delete and a typed create/restore added to `createCfRestClient`, reusing its transport, halt mapping, redaction, dry-run shaping, and retry behavior. This is a necessary capability addition, not a new abstraction.

- **Snapshot fidelity vs. read shape (grounded contract requirement).** Confirmed against `cf-rest.ts` L188-197: `dnsRecords` returns `{id, name, type, content, proxied}` and **omits `ttl`**. Exact restoration of deleted records needs every field the create call requires, so the snapshot can only durably restore what is captured. The implementation must either extend the zone read to include `ttl` or have the restore recreate records with Cloudflare's default `ttl` (auto) — recorded as an implementation-level open item, not a planning fork.

## Decision

Implement as one ordered set of workstreams inside `dev-cf-workers-deploy`:

1. **Workstream A:** bring-up produces a schema-valid `config_sync_smoke` block after successful non-dry-run workers.dev liveness, written through the existing schema-checked config path; `assertConfigSyncSmokeSettled` stays reader/validator only; the normal prep+bring-up path must produce the block with no hand-authored fixture.
2. **Workstream B:** reshape the go-live DNS preview into greenfield-vs-occupied classification; write the durable secret-free `workers-go-live-precutover-snapshot.json` before any mutation; select conflicting apex web records by shape (exact-host apex `A`/`AAAA`/`CNAME`, minus any already identical to the worker's managed record); present an operator-confirmed plan listing exact deletions and preserved records; on explicit confirmation delete via a new typed CF REST delete.
3. **Workstream C:** make `config_declared` non-stranding via render-don't-commit (persist `wrangler.jsonc` only after attach success); give every framework-performed destructive DNS mutation a framework-owned rollback — on a post-deletion attach failure, restore the exact deleted records from the snapshot via a new typed CF REST create/restore inside the same catch, before writing terminal failure evidence and rethrowing; hold `api_preserved` to the same preflight + snapshot contract.
4. **Workstream D:** update `dev-cf-workers-deploy/SKILL.md` invariants and `.claude/docs/reference-index.md` to describe the self-sufficient, occupied-zone, atomic contract.

The plan is internally consistent and fully grounded; it is ready to approve for implementation planning. No user decision is outstanding.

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
- [ ] Snapshot every field the restore create call needs to recreate the exact record. `dnsRecords` returns `{id, name, type, content, proxied}` only (`cf-rest.ts` L188-197); decide per the snapshot-fidelity open item whether to extend the read to include `ttl` or restore with Cloudflare default `ttl` (auto).
- [ ] Select conflicting records by shape: only exact-host apex `A`/`AAAA`/`CNAME` from the authoritative zone read; preserve every other name/type (mail/verification/delegation/subdomain) by construction.
- [ ] Exclude from deletion any record already identical to the worker's managed custom-domain record so re-runs and rollback-retries stay idempotent.
- [ ] Present an operator-confirmed cutover plan surfacing the "replaces a live site" implication and listing exact per-record deletions vs preserved records.
- [ ] Add a typed CF DNS-record **delete** to `createCfRestClient` (reuse its transport, halt mapping, redaction, dry-run shaping, retry); delete only after explicit confirmation (no silent deletion).
- [ ] Verify: occupied-zone go-live snapshots, detects the conflict before mutating, and deletes records only after explicit confirmation; non-web records preserved.

### Workstream C — Atomic cutover + rollback (both durability models)
- [ ] `config_declared`: render the go-live `wrangler.jsonc` for the deploy attempt and persist the durable project config file only after the attach deploy succeeds (render-don't-commit); do not durably overwrite the preview-safe config first.
- [ ] Add a typed CF DNS-record **create/restore** to `createCfRestClient` (same transport/halt/redaction/dry-run/retry as the delete).
- [ ] Framework-owned DNS rollback: on a post-deletion attach failure (`WRANGLER_DEPLOY_FAILED` or `CF_CUSTOM_DOMAIN_FAILED`), restore the exact deleted records from `workers-go-live-precutover-snapshot.json` inside the same catch, before writing terminal failure evidence and rethrowing. (Today the catch only writes evidence and rethrows — `deploy-core.ts` L519-523 — so this recovery branch is new.)
- [ ] `api_preserved`: apply the same occupied-zone preflight + confirmation + snapshot + framework-owned restore; keep its REST-first attach non-stranding.
- [ ] Guarantee a serving hostname (preview retained or restored) whenever attach is rejected.
- [ ] Verify: a rejected attach restores the deleted apex records and leaves a working serving hostname with no operator hand-repair, for both models; add a regression that forces failure *after* DNS deletion but *before* a proven serving route.

### Workstream D — Contract + docs
- [ ] Update `dev-cf-workers-deploy/SKILL.md` invariants to describe the occupied-zone path and atomic ordering.
- [ ] Update `.claude/docs/reference-index.md` go-live framing (currently greenfield-only).
- [ ] Resolve the setup↔deploy division-of-labor wording for gate-evidence production.

## Acceptance Criteria

- A go-live against an empty zone completes without hand-authored gate evidence; `config_sync_smoke` is produced automatically from real liveness.
- A go-live against an occupied zone writes the durable `workers-go-live-precutover-snapshot.json` before mutating, detects the conflict, and proceeds only after explicit operator confirmation — then the framework deletes only the conflicting apex web records via CF API, preserving all non-web records.
- A go-live whose attach is rejected leaves the new deployment with a working serving hostname and, when apex records were already deleted, the framework itself restores those exact records from the snapshot before the halt — for both `config_declared` and `api_preserved`; no manual config revert and no manual DNS restore.
- The behavior holds for every blueprint with a `dev-cf-workers-deploy` go-live phase, not just the originating project.

## Done Means

The Workers go-live cutover is self-sufficient (gate satisfiable from real liveness), preflight-guarded (occupied zones detected, snapshotted, operator-confirmed, non-web records preserved), and atomic (a rejected attach never strands the new deployment), with SKILL.md and the reference index describing that contract.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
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
- **CF REST client has no DNS mutation primitive (confirmed):** `cf-rest.ts` exposes `dnsRecords` (read) and `attachCustomDomain` but no record delete and no record create/restore (L7-18, L188-197, L226). The framework-owned cutover and rollback both require new typed primitives added to `createCfRestClient`; Claude's independent position implied a delete already existed and is corrected here.
- **`dnsRecords` read omits `ttl` (confirmed):** the read returns `{id, name, type, content, proxied}` (`cf-rest.ts` L188-197). Exact restoration needs every field the create call requires, so the snapshot can only restore what is captured. Open implementation item: extend the read to include `ttl`, or restore with Cloudflare default `ttl` (auto). Not a planning fork.

## Addendum Log

- 2026-06-22 — Imported from seed `issues/open/go-live-cutover.md`; grounded against deploy-core.ts, schema, both SKILL.md files, reference-index, and website/seo/pitch blueprints. Recorded Pages-disposition tension and routed five forks to the operator planning grill.
- 2026-06-22 — Planning grill resolved: Pages excluded (still backs PBN + pitch); single issue; both durability models; framework deletes conflicting apex records after confirm; pre-cutover snapshot persisted as durable `workers-go-live-precutover-snapshot.json` via paths.ts + atomic write. Fork 5 (`config_sync_smoke` producer) left to the consultant debate.
- 2026-06-22 — Planning synthesis: judged both independent positions plus both rebuttal rounds. Fork 5 resolved to bring-up-owned producer (go-live inline only as bounded revalidation); `config_declared` atomicity resolved to render-don't-commit + framework-owned snapshot-driven DNS restore (operator-restore rejected; attach-before-delete proven infeasible). Deletion predicate locked to shape-based exact-host apex A/AAAA/CNAME minus already-correct. Added required CF REST typed delete + create/restore primitives and the `ttl`-fidelity open item, grounded against `cf-rest.ts`. No planning fork remains; plan ready to approve.
