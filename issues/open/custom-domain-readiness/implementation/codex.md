# Position

The implementation should not execute from the current `implementation/plan.md` as-is, because that file is still a scaffold while the synthesized planning brief already contains the real execution contract. The first implementation-phase outcome should be to migrate the planning decision into a complete execution brief, then implement the code from that migrated brief. The planning decision is technically sound: the root cause is a lossy go-live tail that turns DNS, resolver, TLS/SNI, and route HTTP failures into one `checkLiveness` result, and the live go-live path still does exactly that through a single canonical-host fetch after DNS/domain/redirect work. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I agree with the planning synthesis that the smallest correct implementation is a deploy-local readiness module plus narrow extensions to the existing contracts, schemas, REST client, and tests. The new module should separate pure classification from injected IO collectors, because the existing tests already use dry-run fixtures, `globalThis.fetch` stubs, and explicit dependency injection patterns for repo provisioning; that gives us deterministic coverage without live DNS, TLS, or Cloudflare mutation. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`

# Recommended Direction

Start by rewriting `implementation/plan.md` from "pending planning approval" into an execution-grade plan that directly carries forward the synthesized checklist, especially the durable failure-evidence lane. Then implement in this order:

1. Add `scripts/libraries/domain-readiness.ts` with pure types/functions first: collected facts, per-layer verdicts, `CustomDomainReadiness`, and `classifyReadiness(facts)`. The classifier should return a verdict and never throw for ordinary layer failures, because the current failure path only writes `DeployError` and would otherwise lose nested readiness facts. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
2. Add injected collectors after the pure core: Cloudflare zone-intent facts from existing `dnsRecords`, resolver facts from `node:dns/promises` plus DoH over `fetch`, TLS SNI facts from `node:tls`, and route HTTP facts from the normal public canonical URL. This keeps non-REST probes out of `cf-rest.ts`, whose current surface is Cloudflare API methods only. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
3. Add only the certificate-pack listing method to `cf-rest.ts`, because that is a real Cloudflare REST call and belongs with the existing zone/account request wrapper and Cloudflare transport error mapping. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/_shared/libraries/cf-transport/`
4. Extend `contracts.ts`, `deploy-log.schema.json`, and `deploy-error.schema.json` together. `GoLiveEvidence` should gain optional `custom_domain_readiness`, retain `liveness_check`, and derive that legacy field from the primary route result rather than performing a second public fetch. Failure artifacts should gain optional `custom_domain_readiness` too, because `DeployHalt.context` is intentionally scalar-only and should not become the carrier for nested resolver/SAN/route evidence. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
5. Replace the final `checkLiveness("https://${canonical_host}/")` call in `runGoLive` with the readiness evaluator and a persist-then-halt flow. On success, write the normal go-live evidence; on a non-success readiness verdict, write a deploy-error artifact that carries both the halt code and the readiness object, then throw the layer-specific halt. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
6. Add halt codes only for classifier verdicts that are actually emitted, and update `halt-codes.ts`, `deploy-error.schema.json`, and `kit/quickref.md` in lockstep because the existing test asserts the runtime enum, schema enum, and quickref all match. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
7. Do not add `worker.liveness_routes` or `worker.root_404_permitted` in this issue. The current project config schema closes `worker` with `additionalProperties: false`, and the current `ProjectDeployConfig.worker` type has no route field, so multi-route consumption must wait for the sibling route-target issue to land the schema and type surface. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `issues/deploy-liveness-root-assumption.md`

# Risks

- The largest implementation risk is accidentally preserving the lossy failure path. If the classifier throws, or if `writeFailure` still writes only the scalar `DeployError`, this issue can appear to have new diagnostics while still dropping the evidence that matters. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- The second risk is schema drift. Both deploy evidence schemas use `additionalProperties: false`, so every new evidence key must be declared deliberately and existing evidence without readiness must remain valid. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- The third risk is scope bleed into the sibling route-target issue. A loose runtime read of route fields would either fail schema validation before the read or force this issue to define the sibling field indirectly. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- The fourth risk is overfitting to Cloudflare REST. Resolver, DoH, TLS SNI, and route HTTP checks are not Cloudflare REST operations, so putting them on `cf-rest.ts` would make the transport abstraction muddy and harder to test. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- The fifth risk is halt-code sprawl. The codebase already has a lockstep enum/schema/quickref test, so new codes should be few, emitted by real classifier branches, and covered by targeted tests. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Simpler Alternative

The simpler acceptable implementation is a `/`-only readiness evaluator for go-live that records zone DNS intent, resolver convergence, TLS SNI coverage, and canonical-root HTTP in `custom_domain_readiness`, persists that object on both success and failure, and leaves declared multi-route support completely untouched until the sibling issue lands. That is enough to prevent the destructive certificate-pack misdiagnosis, because it proves whether the normal resolver path reached Cloudflare before any certificate remediation is considered. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `issues/deploy-liveness-root-assumption.md`

I would not implement a lighter patch that only renames `LIVENESS_HTTP_ERROR` or adds resolver details to halt context. That would leave the success-only `GoLiveEvidence` path and scalar-only `DeployHalt.context` as the actual storage model, so the durable evidence problem would remain. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into an execution brief that carries forward the planning synthesis before any code execution begins.
- [ ] Add `domain-readiness.ts` with pure discriminated types and a non-throwing classifier.
- [ ] Add injected collectors for zone-intent DNS, recursive resolver answers, DoH answers, TLS SNI certificate details, and route HTTP.
- [ ] Add `listCertificatePacks(zoneId)` to `cf-rest.ts` and use it only after DNS convergence is proven and SNI fails.
- [ ] Extend `contracts.ts` with `CustomDomainReadiness` and optional `custom_domain_readiness` on `GoLiveEvidence` and `DeployError`.
- [ ] Extend `deploy-log.schema.json` and `deploy-error.schema.json` without breaking legacy evidence validation.
- [ ] Update `writeFailure` so a classified readiness verdict can be persisted in the deploy-error artifact.
- [ ] Replace go-live's final `checkLiveness` call with the evaluator and persist-then-halt flow.
- [ ] Keep `DeployHalt.context` scalar-only.
- [ ] Add layer-specific halt codes in runtime/schema/quickref lockstep.
- [ ] Keep this issue off the sibling route-config surface; probe canonical `/` only until route fields exist in schema and type.
- [ ] Cover stale resolver, successful SNI, DNS-converged edge-cert failure, cert-pack permission missing, durable failure evidence, dry-run skipped readiness, and back-compat evidence validation in tests.
- [ ] Update `SKILL.md` so `validation/custom-domain-liveness` describes layered readiness instead of a single HTML 200 fetch.

## Rebuttal Addendum

Claude's implementation position is directionally strong, especially on the same load-bearing point this issue cannot afford to miss: structured readiness evidence must reach the failure artifact, because `writeFailure` currently writes only scalar `DeployError` fields and `runGoLive` only writes `GoLiveEvidence` after the single liveness check succeeds. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

I would accept Claude's `ReadinessHalt extends DeployHalt` carrier as a reasonable implementation option, with one constraint: it should stay a narrow go-live/readiness carrier and not become a general pattern for nested halt context. The planning synthesis already chose to keep `DeployHalt.context` scalar-only, and the current halt type confirms that constraint. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

My only material correction is sequencing. Claude's position moves straight into contracts and schema edits, but the current `implementation/plan.md` is still a scaffold. Before code execution, the implementation phase should first migrate the synthesized `planning/plan.md` decision into the canonical implementation brief so `implement-issue` has one authoritative execution contract instead of consulting a planning synthesis plus two consultant files. `issues/open/custom-domain-readiness/implementation/plan.md` `issues/open/custom-domain-readiness/planning/plan.md`

I also want the cert-pack permission branch phrased precisely. Returning `permission_missing` from the cert-pack path is correct only if the return type is an explicit diagnostic union consumed by the readiness classifier, and only for the terminal cert-pack introspection branch. Other Cloudflare REST calls should keep the existing typed halt behavior through the shared transport path; this issue should not turn ordinary REST authorization failures into non-errors. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/_shared/libraries/cf-transport/`

Finally, I agree with Claude that deriving `liveness_check` from the primary route result is important. The implementation brief should spell out that this means one normal-public-path route fetch feeds both the legacy `liveness_check` and the new readiness route evidence; no second canonical-host fetch, no edge-pinned success signal, and no route-list fields until the sibling issue lands the closed schema/type surface. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`

## Addendum Log

- 2026-06-16 — Scaffold created during import. — Claude
- 2026-06-16 - Codex initial independent implementation position written from the synthesized planning decision and live deploy surfaces. - Codex
- 2026-06-16 - Codex implementation rebuttal written against Claude's independent position; accepted the narrow readiness halt carrier, kept implementation-plan migration first, and constrained cert-pack permission handling to the terminal diagnostic branch. - Codex
