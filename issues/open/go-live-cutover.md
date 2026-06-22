# Seeded Issue

## User Intent Snapshot

The operator repeatedly launches local-business websites that **replace an existing live site** already serving on the target domain. The desired process is a guided, safe, push-button go-live: the framework should expect the domain to already host something, plan the cutover, and never strand the new deployment. Instead, the `dev-cf-workers-deploy` go-live flow assumes a greenfield domain, gates on safety evidence nothing can produce, and leaves the new site with no public hostname when the (common) existing-site case is hit. The operator wants this to be a first-class, repeatable flow across every blueprint that has a deploy/go-live phase.

## Observed Symptom

Running the `go_live` deploy action against a domain that already hosts a live site fails in three compounding ways:

1. **The cutover halts at a safety gate that nothing satisfies.** `go_live` requires a `config_sync_smoke` evidence block in the project deploy config before any external mutation. No skill in the toolchain writes that block — the deploy gate only reads it, and the setup peer explicitly refuses go-live. Every go-live therefore halts with `CONFIG_SYNC_SMOKE_REQUIRED` until a human hand-authors the evidence.

2. **The cutover blindly attempts the custom-domain attach and is rejected by the platform.** When the target zone already has externally-managed apex records (the previous live site), the hosting platform refuses the attach (`already has externally managed DNS records … delete them first`). The flow has no pre-flight that detects pre-existing records, recognizes the "replacing an existing site" scenario, or plans the record swap.

3. **The failed attach strands the new deployment with no serving hostname.** In the config-declared durability model, the flow writes the custom-domain routes and disables the preview hostname in the worker config, then deploys — and that same deploy is what performs the attach. When the attach is rejected, the worker is left with the preview hostname disabled and no custom domain bound. The brand-new site has **no public URL at all** (preview returns 404). Recovery required manually reverting the worker config and redeploying.

The previous live site was never touched (its records still served throughout), but the new deployment was the casualty.

## Expected Behavior

Go-live should treat "replace an existing live site on the target domain" as the expected path, not an unhandled edge case:

- **Self-sufficient safety gate.** The `config_sync_smoke` evidence the gate demands should be produced automatically from the genuine bring-up liveness the flow already performs — not hand-authored. A safety gate must be satisfiable through the normal flow.
- **Preflight-aware cutover.** Before mutating anything, go-live should inspect the target zone, detect conflicting apex records, snapshot them for rollback, and surface a planned, operator-confirmed cutover that removes only the conflicting apex web records while preserving mail, verification, delegation, and subdomain records.
- **Atomic cutover.** The destructive config mutation (route declaration + preview-hostname disable) and its deploy must not run unless the attach can succeed; on any attach failure the flow must roll back to a serving deployment. A failed cutover must never leave the new site with no reachable hostname.

## Violated Intent

The deploy skill advertises a separate, operator-confirmed go-live that safely attaches the production domain after a deliberate touchpoint. That promise is broken in three ways: it gates on evidence its own toolchain cannot generate, it assumes a greenfield domain and fails ungracefully against a populated zone, and it performs a non-atomic mutation that sacrifices the new deployment's reachability when the attach is rejected. The result is the opposite of "guided and safe": an expert operator had to hand-author gate evidence, diagnose a platform rejection, and manually restore a stranded deployment.

## Why This Is Systemic

This is a defect in shared framework contracts, not in one project's configuration:

- The unsatisfiable gate, the greenfield assumption, and the non-atomic attach all live in the **deploy skill's go-live behavior and its setup peer's division of labor** — surfaces reused by every website blueprint.
- The "replace an existing live site" scenario is the operator's **common case**, so the gap recurs on every launch, not just this one.
- The fix must propagate across **all blueprints that include a deploy/go-live phase**; remediating a single project's deploy config would leave the contract broken for the next launch.

## Broken Systemic Contract

The go-live cutover is contracted to be a **self-sufficient, preflight-guarded, atomic transition** that safely points a production domain at a verified new deployment. In practice it is none of those:

- **Not self-sufficient** — it requires safety evidence (`config_sync_smoke`) that no producer in the toolchain emits.
- **Not preflight-guarded** — it assumes an empty/parked zone and discovers the conflicting existing site only by failing mid-attach at the platform boundary.
- **Not atomic** — it applies the destructive worker-config mutation and deploy before the attach is known to succeed, with no rollback, stranding the new deployment without a hostname on failure.

## Scope Of The Problem

In scope (systemic):

- The go-live action's gate-evidence sourcing (auto-produce `config_sync_smoke` from real bring-up liveness).
- A go-live preflight that inspects the target zone, detects conflicting apex records, snapshots them, and plans an operator-confirmed record swap that preserves non-web records.
- Transactional ordering / rollback in the config-declared attach path so a rejected attach never strands the deployment.
- The setup↔deploy division of labor for who produces config-sync-smoke evidence.

Out of scope (incidental, local):

- The specific project's deploy config, the one-off manual worker-config revert, and the specific zone/records involved this session. These are evidence of the systemic failure, not the work.

## Recommended Direction

Treat the three facets as one coherent "safe cutover" contract, separable into independently reviewable work:

1. **Auto-produce the safety gate.** Have the go-live flow (or bring-up) emit the `config_sync_smoke` evidence from the genuine liveness observation it already collects, matching the durability model and preview-hostname policy, so the gate is satisfied through the normal flow. Decide explicitly whether bring-up or go-live owns the write, and remove the implicit expectation that a human or test fixture authors it.

2. **Add an existing-site preflight.** Before any mutation, inspect the target zone; classify it as greenfield vs. occupied; on an occupied zone, snapshot the records, identify exactly the conflicting apex web records, and present an operator-confirmed cutover plan that removes only those (explicitly preserving mail/verification/delegation/subdomain records). Surface the "this replaces a live site" implication as a deliberate, authorized step.

3. **Make the attach transactional.** Reorder so the destructive config mutation + deploy is gated on a bindable domain, or roll back the worker-config mutation and redeploy on attach failure, guaranteeing the new deployment always retains a serving hostname. Record the pre-cutover state as the rollback reference.

These three are largely disjoint (gate-producer, preflight-detection, attach-atomicity) and could be planned as parallel leaves with a final integration pass; `consult-issue` can decide the split during planning.

## Acceptance Criteria

- A go-live run against an empty zone completes without any hand-authored gate evidence; `config_sync_smoke` is produced automatically from real liveness.
- A go-live run against a zone that already hosts a live site detects the conflict before mutating, snapshots the records, and proceeds only after explicit operator confirmation of the record swap — preserving all non-web records.
- A go-live whose attach is rejected leaves the new deployment with a working serving hostname (no stranded, hostname-less worker) and a recorded rollback reference; no manual config revert is needed.
- The behavior holds for any blueprint with a deploy/go-live phase, not just the originating project.

## Constraints And Exclusions

- Destructive zone mutations (removing existing production records) remain operator-authorized; the framework plans, snapshots, and executes only on explicit confirmation — it must not silently delete records on its own initiative.
- Never write account identifiers or API/token secrets into config, logs, handoffs, or evidence; the preflight snapshot and rollback reference must stay secret-free.
- This seed excludes the separate analytics-ID wiring gap already captured in `issues/open/analytics-id-provisioning.md`; do not fold that work in here.
- This is a diagnosis-plus-direction seed; full planning belongs to `consult-issue`.

## Sanitized Evidence Summary

During a production go-live that was meant to replace an existing live site on the target domain, the deploy skill's cutover (1) halted at a safety gate (`config_sync_smoke`) that no skill in the toolchain produces, requiring hand-authored evidence; (2) attempted the custom-domain attach with no preflight and was rejected by the hosting platform because the zone already held the previous site's apex records; and (3) in the config-declared model, had already written the route declaration and disabled the preview hostname before the attach deploy, so the rejection left the new deployment with no reachable hostname and required manual config rollback. The previous live site was unaffected; the new deployment was stranded. The pattern recurs on every launch that replaces an existing site.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (go-live gate `assertConfigSyncSmokeSettled`; config-declared attach deploy at `connectors/custom-domain-attach`)
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`config_sync_smoke` evidence shape)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (go-live variant inputs + invariants)
- `.claude/skills/dev-cf-workers-setup/SKILL.md` (guarded-smoke refuses go-live)
- `.claude/docs/reference-index.md` (deploy + setup skill responsibilities; setup "refuses setup-driven go_live cutover")
- `issues/config.yaml` (grounding configuration)

## Doc/Code Tensions

- The deploy skill documents a safe, operator-confirmed go-live that "attaches custom domains after operator confirmation," and the setup skill is documented as the place disposable smokes are generated — yet setup explicitly refuses go-live and no surface produces the `config_sync_smoke` evidence the go-live gate requires. The advertised "guided go-live" contract is not honored by any live producer of that evidence.
- The reference index frames go-live as simply "attaches custom domains after operator confirmation," with no mention of an existing-site/occupied-zone path or of the non-atomic config-declared mutation ordering; the live behavior diverges from this greenfield framing.
