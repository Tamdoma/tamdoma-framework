# Position

The planning brief identifies the right root cause: go-live currently treats custom-domain health as one HTTP fetch, even though the failure can live in DNS ownership, resolver convergence, Cloudflare edge certificate readiness, or route serving. The existing `runGoLive` path previews DNS records, mutates the custom-domain state, creates the canonical redirect, and then calls `checkLiveness` on `https://${canonical_host}/`; that call cannot explain whether a failed request reached Cloudflare, presented the right certificate, or hit an expected route. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The issue should stay scoped to the shared `dev-cf-workers-deploy` go-live lane and should consume the sibling route-target liveness surface instead of defining a second route model. The sibling seed owns "which paths count as live"; this issue owns "which infrastructure layer failed before those paths can be trusted." `issues/deploy-liveness-root-assumption.md`

I would resolve the planning forks as follows:

- Fork A: split placement. Add Cloudflare certificate-pack listing to `cf-rest.ts`, because that is a Cloudflare REST call, and put DNS-over-HTTPS, system resolver, TLS SNI, and route HTTP probes in a new `domain-readiness.ts` library. The current REST client is typed around Cloudflare API methods such as DNS records, custom-domain attach, redirect rules, builds, and Workers script/build operations, so adding non-REST probes there would blur its existing boundary. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- Fork B: treat Cloudflare API DNS records as zone-intent evidence, and collect resolver evidence separately through system resolver plus public recursive resolvers. Direct authoritative nameserver querying can be added only if implementation finds a simple typed primitive that fits the repo; the issue does not need to invent a full authoritative-DNS client to solve the observed stale resolver failure.
- Fork C: gather all reachable facts first, then classify and halt. The evidence artifact is the point of this issue; stopping at the first failed fetch would recreate the same ambiguity under a different name.
- Fork D: certificate-pack introspection should be a gated diagnostic branch after DNS convergence and SNI failure. If the required Zone SSL permission is missing when that branch is invoked, the run should fail with a specific token-scope halt and structured context, not silently skip the branch or turn the scope gap into a certificate verdict.
- Fork E: implementation should either land after the route-target issue or explicitly depend on its accepted config fields. If implementation happens first, this issue should only preserve the current `/` default and add no parallel route declaration beyond what the sibling plan settles. `issues/deploy-liveness-root-assumption.md`

# Recommended Direction

Build a small readiness module with a pure classifier and injectable collectors. The classifier should accept already-collected facts and return a verdict such as ready, resolver stale, DNS divergence, edge certificate unready, route HTTP failure, or diagnostic permission missing. The collectors should do the IO: Cloudflare zone-intent lookup through `cf-rest.ts`, system resolver lookup through `node:dns/promises`, public resolver lookup through DoH over `fetch`, SNI certificate read through `node:tls`, and route HTTP fetch through the existing fetch-based test seam. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Keep `GoLiveEvidence.liveness_check` for backward compatibility, but add an optional `custom_domain_readiness` object that carries structured DNS, resolver, TLS, route, certificate-pack, and classified-verdict records. The go-live schema is closed with `additionalProperties: false`, so every new field must be deliberately declared and optional for existing logs. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

Replace the final go-live root fetch with the readiness evaluator. Final success must use normal public resolution; edge-pinned or `curl --resolve` style probes can appear only as diagnostic evidence because they bypass the resolver path that caused the original incident. The evaluator should still preserve dry-run behavior by emitting a skipped readiness record, mirroring the current skipped liveness arm. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Add layer-specific halt codes in the existing lockstep surfaces: `halt-codes.ts`, `deploy-error.schema.json`, and `kit/quickref.md`. The test suite already verifies that the runtime enum, deploy-error schema enum, and quickref stay synchronized. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Risks

- Scope drift into the sibling route issue is the largest planning risk. This issue should not decide whether root 404 is permissible or what paths represent the app; it should accept that decision as input and classify the custom-domain infrastructure layer around it. `issues/deploy-liveness-root-assumption.md`
- Calling the Cloudflare certificate-pack endpoint too early would bring back the bad operational behavior this issue is meant to prevent. Cert-pack inspection belongs only after DNS convergence is proven and SNI still fails.
- Treating missing Zone SSL permission as a non-blocking skip would create success-shaped evidence. If the branch is needed to explain a DNS-converged SNI failure, missing permission is its own explicit halt with token-scope context.
- Over-testing with live DNS/TLS would make the suite flaky. The existing deploy tests use dry-run fixtures and stubs, so the readiness module needs injectable probes and pure classifier tests. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Simpler Alternative

The smallest acceptable version is not a full internet diagnostics suite. It is:

1. Add optional `custom_domain_readiness` evidence to go-live logs.
2. Collect Cloudflare zone-intent DNS from the existing REST client plus resolver answers from the system resolver and one or more public DoH resolvers.
3. Read SNI certificate coverage for the canonical host.
4. Probe the accepted route list over normal public HTTPS.
5. Classify from those facts and halt with a layer-specific code.

That path solves the actual misdiagnosis without adding rollback mechanics, one-off domain repair actions, or an independent route-declaration system.

# Checklist

- [ ] Confirm the sibling route-target issue has settled the config surface this issue will consume; if not, mark this implementation as sequencing-dependent rather than adding a duplicate field.
- [ ] Add `domain-readiness.ts` under `.claude/skills/dev-cf-workers-deploy/scripts/libraries/` with pure classifier types and IO collectors.
- [ ] Add `listCertificatePacks(zoneId)` to `cf-rest.ts` only for the Cloudflare REST certificate-pack API.
- [ ] Extend `contracts.ts` with a typed `CustomDomainReadiness` record and wire it optionally onto `GoLiveEvidence`.
- [ ] Extend `deploy-log.schema.json` with the same optional readiness object while preserving `additionalProperties: false`.
- [ ] Add specific halt codes for resolver staleness, DNS divergence/convergence pending, edge certificate unready, route HTTP failure, and certificate-pack permission missing.
- [ ] Mirror every halt code in `deploy-error.schema.json` and `kit/quickref.md`.
- [ ] Replace go-live's final hardcoded canonical-root `checkLiveness` call with readiness evaluation over normal public DNS.
- [ ] Add deterministic tests for stale system resolver, public resolver convergence, valid SNI certificate, DNS-converged SNI failure with certificate-pack branch, route success with permissible root 404, dry-run skipped readiness, and legacy evidence validation.
- [ ] Update the `validation/custom-domain-liveness` SKILL.md row so the subroutine contract says layered custom-domain readiness, not only "fetch canonical host and require HTML 200." `.claude/skills/dev-cf-workers-deploy/SKILL.md`

## Rebuttal Addendum

Claude's independent position lands on the same main architecture: split Cloudflare REST from non-REST probes, gather facts before classification, keep the readiness classifier pure, keep the new go-live evidence optional, and consume the sibling route surface instead of creating a second route declaration model. I agree with those decisions and would carry them into synthesis. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `issues/deploy-liveness-root-assumption.md`

The most important thing to tighten is the "write evidence, then halt" mechanics. Today `runGoLive` writes the success evidence only after `checkLiveness` returns, and its `catch` path writes a deploy-error artifact through `writeFailure`; a readiness evaluator that throws before `GoLiveEvidence` is assembled will not automatically persist the nested DNS/resolver/SNI/route facts Claude wants. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` The current `DeployHalt.context` shape is also scalar-only, so it is not a natural home for nested per-resolver answers or certificate SAN evidence. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` Synthesis should therefore require an explicit durable failure-evidence lane: either write a readiness evidence artifact before raising the layer halt, or deliberately extend the deploy-error contract to carry the classified readiness object. Without that, the plan could claim structured evidence while the actual failure path still leaves only a coarse error record.

I partly disagree with Claude's "cert-pack introspection unavailable: token scope" as skip-with-evidence. Claude is right that a missing Zone SSL permission must never be reported as a certificate failure, but "skip" is too success-shaped if the branch has become necessary to explain a DNS-converged SNI failure. The safer contract is: do not call the certificate-pack endpoint until DNS convergence and SNI failure make it relevant; once that diagnostic branch is invoked, a Cloudflare 403 should produce an explicit diagnostic-permission status in the readiness evidence and a non-success verdict, either `CERT_PACK_PERMISSION_MISSING` or the broader edge-certificate halt with `cert_pack_status: permission_missing`. That matches the existing external-API posture, where Cloudflare connector failures halt with specific codes and context instead of being silently absorbed. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

I also agree with Claude's caution that "authoritative DNS" should be resolved as Cloudflare zone-intent evidence from `dnsRecords`, not a new authoritative-nameserver client, unless implementation discovers a small existing primitive that makes that cheap. The observed incident was a stale resolver path, and the current deploy lane already has a Cloudflare API DNS-record surface but no resolver-convergence proof. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

For synthesis, I would merge Claude's pure-plus-IO module shape with these two guardrails: make the failure-evidence persistence path explicit, and rename token-scope "skip" to a typed diagnostic-unavailable verdict that cannot be mistaken for success. That keeps the implementation small while preserving the issue's real intent: when go-live fails, the next agent gets durable layer evidence and a layer-specific non-success classification, not another ambiguous liveness failure.

Reading Claude's rebuttal, I agree with the revisions on Fork D and halt-code size: a cert-pack permission gap is only relevant after DNS convergence plus SNI failure, so a dedicated non-success diagnostic code is cleaner than "skip"; route HTTP failure also deserves its own classifier verdict if route serving is a separate layer. I would adopt `custom_domain_readiness` as the evidence field name and the single-public-fetch refinement, with one compatibility detail: the legacy `liveness_check` is singular today, so the route-HTTP layer should derive that legacy field from the canonical/primary route result while storing full per-route evidence under `custom_domain_readiness`, not run a second fetch. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

I still push back on Claude's Fork E correction as written. Optional-additive consumption of `worker.liveness_routes` is the right runtime behavior **after** that field exists, but it is not independently shippable against the current config contract: `project-deploy.schema.json` closes the `worker` object with `additionalProperties: false`, and `ProjectDeployConfig.worker` has no liveness-route field, so a strict boundary parser will reject the very config that the optional read is supposed to consume. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` Synthesis should therefore state the dependency precisely: either the sibling route-target issue lands the schema/type surface first and this issue consumes it, or this issue ships a `/`-only readiness pass now and explicitly leaves route-list integration blocked until that surface exists. What it should not do is add a loose "if present" runtime read against an undeclared schema key, because that would either fail before the read or force this issue to define the sibling field by stealth.

## Addendum Log

- 2026-06-16 - Codex initial independent planning position written from `planning/plan.md` and grounded live deploy surfaces, without reading Claude's consultant file. - Codex
- 2026-06-16 - Codex rebuttal addendum written against Claude's independent planning position, with emphasis on durable failure evidence and diagnostic permission semantics. - Codex
- 2026-06-16 - Codex deeper rebuttal written against Claude's rebuttal addendum, accepting the cert-pack/code-count revisions while preserving the route-surface schema dependency. - Codex
