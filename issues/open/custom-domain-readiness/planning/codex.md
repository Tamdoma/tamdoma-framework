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

Pending rebuttal against Claude's independent planning position.

## Addendum Log

- 2026-06-16 - Codex initial independent planning position written from `planning/plan.md` and grounded live deploy surfaces, without reading Claude's consultant file. - Codex
