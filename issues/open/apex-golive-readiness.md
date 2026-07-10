# Seeded Framework Issue

## User Intent Snapshot

Upstream three go-live defects, found and fixed inside a consumer project during a real production cutover, into the `tamdoma-framework` repo so the `dev-cf-workers-deploy` skill's `go_live` action works for apex custom domains out of the box — and so the consumer-side fix is not silently overwritten by the next upstream-preferred framework merge.

## Observed Symptom

A `deploy_action: go_live` handoff for a static-assets Worker with apex custom domains (`example.com` + `www.example.com`) fails three independent ways before reaching a healthy cutover:

1. **Evidence/snapshot schema rejection.** The Cloudflare DNS API returns records carrying extra fields (`meta`, `created_on`, proxy metadata, …). The go-live lane passes these raw records into its secret-free evidence and pre-cutover snapshot artifacts, whose schemas validate the `DnsRecord` contract shape strictly — validation fails on records the framework itself fetched.
2. **Temp wrangler config resolves assets from the wrong directory.** Under the `config_declared` durability model, the go-live lane writes its temporary cutover wrangler config into the evidence directory with a `.tmp` suffix. Wrangler resolves `assets.directory` relative to the config file's location and infers config format from the file extension, so the deploy either cannot find the built `dist/` assets or cannot parse the config at all.
3. **Cloudflare's own placeholder records read as "DNS not converged".** When a custom domain is attached, Cloudflare provisions origin-less placeholder records (`100::` AAAA, `192.0.2.1` A). The cutover planner treats these as records to delete/replace, and the authoritative-DNS readiness check plus CNAME-based resolver-convergence proof never match the expected Worker target — readiness classification reports `dns_convergence_pending` forever on a domain that is already live at the edge.

## Expected Behavior

A `go_live` handoff for an apex custom domain completes end-to-end: raw provider records are normalized to the framework's `DnsRecord` contract before schema-checked evidence writes; the temporary cutover wrangler config is written where wrangler's own resolution rules require it (project root, `.jsonc` extension) and cleaned up afterwards; and Cloudflare's origin-less placeholder records are classified as already-correct, with TLS SNI and route HTTP checks carrying the live-edge proof instead of an impossible CNAME resolver-convergence requirement.

## Violated Framework Intent

The deploy skill promises explicit, deterministic `deploy_action: prep | bring_up | go_live` automation with schema-checked, secret-free evidence artifacts and typed HALT codes (deploy-handoff schema; pre-cutover snapshot schema; the pure custom-domain readiness classifier). For apex custom domains the promise breaks in the framework's own connectors and classifier: the skill fetches data it then cannot persist, invokes wrangler in a way wrangler documents as unsupported, and demands convergence evidence that Cloudflare's custom-domain model makes unobtainable.

## Why This Is Framework-Owned

All three defects and all three fixes live entirely inside the skill's own scripts — the deploy core (cutover planner, temp-config write), the Cloudflare REST connector (record shaping), and the readiness-classifier library (placeholder-target handling). No consumer-app internals are needed to reproduce or to fix: any consumer running `go_live` against an apex custom domain hits the same three walls. The consumer project that exposed the bug required zero local cleanup.

## Broken Systemic Contract

Three contract seams inside one skill:

1. **Connector → evidence seam:** the Cloudflare REST connector returns provider-shaped records, but every downstream evidence/snapshot writer validates the framework's `DnsRecord` shape. The trimming responsibility was unassigned.
2. **Skill → external-tool seam:** the go-live lane's temp-config placement contradicts wrangler's documented config-relative `assets.directory` resolution and extension-based format inference.
3. **Classifier evidence model:** the readiness classifier's convergence proof assumes a CNAME-target world; Cloudflare custom domains are placeholder-backed and origin-less, so the classifier needs a placeholder-aware branch where SNI + route evidence substitute for resolver convergence.

## Scope Of The Framework Problem

Any consumer using `dev-cf-workers-deploy` `go_live` with apex custom domains under the `config_declared` durability model — i.e., the skill's primary production cutover path for websites. Subdomain-only and workers.dev deployments do not hit defects 1 and 3 but still hit defect 2 whenever the temp config is used.

## Recommended Direction

Port the three fixes as one change to the skill:

- Trim raw Cloudflare DNS records to the `DnsRecord` contract shape at the REST-connector boundary, so every downstream evidence/snapshot write validates.
- Write the temporary go-live wrangler config into the handoff's `project_root` with a `.jsonc` extension; remove it (`force`) after the deploy invocation.
- Introduce a placeholder-target predicate (`100::`, `192.0.2.1`) in the readiness library; treat placeholder-backed records as already-correct in the cutover planner and the authoritative-DNS check, and skip CNAME resolver-convergence for placeholder-backed apex domains (SNI + route checks remain mandatory).

A working reference implementation exists as a consumer-side commit touching exactly these three scripts, with the skill's full test suite green (60/60). Reconcile against the framework's in-flight go-live-cutover work on the same files rather than cherry-picking blind.

## Acceptance Criteria

- A `go_live` handoff for an apex custom domain completes with schema-valid evidence and pre-cutover snapshot artifacts when the zone contains Cloudflare-provisioned placeholder records.
- The temporary cutover wrangler config is written to the project root with a `.jsonc` extension, consumed by wrangler successfully, and absent after the run.
- Readiness classification for a placeholder-backed apex domain reaches a live verdict from SNI + route evidence without requiring CNAME resolver convergence; non-placeholder domains keep the existing convergence requirement.
- No HALT-code regressions: stale-resolver and genuine convergence-pending verdicts still fire for non-placeholder targets.
- Skill test suite passes, extended with cases for placeholder-backed apex records and temp-config placement.

## Constraints And Exclusions

- Consumer-app remediation is out of scope; the consumer project needed none.
- Do not weaken readiness checks for non-placeholder (CNAME-target) domains.
- The framework repo has parallel recent changes to the same deploy scripts (go-live-cutover work); merging must reconcile with those, not overwrite them.
- Secret-handling rules unchanged: evidence artifacts stay secret-free; account credentials remain env-var-name references.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (cutover planner, go-live lane, temp-config write)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (Cloudflare REST connector)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (readiness classifier)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json`

### Documentation

- `.claude/docs/reference-index.md` (deploy-skill surface map; readiness-classifier and snapshot-schema contract descriptions)
- `.claude/docs/framework-overview.md` (execution hierarchy; handoff vocabulary)
- `.claude/docs/architecture.md` (integration/connector contract model)

### Workflow

- `.claude/workflow/orchestrator.md` (activation check)

### Principles

- None consulted.

### Root Artifacts

- None.

## Doc/Code Tensions

- `reference-index.md` describes `precutover-snapshot.schema.json` as "preserving exact deleted apex web records" — but the live go-live lane cannot persist the *exact* records Cloudflare returns: raw provider records fail the schema's `DnsRecord` shape. Either the doc's "exact" claim or the schema/trimming boundary must give; the recommended direction resolves it by defining trimming-at-the-connector as the contract (records are exact in identity/content, normalized in shape).
- `reference-index.md` calls `domain-readiness.ts` a "pure custom-domain readiness classifier" covering DNS, resolver, TLS SNI/SAN, route HTTP, and certificate-pack evidence — the doc implies the classifier models Cloudflare custom domains, yet the live surface had no model for Cloudflare's own placeholder-backed custom-domain records, the platform's default state after attach.

## Sanitized Evidence Summary

During a production `go_live` cutover for an apex custom domain, the deploy skill's own pipeline failed three ways: the records it fetched from the provider could not pass its own evidence schemas; the temporary wrangler config it wrote could not be resolved by wrangler from that location; and the provider's standard placeholder records made the readiness classifier report a permanently pending DNS convergence on a domain that was already serving from the edge. All three were fixed within the skill's scripts alone, verified by the skill's full test suite (60/60) and a subsequent healthy live cutover.
