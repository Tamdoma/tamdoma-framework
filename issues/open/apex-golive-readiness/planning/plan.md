# Planning Brief

Seed: `issues/open/apex-golive-readiness.md`
Issue root: `issues/open/apex-golive-readiness/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Upstream three go-live defects — evidence/snapshot schema rejection of raw provider DNS records, temp wrangler config written to an unresolvable location, and Cloudflare placeholder records read as "DNS not converged" — into `dev-cf-workers-deploy` so `go_live` works for apex custom domains out of the box.
- Outcome sought: A `deploy_action: go_live` handoff for a static-assets Worker with apex custom domains (`example.com` + `www.example.com`) completes end-to-end with schema-valid evidence and a live readiness verdict.
- Why this matters now: These defects were found and fixed inside a consumer project during a real production cutover; the consumer-side fix will be silently overwritten by the next upstream-preferred framework merge unless the fixes land upstream.
- Constraints and exclusions: Consumer-app remediation out of scope; do not weaken readiness checks for non-placeholder (CNAME-target) domains; secret-handling rules unchanged; reconcile with the already-merged go-live-cutover work rather than overwriting it.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and two rebuttal rounds (round 2 operator-requested).

## Observed Symptom

A `deploy_action: go_live` handoff for a static-assets Worker with apex custom domains fails three independent ways before reaching a healthy cutover:

1. **Evidence/snapshot schema rejection.** The Cloudflare DNS API returns records carrying extra fields (`meta`, `created_on`, proxy metadata, …). `cf-rest.ts` `dnsRecords()` returns `response.result` raw, typed as `DnsRecord[]` but provider-shaped. Downstream, `deploy-core.ts` passes these records into `dns_preview`/`cutover_summary` (validated by `deploy-log.schema.json`, whose `dnsRecord` def is `additionalProperties: false`) and into the pre-cutover snapshot (validated by `precutover-snapshot.schema.json`, also `additionalProperties: false`). Validation fails on records the framework itself fetched.
2. **Temp wrangler config resolves assets from the wrong directory.** Under `config_declared`, `runGoLive` writes the temporary cutover config to `path.join(evidenceDir, `wrangler.jsonc.<runId>.tmp`)` (`deploy-core.ts`, `runGoLive`). Wrangler resolves `assets.directory` relative to the config file's location and infers config format from the file extension, so the deploy either cannot find the built `dist/` assets or cannot parse the config at all. The temp file is also never removed, and on deploy failure the runner's recorded invocation is stranded: `runGoLive` copies `wrangler.invocations` only after `wrangler.text(...)` returns, `writeFailure` takes no invocation parameter, and `deploy-error.schema.json` cannot represent one.
3. **Cloudflare placeholder records read as "DNS not converged".** Attached custom domains are backed by origin-less placeholder records (`100::` AAAA, `192.0.2.1` A). `buildCutoverPlan` treats them as records to delete (`recordAlreadyCorrectForWorker` only matches the `<worker>.<subdomain>.workers.dev` target); the authoritative-DNS observation in `createGoLiveReadinessDependencies` never matches the expected target; and `classifyReadiness`'s resolver-convergence proof is CNAME-based, so placeholder-backed domains (A/AAAA, no CNAME) report `authoritative_dns_mismatch` / `dns_convergence_pending` forever on a domain already live at the edge.

## Expected Behavior

A `go_live` handoff for an apex custom domain completes end-to-end:

- Raw provider records are normalized to the framework `DnsRecord` contract (`id`, `name`, `type`, `content`, `proxied`, `ttl`) once, at the connector boundary, before any schema-checked evidence or snapshot write.
- The temporary cutover wrangler config is written to the project root with a `.jsonc` extension, consumed by wrangler successfully, and removed on every path (finally-style). When the deploy invocation fails, the runner's redacted invocation record reaches the error evidence.
- Placeholder-backed hostnames are classified as already-correct: placeholder records are preserved by the cutover planner, the authoritative-DNS observation reports an accepted state with an explicit `placeholder_backed: true` fact, and classification reaches a live verdict from SNI + route evidence without CNAME resolver convergence. Non-placeholder domains keep the existing convergence requirement and all existing HALT verdicts.

## Scope

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — trim raw DNS records to the `DnsRecord` contract shape at the connector boundary (`dnsRecords`, and the `createDnsRecord` response path for consistency).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — exported placeholder value predicate (`100::`, `192.0.2.1`, normalized) plus one non-empty/all-placeholder aggregation helper; placeholder-aware `classifyReadiness` and `collectCustomDomainReadiness` consuming the typed discriminator.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — temp go-live config placement (`project_root`, `.jsonc` extension) with finally-style removal; failed-invocation retention across the deploy failure boundary into `writeFailure`; placeholder-aware cutover planning; web-record-only authoritative-DNS observation populating `placeholder_backed`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — add required `placeholder_backed: boolean` to the non-skipped `CustomDomainReadiness.authoritative_dns` shape; add optional `wrangler_invocations` to `DeployError`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `$defs.authoritativeDnsReadiness` gains required `placeholder_backed`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `$defs.authoritativeDnsReadiness` gains required `placeholder_backed`; add a local `$defs.wranglerInvocation` (none exists there today) plus optional top-level `wrangler_invocations`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — extend with placeholder-backed record cases, mixed-zone cases, temp-config placement/cleanup cases, and failure-evidence cases.

No change to `wrangler-runner.ts`: the runner already records redacted invocations before raising; the fix is that `runGoLive` retains them across the failure boundary.

## Non-Goals

- No consumer-app remediation (none was needed).
- No weakening of readiness checks for non-placeholder (CNAME-target) domains: `authoritative_dns_mismatch`, `resolver_stale`, and `dns_convergence_pending` must still fire where they fire today.
- No schema changes that admit provider metadata into evidence artifacts; the `DnsRecord` contract shape stays as-is. (The additive `placeholder_backed` and `wrangler_invocations` fields are framework facts, not provider metadata, and are therefore in scope.)
- No changes to secret handling: evidence artifacts stay secret-free; account credentials remain env-var-name references; failed-invocation stdout/stderr enter error evidence only in the runner's already-redacted form.
- No changes to the `api_preserved` durability lane beyond what the shared record-trimming touches.

## Deliverables

- Connector-boundary DNS record trimming in `cf-rest.ts` (list and create-response paths).
- Relocated temp go-live wrangler config write (project root, unique `.jsonc` name) with guaranteed finally-style removal, plus failed-invocation retention into `writeFailure`, in `deploy-core.ts`.
- Exported placeholder value predicate and non-empty/all-placeholder aggregation helper in `domain-readiness.ts`; placeholder-aware branches in the cutover planner, the web-record-only authoritative-DNS observation, `classifyReadiness`, and `collectCustomDomainReadiness`.
- Contract propagation: required `placeholder_backed` in `contracts.ts` and both readiness-bearing schemas; optional `wrangler_invocations` in `DeployError` and `deploy-error.schema.json` (with its new local `$defs.wranglerInvocation`).
- Extended test coverage in `test/deploy-core.test.ts` for all workstreams.
- Updated `reference-index.md` rows for the touched surfaces where described contracts change wording (the `precutover-snapshot.schema.json` row's "exact deleted apex web records" phrasing).

## Inputs Reviewed

- Seed report: `issues/open/apex-golive-readiness.md` (imported; also the lifecycle `seed_path`).
- Live surfaces: `cf-rest.ts`, `domain-readiness.ts`, `deploy-core.ts`, `wrangler-runner.ts`, `contracts.ts`, `deploy-log.schema.json`, `deploy-error.schema.json`, `precutover-snapshot.schema.json`, `paths.ts`.
- Configured grounding: `.claude/docs/reference-index.md` (deploy-skill rows), `.claude/docs/framework-overview.md` (handoff vocabulary).
- Consultant inputs: both independent positions plus two rebuttal rounds in `planning/claude.md` and `planning/codex.md`.
- Git history: go-live-cutover branch is already merged to main (`33302153`); the surfaces above include it, so the seed's "reconcile with in-flight work" constraint is satisfied by planning against current main.

## Findings

- `cf-rest.ts` `dnsRecords()` returns `response.result` unmodified; the `DnsRecord` type is a compile-time assertion only — no runtime trimming exists anywhere between the API response and the schema-checked writes. `createDnsRecord()` serializes only the five writable fields outbound but returns `response.result` raw; its dry-run path already returns the contract-shaped input, so connector trimming also unifies dry-run and live shapes.
- `deploy-log.schema.json` `$defs.dnsRecord` and `precutover-snapshot.schema.json` `$defs.dnsRecord` both declare `additionalProperties: false` over exactly the six contract fields, confirming defect 1's mechanism at both write sites.
- `runGoLive` writes the temp config as `<evidenceDir>/wrangler.jsonc.<runId>.tmp` and never deletes it. The durable config convention is `path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME)`, so project-root placement is established practice.
- On deploy failure, `wrangler.text(...)` halts inside the runner after recording the redacted invocation; `runGoLive` copies `wrangler.invocations` only after a successful return, `writeFailure` has no invocation parameter, and `deploy-error.schema.json` is top-level `additionalProperties: false` with no `wrangler_invocations` field and no local `$defs.wranglerInvocation` (that def exists only in `deploy-log.schema.json`).
- `buildCutoverPlan` deletes any apex web record whose content is not the expected Worker target; placeholder records (`100::`, `192.0.2.1`) always fail that match, so they are planned for deletion on every run.
- The go-live authoritative-DNS observation joins the contents of *all* returned records into `observed_target`; a TXT record (SPF etc.) would pollute any placeholder detection computed from the full set — the observation must be restricted to A/AAAA/CNAME web records.
- `classifyReadiness` requires at least one resolver to observe the expected CNAME target and all resolvers non-stale; the DoH collectors query `type=CNAME` only, so placeholder-backed (A/AAAA) domains can never satisfy the proof. `collectCustomDomainReadiness` independently computes `dnsConverged` to gate the certificate-pack lookup, so placeholder acceptance must feed both computations from one definition.
- The `CustomDomainReadiness.authoritative_dns` shape (`hostname`, `expected_target`, `observed_target`, `matches_expected`) cannot distinguish a direct Worker-target match from an accepted placeholder state; both evidence schemas mirror it strictly (`$defs.authoritativeDnsReadiness`, `additionalProperties: false`).
- The readiness classifier is pure and dependency-injected (`CustomDomainReadinessDependencies`), so all placeholder-aware behavior is testable without live Cloudflare calls. The skill's suite lives at `test/deploy-core.test.ts`.

## Judge Synthesis

Both consultants confirmed all three defect mechanisms independently and agreed from the outset on connector-boundary trimming, project-root `.jsonc` temp config with finally-style removal, predicate ownership in `domain-readiness.ts` with `deploy-core.ts` importing it (the dependency edge already exists), per-record planner preservation, mirroring placeholder acceptance into the certificate-pack gate, and concentrating tests in the existing suite.

Two real forks arose and both closed on evidence across the rebuttal rounds:

- **Placeholder-backedness carrier.** Claude proposed deriving it by re-parsing the comma-joined `observed_target`; Codex proposed an explicit `placeholder_backed: boolean` readiness fact. Codex's independent aggregation rule (`records.some(...)`) was unsafe in mixed zones and was withdrawn in round 2; Claude's derivation was robust but made a display string carry latent control state. Resolution: **explicit required `placeholder_backed` with Claude's fail-closed semantics** — the collector filters the name-scoped response to A/AAAA/CNAME web records, sets `placeholder_backed` only when that set is non-empty and every content value is a recognized placeholder, and produces `observed_target` from the same filtered set so the string and the boolean can never disagree. Downstream code consumes only the typed field. A typed fact set once at collection wins the Systems lens (robust to format churn); the every-over-non-empty semantics wins the QA/Security lens (a mixed placeholder-plus-conflict zone stays unaccepted until the planner removes the conflict; a direct Worker-target record keeps the normal CNAME lane because `placeholder_backed` is false).
- **Failed Wrangler diagnostics.** Claude's position covered only cleanup; Codex correctly restored the operator-locked requirement that error artifacts carry the invocation record, and Claude conceded in round 1. Resolution: **adopt Codex's design** — retain the runner's redacted invocations across the thrown deploy call (same `finally` that removes the temp config), add optional `wrangler_invocations` to `DeployError`, `writeFailure`, and `deploy-error.schema.json` (which needs its own local `$defs.wranglerInvocation`, verified absent today).

Rejected alternative (both consultants concur): synthesizing convergence at the observation layer (reporting `observed_target = expected_target` for placeholders) forges evidence and still fails `resolverConvergenceProven`, which independently requires a resolver to observe the expected CNAME.

## Decision

1. **Connector trimming** (`cf-rest.ts`): one pure six-field mapper to `DnsRecord`; applied to every `dnsRecords()` item and to the `createDnsRecord()` response. Rollback already POSTs only writable contract fields, so trimming loses no restoration capability.
2. **Shared placeholder definition** (`domain-readiness.ts`): export the normalized value predicate for `100::` and `192.0.2.1` (value-only, any hostname — operator-locked) and one aggregation helper that answers "non-empty and entirely placeholder-backed" over a list of record contents. No duplicate constants or normalization anywhere else.
3. **Cutover planner** (`deploy-core.ts`, `buildCutoverPlan`): a record is already-correct when it matches the Worker target or its content is a placeholder value; placeholders are preserved per record while genuine conflicting web records are still deleted.
4. **Authoritative-DNS observation** (`deploy-core.ts`, `createGoLiveReadinessDependencies`): filter the name-scoped response to A/AAAA/CNAME; compute `observed_target` and `placeholder_backed` from that same filtered set via the shared helper; `matches_expected` is true for a direct Worker-target match or the all-placeholder state.
5. **Contract propagation**: `placeholder_backed: boolean` is required in the non-skipped `authoritative_dns` object in `contracts.ts` and in `$defs.authoritativeDnsReadiness` of both `deploy-log.schema.json` and `deploy-error.schema.json` (required, not optional — an optional field would reintroduce the ambiguity it exists to remove).
6. **Classifier** (`domain-readiness.ts`): `classifyReadiness` keeps verdict order (`authoritative_dns_mismatch`, then `resolver_stale`, then convergence, then SNI/cert, then routes) and skips only the positive CNAME-convergence proof when `placeholder_backed` is true; `resolver_stale` stays unconditional. `collectCustomDomainReadiness` uses the same typed field for its `dnsConverged` certificate-pack gating. Neither re-parses `observed_target`.
7. **Temp config lifecycle** (`deploy-core.ts`, `runGoLive`): write to a unique project-root path ending in `.jsonc` (e.g. `wrangler.go-live.<runId>.jsonc`); wrap everything after the write in `try/finally` with `rm(tempPath, { force: true })`; keep the durable `wrangler.jsonc` rewrite only after successful deploy.
8. **Failure diagnostics** (`deploy-core.ts` + contracts + error schema): retain the runner's redacted invocation array across the deploy failure boundary; `writeFailure` includes optional `wrangler_invocations` when non-empty; `deploy-error.schema.json` gains a local `$defs.wranglerInvocation` mirroring the deploy-log definition plus the optional top-level array.

## Detailed Checklist

### Workstream 1 — connector-boundary record trimming (`cf-rest.ts`)

- [ ] Add a pure trim function mapping a raw provider record to exactly the `DnsRecord` contract fields (`id`, `name`, `type`, `content`, `proxied`, `ttl`).
- [ ] Apply it to every item in `dnsRecords()` before returning.
- [ ] Apply it to the `createDnsRecord()` response so restored-record results are contract-shaped too (dry-run path already is).
- [ ] Verify no other call path returns provider-shaped records into evidence writes (grep `DnsRecord[]` producers).
- [ ] Test: records with extra provider fields (`meta`, `created_on`, …) survive evidence and snapshot schema validation after trimming, on both list and create paths.

### Workstream 2 — temp go-live config placement, cleanup, and failure diagnostics (`deploy-core.ts`, `contracts.ts`, `deploy-error.schema.json`)

- [ ] Write the temp cutover config into `handoff.inputs.project_root` with a unique per-run `.jsonc` name that cannot clobber the durable `wrangler.jsonc`.
- [ ] Wrap every operation after the temp write in `try/finally`; remove the temp config with `rm(tempPath, { force: true })` in the `finally` on every path, including deploy failure.
- [ ] In the same `finally`, retain the runner's redacted invocation array so the outer catch's `writeFailure` can carry it.
- [ ] Add optional `wrangler_invocations` to `DeployError` in `contracts.ts` and thread it through `writeFailure` (included only when non-empty).
- [ ] Add a local `$defs.wranglerInvocation` to `deploy-error.schema.json` (mirroring the deploy-log definition) plus optional top-level `wrangler_invocations`.
- [ ] Confirm wrangler parses the config and resolves `assets.directory` against the project root.
- [ ] Preserve the existing durable `wrangler.jsonc` rewrite after successful deploy; durable config unchanged on failed deploy.
- [ ] Test: temp config path is under project root with `.jsonc` extension and absent after the run on both the success path and the deploy-failure path.
- [ ] Test: failed deploy produces schema-valid error evidence carrying the redacted invocation; stdout/stderr remain redacted.

### Workstream 3 — placeholder-aware readiness and cutover planning (`domain-readiness.ts`, `deploy-core.ts`, `contracts.ts`, both readiness schemas)

- [ ] Export the normalized placeholder value predicate (`100::`, `192.0.2.1`; value-only, no hostname test) and the non-empty/all-placeholder aggregation helper from `domain-readiness.ts` as the single shared definition.
- [ ] `buildCutoverPlan`: treat a record as already-correct when it matches the Worker target or is a placeholder; preserve placeholders per record; still delete genuine conflicting web records in mixed sets.
- [ ] `createGoLiveReadinessDependencies`: restrict the observation to A/AAAA/CNAME web records; compute `observed_target` and `placeholder_backed` from the same filtered set; `matches_expected` accepts direct Worker target or all-placeholder state.
- [ ] Add required `placeholder_backed: boolean` to the non-skipped `authoritative_dns` shape in `contracts.ts` and to `$defs.authoritativeDnsReadiness` (properties + `required`) in both `deploy-log.schema.json` and `deploy-error.schema.json`.
- [ ] `classifyReadiness`: skip only the CNAME resolver-convergence requirement when `placeholder_backed`; keep `authoritative_dns_mismatch` first, `resolver_stale` unconditional, SNI + route checks mandatory.
- [ ] `collectCustomDomainReadiness`: gate the certificate-pack lookup with the same typed field so a placeholder-backed hostname with failed SNI still collects cert-pack evidence.
- [ ] Keep every existing verdict path intact for non-placeholder targets; a direct Worker-target record mixed with placeholders keeps `placeholder_backed: false` and the normal CNAME lane.

### Workstream 4 — tests and verification (`test/deploy-core.test.ts`)

- [ ] Placeholder-backed apex domain reaches `ready` from SNI + route evidence without CNAME convergence.
- [ ] Placeholder zone with an extra TXT record is still detected as placeholder-backed (web-record filter).
- [ ] Mixed placeholder + genuine conflicting record: planner deletes the conflict and preserves the placeholder; pre-deletion observation stays unaccepted (`placeholder_backed: false`).
- [ ] Placeholder-backed hostname with failed SNI still performs the certificate-pack lookup.
- [ ] Non-placeholder CNAME-target domain still yields `dns_convergence_pending` / `resolver_stale` / `authoritative_dns_mismatch` where it does today (regression).
- [ ] Evidence artifacts carrying `placeholder_backed` validate against both updated schemas.
- [ ] Full skill suite green (`bun test` for the skill), plus `bun run hooks:typecheck` clean.
- [ ] Update the `reference-index.md` row for `precutover-snapshot.schema.json` ("exact deleted apex web records" → exact restorable contract fields) and spot-check the deploy-skill and `domain-readiness.ts` rows.

## Acceptance Criteria

- A `go_live` handoff for an apex custom domain completes with schema-valid evidence and pre-cutover snapshot artifacts when the zone contains Cloudflare-provisioned placeholder records.
- The temporary cutover wrangler config is written to the project root with a `.jsonc` extension, consumed by wrangler successfully, and absent after every run — including runs where the deploy invocation fails; failed runs produce schema-valid error evidence carrying the redacted wrangler invocation record.
- Readiness classification for any placeholder-backed hostname (apex or subdomain) reaches a live verdict from SNI + route evidence without requiring CNAME resolver convergence, with `placeholder_backed: true` recorded in the readiness evidence; non-placeholder domains keep the existing convergence requirement and record `placeholder_backed: false`.
- No HALT-code regressions: stale-resolver, genuine convergence-pending, and authoritative-mismatch verdicts still fire for non-placeholder targets; mixed placeholder-plus-conflict zones stay unaccepted until the conflict is removed.
- Skill test suite passes, extended with cases for placeholder-backed records, mixed zones, temp-config placement/cleanup, and failure-path invocation evidence.

## Done Means

An apex custom-domain `go_live` run driven purely by the framework's own scripts reaches a healthy, evidence-backed cutover with no consumer-side patches, failed runs leave no temp-config residue while preserving their diagnostics, and the extended skill test suite is green.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index lookup for the deploy-skill surface rows (lines for `dev-cf-workers-deploy` skill, schemas, and `domain-readiness.ts`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — connector truth for `dnsRecords`/`createDnsRecord` raw-return behavior.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — classifier truth for CNAME-based convergence proof, verdict mapping, and `collectCustomDomainReadiness` cert-pack gating.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — go-live lane truth for temp-config write, cutover planner, authoritative-DNS observation, and `writeFailure`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — runner truth for redacted invocation recording before halt.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DnsRecord`, `CustomDomainReadiness`, `DeployError`, `WranglerInvocation` contract shapes.
- `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json` — snapshot strictness (`additionalProperties: false`).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — evidence strictness for `dns_preview`/`cutover_summary`, `$defs.authoritativeDnsReadiness`, and the only existing `$defs.wranglerInvocation`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — failure-evidence strictness; confirmed to lack any invocation definition today.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts` — durable config naming convention (`WRANGLER_CONFIG_NAME`).
- `.claude/docs/framework-overview.md` — handoff vocabulary.

## Doc/Code Tensions

- `reference-index.md` describes `precutover-snapshot.schema.json` as "preserving exact deleted apex web records" — confirmed against the live schema that *exact* provider records cannot pass it (`additionalProperties: false`). Resolution: trimming-at-the-connector becomes the contract — records are exact in identity/content, normalized in shape. The index row wording is updated at implementation time (checklist item).
- `reference-index.md` calls `domain-readiness.ts` a "pure custom-domain readiness classifier" — confirmed the live classifier has no model for Cloudflare's placeholder-backed custom-domain records. The fix closes this gap; the row's description remains accurate afterwards.
- Seed constraint "reconcile with the framework's in-flight go-live-cutover work" — that work is already merged to main (`33302153`); the tension resolves to "plan against current main", which this brief does.
- The grill-locked requirement that failed Wrangler diagnostics remain in error evidence was not representable in the live failure contract (`DeployError`, `deploy-error.schema.json`, `writeFailure` have no invocation field even though `createWranglerRunner` records failed attempts before raising). Resolved in `## Decision` item 8: optional invocation evidence propagated through the failure writer, with a new local `$defs.wranglerInvocation` in the error schema (verified absent today).
- The `CustomDomainReadiness.authoritative_dns` contract could not distinguish a direct Worker-target match from an accepted Cloudflare placeholder. Resolved in `## Decision` items 4–5: explicit required `placeholder_backed` discriminator with non-empty/all-placeholder web-record semantics, not string re-parsing.

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/apex-golive-readiness.md`; all three seed-asserted defect mechanisms confirmed against live surfaces.
- 2026-07-11: Planning grill round 1 — operator settled reference-consumption (re-implement from brief), placeholder scope (record values alone, any hostname), and temp-config cleanup (always remove, finally-style; error artifacts carry the wrangler invocation record).
- 2026-07-11: Both independent positions and rebuttal round 1 completed; issue advanced to P-synth.
- 2026-07-11: Operator-requested rebuttal round 2 — Codex withdrew `some(...)` aggregation; Claude endorsed the explicit discriminator; no fork remained.
- 2026-07-11: Planning synthesis — brief rewritten as the merged decision plan (explicit required `placeholder_backed` with fail-closed web-record semantics; failure-path invocation evidence; connector trimming; project-root temp-config lifecycle). Awaiting operator approval.
