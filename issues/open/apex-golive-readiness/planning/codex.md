# Position

The issue should proceed, but the current brief is not yet implementation-complete. Its three root causes are correctly identified, and the lowest-risk fix is one coordinated change across the existing connector, go-live orchestration, readiness classifier, evidence contracts, and existing deploy test suite. No new subsystem is justified.

The central design decision should be to make "Cloudflare placeholder-backed" an explicit readiness fact, not infer it later from the human-readable `observed_target` string. Today `CustomDomainReadiness.authoritative_dns` exposes only `expected_target`, a comma-joined `observed_target`, and `matches_expected`; that shape cannot tell `classifyReadiness` whether `matches_expected` means a direct Worker target or an accepted placeholder, even though those two states require different resolver rules. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

The plan also needs to carry the grill-locked failure-diagnostics requirement into scope. `createWranglerRunner` records failed invocations before raising, but `runGoLive` does not retain that array on its failure path, `writeFailure` has no invocation parameter, and `DeployError` plus `deploy-error.schema.json` reject an added invocation field. Cleanup alone would satisfy filesystem hygiene but not the operator's requirement that the failed Wrangler attempt remain visible in error evidence. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`createWranglerRunner`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`writeFailure`, `runGoLive`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`DeployError`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (top-level contract)

Subject to those two scope corrections, the proposed placement is sound: normalize provider DNS data at `cf-rest.ts`, keep the shared placeholder-value predicate in `domain-readiness.ts`, import that predicate into `deploy-core.ts`, and extend the one existing test file. The index already identifies the deploy skill as owner of go-live DNS cutover and `domain-readiness.ts` as the pure readiness classifier, so this reuses the established ownership split. `.claude/docs/reference-index.md` (rows for `.claude/skills/dev-cf-workers-deploy/` and `domain-readiness.ts`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`classifyReadiness`)

# Recommended Direction

1. **Normalize DNS records once at the Cloudflare connector boundary.** Add one pure mapper in `cf-rest.ts` that constructs a fresh `DnsRecord` object containing exactly `id`, `name`, `type`, `content`, `proxied`, and `ttl`. Map every item returned by `dnsRecords()` and map the result of `createDnsRecord()`. This matches the existing strict evidence/snapshot contracts instead of weakening them: both schemas accept only those six fields, while the current connector returns `response.result` unchanged. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`dnsRecords`, `createDnsRecord`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`DnsRecord`); `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.dnsRecord`); `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json` (`$defs.dnsRecord`)

2. **Represent placeholder-backed DNS explicitly in readiness evidence.** Export a value-only predicate such as `isCloudflareCustomDomainPlaceholder(value: string): boolean` from `domain-readiness.ts`, matching exactly `100::` and `192.0.2.1` after the existing DNS-target normalization. Add a required `placeholder_backed: boolean` to the non-skipped `authoritative_dns` contract in `contracts.ts`, `deploy-log.schema.json`, and `deploy-error.schema.json`. The authoritative collector should set it from `records.some(record => predicate(record.content))` and set `matches_expected` when either the Worker target or a placeholder is present. This keeps the operator's any-hostname/value-only decision while avoiding hostname heuristics and comma-string parsing. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`normalizeReadinessTarget`, `AuthoritativeDnsObservation`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`createGoLiveReadinessDependencies`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

3. **Apply the placeholder rule at all three behavioral gates without weakening the normal CNAME lane.** `recordAlreadyCorrectForWorker` should preserve either a direct Worker target or a placeholder value. The authoritative collector should accept either state. `classifyReadiness` should continue to reject `authoritative_dns_mismatch` first and `resolver_stale` second, but require positive CNAME convergence only when `placeholder_backed` is false. The same branch must be used by `collectCustomDomainReadiness` when deciding whether certificate-pack lookup is terminal; otherwise a placeholder-backed hostname with failed SNI would skip certificate-pack evidence even though DNS is accepted. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`recordAlreadyCorrectForWorker`, `buildCutoverPlan`, `createGoLiveReadinessDependencies`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`classifyReadiness`, `collectCustomDomainReadiness`)

4. **Make the temporary Wrangler file a project-root `.jsonc` resource with one lifecycle.** Use a unique path whose final suffix is `.jsonc`, for example `.wrangler.go-live.<runId>.jsonc` under `handoff.inputs.project_root`. Enclose every operation after the write that can exit the config-declared lane in `try/finally`, with `rm(tempPath, { force: true })` in the `finally`. Write the durable `wrangler.jsonc` only after a successful deploy, preserving current behavior. The current path ends in `.tmp`, lives under the evidence directory, and has no removal path. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runGoLive`)

5. **Preserve failed Wrangler invocation evidence.** Keep the config-declared runner/invocation collection in a scope visible to the outer failure writer; copy `wrangler.invocations` in the same `finally` that removes the temporary config. Add optional `wrangler_invocations` to `DeployError` and `deploy-error.schema.json`, and let `writeFailure` include the array when non-empty. Reuse the existing `WranglerInvocation` shape and schema definition rather than creating a second diagnostic model. The runner already redacts stdout/stderr before storing an invocation. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`runOnce`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`WranglerInvocation`, `DeployError`); `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.wranglerInvocation`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`writeFailure`, `runGoLive`)

6. **Concentrate regression coverage in the established suite.** Extend `test/deploy-core.test.ts` with connector-shape tests for both list/create responses, mixed placeholder/conflict cutover tests, classifier and certificate-pack-branch tests for placeholders, non-placeholder regression tests, and temp-file success/failure cleanup plus failure-evidence assertions. The repository already tests the connector, cutover rollback, config-declared success/failure, resolver classifications, evidence schemas, and redaction in that file. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (go-live, readiness, and `createCfRestClient` tests)

7. **Correct the index wording after the contracts settle.** The snapshot row should say that the framework preserves the exact restorable DNS contract fields, not the raw provider object, because the live schema intentionally rejects provider extras. The deploy-skill and readiness-classifier ownership descriptions otherwise match the live code. `.claude/docs/reference-index.md` (rows for `precutover-snapshot.schema.json`, `dev-cf-workers-deploy`, and `domain-readiness.ts`); `.claude/skills/dev-cf-workers-deploy/data/precutover-snapshot.schema.json` (`$defs.dnsRecord`)

# Risks

1. **High — an implicit placeholder signal would create contradictory evidence.** Setting `matches_expected: true` for `100::` or `192.0.2.1` without adding `placeholder_backed` leaves the classifier unable to know whether to require CNAME convergence. Parsing the comma-joined `observed_target` later is fragile because the collector joins all returned record contents, not a typed placeholder subset. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`createGoLiveReadinessDependencies`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

2. **High — fixing only `classifyReadiness` would leave certificate diagnosis wrong.** `collectCustomDomainReadiness` independently computes `dnsConverged` before deciding whether to query certificate packs. Placeholder acceptance must feed both calculations from one shared expression or helper. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`collectCustomDomainReadiness`, `classifyReadiness`)

3. **High — cleanup can be correct while failure evidence remains incomplete.** A failed Wrangler invocation is already appended inside the runner, but the current `await wrangler.text(...)` throws before `runGoLive` copies the runner's invocations, and the error schema has no field for them. Tests must assert both file absence and schema-valid invocation evidence on failure. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`runOnce`, `run`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runGoLive`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (top-level contract)

4. **Medium — mixed DNS sets can be mishandled by hostname-level shortcuts.** The planner should preserve each placeholder record while still deleting a genuine conflicting A/AAAA/CNAME record for the same hostname. A single hostname-level "has placeholder" early return would preserve conflicts and weaken cutover safety. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`isApexWebRecord`, `buildCutoverPlan`)

5. **Medium — readiness schema copies can drift.** `customDomainReadiness` is duplicated in deploy-log and deploy-error schemas, so `placeholder_backed` must be added and tested in both places with the TypeScript contract. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.customDomainReadiness`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (`$defs.customDomainReadiness`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

6. **Low — record normalization could be mistaken for lossy rollback.** Rollback already POSTs only `type`, `name`, `content`, `proxied`, and `ttl`; provider metadata is not used to recreate a record. Trimming list/create responses therefore aligns stored snapshots with the existing restore operation rather than removing a restoration capability. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`createDnsRecord`)

# Simpler Alternative

The smallest patch would trim connector records, place/remove the temp config, preserve placeholder values in the planner, set `matches_expected: true` for placeholders, and infer placeholder mode inside the classifier by searching `authoritative_dns.observed_target`.

I do not recommend that version. It avoids the readiness schema edits but turns a display-oriented, comma-joined string into hidden control state, does not cleanly handle multiple returned record types, and makes evidence semantically ambiguous. Adding one required boolean to the existing authoritative-DNS observation is slightly more work but is the simpler system because collection decides the DNS mode once and downstream code consumes a typed fact. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`createGoLiveReadinessDependencies`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

# Checklist

### Contract decisions

- [ ] Lock `placeholder_backed: boolean` as the explicit readiness discriminator.
- [ ] Lock exact placeholder values to normalized `100::` and `192.0.2.1`, independent of hostname.
- [ ] Keep stale non-empty resolver observations blocking for both DNS modes.
- [ ] Skip only the positive CNAME-convergence proof for placeholder-backed mode.
- [ ] Add optional failed-run `wrangler_invocations` to deploy-error evidence.

### Connector normalization

- [ ] Add one pure six-field `DnsRecord` mapper in `cf-rest.ts`.
- [ ] Apply it to every `dnsRecords()` item.
- [ ] Apply it to `createDnsRecord()` results.
- [ ] Test extra provider fields are absent from both returned shapes.
- [ ] Validate resulting go-live evidence and pre-cutover snapshots against their strict schemas.

### Placeholder-aware cutover and readiness

- [ ] Export the shared placeholder-value predicate from `domain-readiness.ts`.
- [ ] Import it into `deploy-core.ts`; do not duplicate constants or normalization.
- [ ] Preserve placeholder records per-record in `buildCutoverPlan`.
- [ ] Continue deleting genuine conflicting web records in mixed record sets.
- [ ] Populate `placeholder_backed` and accepted `matches_expected` in the authoritative collector.
- [ ] Add `placeholder_backed` to `CustomDomainReadiness` and both evidence schemas.
- [ ] Keep classifier ordering: authoritative mismatch, stale resolver, conditional convergence, SNI/certificate, routes, ready.
- [ ] Reuse placeholder-aware DNS acceptance for certificate-pack terminal gating.
- [ ] Verify direct Worker-target and mismatch behavior are unchanged.

### Temporary config and diagnostics

- [ ] Choose a unique project-root temp filename ending in `.jsonc`.
- [ ] Cover version validation, Wrangler deploy, invocation capture, durable-config write, and temp removal with one explicit lifecycle.
- [ ] Remove the temp file on success and on every thrown path after creation.
- [ ] Keep durable `wrangler.jsonc` unchanged on failed deploy and write it only after success.
- [ ] Capture runner invocations even when `wrangler.text()` throws.
- [ ] Extend `DeployError`, `deploy-error.schema.json`, and `writeFailure` for optional invocation evidence.
- [ ] Assert stdout/stderr remain redacted in failed-run evidence.

### Verification and preservation

- [ ] Add placeholder-only and placeholder-plus-conflict cutover cases.
- [ ] Add placeholder-ready SNI/route case without CNAME convergence.
- [ ] Add placeholder SNI-failure case proving certificate-pack lookup still occurs.
- [ ] Retain non-placeholder `authoritative_dns_mismatch`, `resolver_stale`, and `dns_convergence_pending` tests.
- [ ] Add temp-config success cleanup assertion.
- [ ] Add Wrangler-failure cleanup, rollback, invocation-evidence, and schema-validation assertions.
- [ ] Run the deploy skill test suite directly with Bun.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Spot-check and update the touched `reference-index.md` rows.

## Rebuttal Addendum

Claude's connector normalization, planner behavior, temporary-config lifecycle, and shared-predicate placement all fit the live ownership boundaries, so those parts should be carried into synthesis. The disagreement is narrower: whether placeholder-backedness should be an explicit typed fact, and whether failed Wrangler invocation evidence belongs in the implementation contract.

I do not accept deriving control state from `authoritative_dns.observed_target`. Claude correctly notices that filtering the collector to A/AAAA/CNAME records would remove unrelated TXT values, but the proposed `split(",")` plus `every(...)` still makes a display string serve as a latent union discriminator. The live contract already models the authoritative observation as structured fields, and the classifier plus certificate-pack gate both need to branch on the same semantic distinction. Adding `placeholder_backed: boolean` to that object is the smallest change that makes the two legal modes explicit and prevents later formatting changes or mixed observed values from silently changing readiness behavior. The required schema edits are contract propagation, not avoidable scope: both evidence schemas deliberately mirror `CustomDomainReadiness` with `additionalProperties: false`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`); `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.authoritativeDnsReadiness`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (`$defs.authoritativeDnsReadiness`)

The peer's proposed web-record-only authoritative observation is still useful and should be adopted independently. It makes `observed_target` truthful by excluding TXT and other non-routing records, while explicit `placeholder_backed` records why an observation is accepted. For mixed placeholder plus genuine-conflict sets, the planner should continue preserving placeholders and deleting conflicts per record; after deletion, the collector can set `placeholder_backed` only when the remaining web-record set is non-empty and entirely placeholder-backed. This preserves Claude's fail-closed `every` semantics without hiding them inside a serialized string. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`buildCutoverPlan`, `createGoLiveReadinessDependencies`)

The more serious omission is failed Wrangler diagnostics. The planning brief locks that error evidence must carry the Wrangler invocation record, but Claude's position covers only `finally` cleanup. The runner appends the redacted failed invocation before raising, while `runGoLive` copies invocations only after a successful `await wrangler.text(...)`; the outer failure writer therefore cannot currently receive that record, and `DeployError` plus its strict schema cannot represent it. Synthesis should explicitly require retaining the runner across the failure boundary and adding optional `wrangler_invocations` to `DeployError`, `deploy-error.schema.json`, and `writeFailure`, with a failure-path schema test. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`runOnce`, `run`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runGoLive`, `writeFailure`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`DeployError`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (top-level contract)

Accordingly, the synthesis should merge Claude's precise web-record filtering and mixed-zone tests with Codex's explicit readiness discriminator and failed-invocation evidence changes. That produces a slightly wider schema diff, but it is the lowest net-complexity design because every branch consumes typed state, evidence remains truthful, and the operator-locked diagnostics requirement is actually satisfied.

### Round 2 - response to Claude's rebuttal

Claude is correct that my independent position's `records.some(...)` rule is unsafe for the hostname-level `placeholder_backed` fact. I withdraw that aggregation rule. The collector must first restrict the name-scoped response to A/AAAA/CNAME web records, then set `placeholder_backed` only when that set is non-empty and every content value is a recognized placeholder. `matches_expected` may be true for either a direct Worker target or that all-placeholder state. A mixed placeholder plus conflicting-origin set therefore remains unaccepted until the planner removes the conflict, while a direct Worker-target record mixed with placeholders remains on the normal CNAME-convergence lane because `placeholder_backed` is false. The planner still applies the value predicate per record, preserving placeholders and deleting genuine conflicts. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`isApexWebRecord`, `buildCutoverPlan`, `createGoLiveReadinessDependencies`)

With that correction, the explicit-field fork is effectively resolved. Claude accepts `placeholder_backed` as the more evolution-proof contract when it carries the fail-closed semantics above, and I accept Claude's web-record filtering and mixed-zone constraint. The implementation should export both the normalized value predicate and one non-empty/all-placeholder aggregation helper from `domain-readiness.ts`; `deploy-core.ts` should pass the filtered web-record contents to that helper once, use the result for both `placeholder_backed` and placeholder acceptance, and keep `observed_target` as evidence from the same filtered set. `classifyReadiness` and `collectCustomDomainReadiness` can then consume the required boolean directly rather than parse the serialized observation. This preserves one semantic definition while respecting the existing dependency direction from `deploy-core.ts` into `domain-readiness.ts`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (imports and `createGoLiveReadinessDependencies`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`normalizeReadinessTarget`, `classifyReadiness`, `collectCustomDomainReadiness`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`CustomDomainReadiness`)

Claude also fully resolves the failed-Wrangler evidence disagreement by adopting the operator-locked requirement. One implementation detail should be stated precisely in synthesis: `deploy-error.schema.json` cannot currently reuse a local `$defs.wranglerInvocation` because that definition exists only in `deploy-log.schema.json`. The error schema therefore needs an equivalent local definition (or an already-supported shared-schema reference, which these live schemas do not presently use), plus optional top-level `wrangler_invocations`; `DeployError` and `writeFailure` must mirror it, and `runGoLive` must retain the runner's redacted invocation array across the thrown deploy call. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.wranglerInvocation`); `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (top-level contract and `$defs`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`runOnce`, `run`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`writeFailure`, `runGoLive`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`DeployError`)

Round 2 therefore leaves no substantive planning fork: synthesize the explicit required discriminator with non-empty/all-placeholder web-record semantics, preserve the existing stale-resolver ordering and normal CNAME lane, and include failure-path invocation evidence alongside guaranteed temp-file cleanup. The earlier `some(...)` wording in Codex's independent position is superseded by this addendum and must not enter the canonical plan.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Added Codex's detailed independent planning position from the canonical brief and grounded live deploy surfaces, with newly found contract gaps recorded in the canonical plan; rebuttal remains pending.
- 2026-07-11: Added planning rebuttal round 1 against Claude's independent position; accepted its web-record filtering and mixed-zone coverage, retained the explicit placeholder discriminator, and restored the omitted failed-Wrangler evidence requirement.
- 2026-07-11: Added planning rebuttal round 2 against Claude's rebuttal; withdrew `some(...)` aggregation, converged on an explicit discriminator with non-empty/all-placeholder web-record semantics, and clarified the local deploy-error invocation schema requirement.
