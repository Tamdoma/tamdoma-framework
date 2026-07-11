# Planning Brief

Seed: `issues/open/apex-golive-readiness.md`
Issue root: `issues/open/apex-golive-readiness/`

## User Intent Snapshot

- Requested change: Upstream three go-live defects — evidence/snapshot schema rejection of raw provider DNS records, temp wrangler config written to an unresolvable location, and Cloudflare placeholder records read as "DNS not converged" — into `dev-cf-workers-deploy` so `go_live` works for apex custom domains out of the box.
- Outcome sought: A `deploy_action: go_live` handoff for a static-assets Worker with apex custom domains (`example.com` + `www.example.com`) completes end-to-end with schema-valid evidence and a live readiness verdict.
- Why this matters now: These defects were found and fixed inside a consumer project during a real production cutover; the consumer-side fix will be silently overwritten by the next upstream-preferred framework merge unless the fixes land upstream.
- Constraints and exclusions: Consumer-app remediation out of scope; do not weaken readiness checks for non-placeholder (CNAME-target) domains; secret-handling rules unchanged; reconcile with the already-merged go-live-cutover work rather than overwriting it.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and one rebuttal round.

## Observed Symptom

A `deploy_action: go_live` handoff for a static-assets Worker with apex custom domains fails three independent ways before reaching a healthy cutover:

1. **Evidence/snapshot schema rejection.** The Cloudflare DNS API returns records carrying extra fields (`meta`, `created_on`, proxy metadata, …). `cf-rest.ts` `dnsRecords()` returns `response.result` raw, typed as `DnsRecord[]` but provider-shaped. Downstream, `deploy-core.ts` passes these records into `dns_preview`/`cutover_summary` (validated by `deploy-log.schema.json`, whose `dnsRecord` def is `additionalProperties: false`) and into the pre-cutover snapshot (validated by `precutover-snapshot.schema.json`, also `additionalProperties: false`). Validation fails on records the framework itself fetched.
2. **Temp wrangler config resolves assets from the wrong directory.** Under `config_declared`, `runGoLive` writes the temporary cutover config to `path.join(evidenceDir, `wrangler.jsonc.<runId>.tmp`)` (`deploy-core.ts`, `runGoLive`). Wrangler resolves `assets.directory` relative to the config file's location and infers config format from the file extension, so the deploy either cannot find the built `dist/` assets or cannot parse the config at all. The temp file is also never removed.
3. **Cloudflare placeholder records read as "DNS not converged".** Attached custom domains are backed by origin-less placeholder records (`100::` AAAA, `192.0.2.1` A). `buildCutoverPlan` treats them as records to delete (`recordAlreadyCorrectForWorker` only matches the `<worker>.<subdomain>.workers.dev` target); the authoritative-DNS observation in `createGoLiveReadinessDependencies` never matches the expected target; and `classifyReadiness`'s resolver-convergence proof is CNAME-based, so placeholder-backed domains (A/AAAA, no CNAME) report `authoritative_dns_mismatch` / `dns_convergence_pending` forever on a domain already live at the edge.

## Expected Behavior

A `go_live` handoff for an apex custom domain completes end-to-end:

- Raw provider records are normalized to the framework `DnsRecord` contract (`id`, `name`, `type`, `content`, `proxied`, `ttl`) before any schema-checked evidence or snapshot write.
- The temporary cutover wrangler config is written where wrangler's resolution rules require it (project root, `.jsonc` extension) and is absent after the run.
- Placeholder-backed records are classified as already-correct: not deleted by the cutover planner, accepted by the authoritative-DNS check, and exempt from CNAME resolver-convergence proof — with TLS SNI and route HTTP checks carrying the live-edge proof. Non-placeholder domains keep the existing convergence requirement and all existing HALT verdicts.

## Scope

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — trim raw DNS records to the `DnsRecord` contract shape at the connector boundary (`dnsRecords`, and the `createDnsRecord` response path for consistency).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — temp go-live config placement (`project_root`, `.jsonc` extension) plus post-deploy removal; placeholder-aware cutover planning and authoritative-DNS observation.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — placeholder-target predicate (`100::`, `192.0.2.1`); placeholder-aware classification that substitutes SNI + route evidence for CNAME resolver convergence.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — extend with placeholder-backed apex record cases and temp-config placement/cleanup cases.

## Non-Goals

- No consumer-app remediation (none was needed).
- No weakening of readiness checks for non-placeholder (CNAME-target) domains: `authoritative_dns_mismatch`, `resolver_stale`, and `dns_convergence_pending` must still fire where they fire today.
- No schema changes that admit provider metadata into evidence artifacts; the `DnsRecord` contract shape stays as-is.
- No changes to secret handling: evidence artifacts stay secret-free; account credentials remain env-var-name references.
- No changes to the `api_preserved` durability lane beyond what the shared record-trimming touches.

## Deliverables

- Connector-boundary DNS record trimming in `cf-rest.ts`.
- Relocated temp go-live wrangler config write (project root, `.jsonc`) with guaranteed removal after the deploy invocation, in `deploy-core.ts`.
- Placeholder-target predicate in `domain-readiness.ts` plus placeholder-aware branches in the cutover planner, the authoritative-DNS observation, and `classifyReadiness`.
- Extended test coverage in `test/deploy-core.test.ts` for all three fixes.
- Updated `reference-index.md` rows for the touched surfaces if their described contracts change wording.

## Inputs Reviewed

- Seed report: `issues/open/apex-golive-readiness.md` (imported; also the lifecycle `seed_path`).
- Live surfaces: `cf-rest.ts`, `domain-readiness.ts`, `deploy-core.ts`, `contracts.ts` (DnsRecord), `deploy-log.schema.json`, `precutover-snapshot.schema.json`.
- Configured grounding: `.claude/docs/reference-index.md` (deploy-skill rows), `.claude/docs/framework-overview.md` (handoff vocabulary).
- Git history: go-live-cutover branch is already merged to main (`33302153`); the surfaces above include it, so the seed's "reconcile with in-flight work" constraint is satisfied by planning against current main.

## Findings

- `cf-rest.ts` `dnsRecords()` returns `response.result` unmodified; the `DnsRecord` type is a compile-time assertion only — no runtime trimming exists anywhere between the API response and the schema-checked writes.
- `deploy-log.schema.json` `$defs.dnsRecord` and `precutover-snapshot.schema.json` `$defs.dnsRecord` both declare `additionalProperties: false` over exactly the six contract fields, confirming defect 1's mechanism at both write sites (`dns_preview`/`cutover_summary` evidence and the pre-cutover snapshot).
- `runGoLive` writes the temp config as `<evidenceDir>/wrangler.jsonc.<runId>.tmp` and never deletes it; `createDnsRecord` already re-serializes only the five writable contract fields, so trimming at the connector is consistent with existing mutation behavior.
- `buildCutoverPlan` deletes any apex web record whose content is not the expected Worker target; placeholder records (`100::`, `192.0.2.1`) always fail that match, so they are planned for deletion on every run.
- `classifyReadiness` requires at least one resolver to observe the expected CNAME target and all resolvers non-stale; the DoH collectors query `type=CNAME` only, so placeholder-backed (A/AAAA) domains can never satisfy the proof.
- The readiness classifier is pure and dependency-injected (`CustomDomainReadinessDependencies`), so placeholder-aware behavior is testable without live Cloudflare calls.
- The skill's test suite lives at `test/deploy-core.test.ts`; the seed reports a consumer-side reference implementation with the suite green at 60/60.

## Decision Framing

Operator-settled (grill round 1) — these are locked and not re-opened by planning:

- The fixes are re-implemented from this brief's contract descriptions against current main; the consumer-side reference commit is background evidence only, and the extended test suite is the convergence check.
- Placeholder handling keys off record values alone (`100::` AAAA, `192.0.2.1` A), regardless of hostname shape — `www.example.com` and other attached hostnames get the same already-correct / skip-CNAME-convergence treatment as the apex.
- The temp go-live config is always removed, including when the wrangler deploy invocation fails (finally-style cleanup); evidence/error artifacts carry the wrangler invocation record for debugging.

Open for the consultants:

- Where exactly does the placeholder predicate live so cutover planner, authoritative-DNS observation, and classifier share one definition (DRY)?

## Detailed Checklist

### Workstream 1 — connector-boundary record trimming (`cf-rest.ts`)

- [ ] Add a trim function that maps a raw provider record to exactly the `DnsRecord` contract fields (`id`, `name`, `type`, `content`, `proxied`, `ttl`).
- [ ] Apply it in `dnsRecords()` before returning.
- [ ] Apply it to the `createDnsRecord()` response so restored-record results are contract-shaped too.
- [ ] Verify no other call path returns provider-shaped records into evidence writes.

### Workstream 2 — temp go-live config placement and cleanup (`deploy-core.ts`)

- [ ] Write the temp cutover config into `handoff.inputs.project_root` with a `.jsonc` extension (unique per-run name to avoid clobbering the durable `wrangler.jsonc`).
- [ ] Remove the temp config (`rm` with force semantics) after the deploy invocation on every path, including deploy failure (finally-style).
- [ ] Confirm wrangler parses the config and resolves `assets.directory` against the project root.
- [ ] Preserve the existing durable `wrangler.jsonc` rewrite after successful deploy.

### Workstream 3 — placeholder-aware readiness and cutover planning (`domain-readiness.ts`, `deploy-core.ts`)

- [ ] Introduce a placeholder-target predicate covering `100::` (AAAA) and `192.0.2.1` (A) in `domain-readiness.ts`, keyed off record values alone (no apex-ness test); export it as the single shared definition.
- [ ] Cutover planner: treat placeholder-backed records as already-correct (preserved, not deleted).
- [ ] Authoritative-DNS observation: report `matches_expected: true` when the hostname's records are placeholder-backed.
- [ ] `classifyReadiness`: skip the CNAME resolver-convergence requirement for placeholder-backed domains; keep SNI + route checks mandatory; keep `resolver_stale` semantics for genuinely stale non-empty answers.
- [ ] Keep every existing verdict path intact for non-placeholder targets.

### Workstream 4 — tests and verification

- [ ] Test: raw provider records with extra fields (`meta`, `created_on`, …) survive evidence and snapshot schema validation after trimming.
- [ ] Test: temp config path is under project root with `.jsonc` extension and absent after the run on both the success path and the deploy-failure path.
- [ ] Test: placeholder-backed apex domain reaches `ready` from SNI + route evidence without CNAME convergence.
- [ ] Test: non-placeholder CNAME-target domain still yields `dns_convergence_pending` / `resolver_stale` / `authoritative_dns_mismatch` where it does today (regression).
- [ ] Test: cutover planner preserves placeholder records and still deletes genuine conflicting apex web records.
- [ ] Full skill suite green (`bun test` for the skill), plus `bun run hooks:typecheck` clean.

## Acceptance Criteria

- A `go_live` handoff for an apex custom domain completes with schema-valid evidence and pre-cutover snapshot artifacts when the zone contains Cloudflare-provisioned placeholder records.
- The temporary cutover wrangler config is written to the project root with a `.jsonc` extension, consumed by wrangler successfully, and absent after every run — including runs where the deploy invocation fails.
- Readiness classification for any placeholder-backed hostname (apex or subdomain) reaches a live verdict from SNI + route evidence without requiring CNAME resolver convergence; non-placeholder domains keep the existing convergence requirement.
- No HALT-code regressions: stale-resolver and genuine convergence-pending verdicts still fire for non-placeholder targets.
- Skill test suite passes, extended with cases for placeholder-backed apex records and temp-config placement.

## Done Means

An apex custom-domain `go_live` run driven purely by the framework's own scripts reaches a healthy, evidence-backed cutover with no consumer-side patches, and the extended skill test suite is green.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index lookup for the deploy-skill surface rows (lines for `dev-cf-workers-deploy` skill, schemas, and `domain-readiness.ts`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — connector truth for `dnsRecords`/`createDnsRecord` raw-return behavior.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — classifier truth for CNAME-based convergence proof and verdict mapping.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — go-live lane truth for temp-config write, cutover planner, and authoritative-DNS observation.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DnsRecord` contract shape.
- `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json` — snapshot strictness (`additionalProperties: false`).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — evidence strictness for `dns_preview`/`cutover_summary`.
- `.claude/docs/framework-overview.md` — handoff vocabulary.

## Doc/Code Tensions

- `reference-index.md` describes `precutover-snapshot.schema.json` as "preserving exact deleted apex web records" — confirmed against the live schema that *exact* provider records cannot pass it (`additionalProperties: false`). Resolution adopted from the seed: trimming-at-the-connector becomes the contract — records are exact in identity/content, normalized in shape. The index row wording should be checked at implementation time.
- `reference-index.md` calls `domain-readiness.ts` a "pure custom-domain readiness classifier" — confirmed the live classifier has no model for Cloudflare's placeholder-backed custom-domain records, the platform's default state after attach. The fix closes this gap; the row's description remains accurate afterwards.
- Seed constraint "reconcile with the framework's in-flight go-live-cutover work" — that work is already merged to main (`33302153`); the tension resolves to "plan against current main", which this brief does.
- The grill-locked requirement that failed Wrangler diagnostics remain in error evidence is not representable in the live failure contract: `DeployError`, `deploy-error.schema.json`, and `writeFailure` have no `wrangler_invocations` field even though `createWranglerRunner` records failed attempts before raising. Planning resolution: implementation scope must add optional invocation evidence and pass the captured runner records through the go-live failure writer.
- The current `CustomDomainReadiness.authoritative_dns` contract cannot distinguish a direct Worker-target match from an accepted Cloudflare placeholder while applying different resolver rules. Planning resolution: add an explicit placeholder-backed discriminator to the TypeScript contract and both readiness-bearing evidence schemas rather than infer control state from the comma-joined `observed_target` string.

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/apex-golive-readiness.md`; all three seed-asserted defect mechanisms confirmed against live surfaces.
- 2026-07-11: Planning grill round 1 — operator settled reference-consumption (re-implement from brief), placeholder scope (record values alone, any hostname), and temp-config cleanup (always remove, finally-style).
