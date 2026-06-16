# Position

The defect is real, systemic, and correctly scoped by the seed: `runGoLive` ends in a single `checkLiveness("https://${canonical_host}/")` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:373`), and `checkLiveness` (`deploy-core.ts:201`) is one `fetch` with retry that collapses DNS, resolver-cache, TLS/SNI, and route-serving failures into a single `WORKERS_DEV_LIVENESS_FAILED`/`LIVENESS_HTTP_ERROR` with no diagnostic context. The only DNS the lane touches is `client.dnsRecords(zone_id, hostname)` (`deploy-core.ts:346`), a *pre-mutation* Cloudflare-API record-shape preview — not a post-cutover resolver-convergence proof. So the framework genuinely cannot tell "the request never reached Cloudflare" from "Cloudflare edge has no usable certificate," which is exactly the misdiagnosis the seed describes.

I support building the layered evaluator. My strong opinion is about *where the layers live* and *how failure is reported*, because the host codebase has firm conventions that decide this.

The single most important design choice: **gather all reachable layers into structured evidence first, then classify and halt** — never halt at the first failed probe. The existing go-live is halt-on-first-failure, which is precisely what produced an evidence-poor verdict. The seed's whole point is evidence-before-classification, so the evaluator must invert that order: collect authoritative DNS, every resolver's answer, the SNI peer cert, and the route results, write them, and only then raise the layer-specific halt.

# Recommended Direction

Build one new pure-plus-IO library and keep `cf-rest.ts` a pure Cloudflare-REST client.

1. **`scripts/libraries/domain-readiness.ts`** — owns the non-REST probes and the classifier.
   - *Pure classifier* (`classifyReadiness(facts): ReadinessVerdict`) with zero IO, so the four required scenarios are plain unit tests over fact objects. This matches how the codebase already separates pure logic from connectors (e.g. `normalizeBuildStatus` in `cf-rest.ts` is a pure function tested directly).
   - *IO collectors*: DNS-over-HTTPS against `1.1.1.1`/`8.8.8.8`/`9.9.9.9` via `fetch` to their DoH JSON endpoints; the system/default resolver via `node:dns/promises` (Bun-supported); TLS SNI peer-certificate read via `node:tls.connect` (subject/SAN/issuer/valid-to); declared-route `fetch` over the normal public path.
   - A `dry_run` arm that returns `{ skipped: true, reason }`, mirroring the existing `HttpLivenessCheck` skip union so the schema and test seam stay uniform.

2. **`cf-rest.ts`** — add only the genuinely-REST piece: `listCertificatePacks(zoneId)` hitting `GET /zones/{zone_id}/ssl/certificate_packs?status=all`, with a dry-run result and a readiness-specific halt. DoH/SNI do **not** belong here; they aren't `api.cloudflare.com` calls and putting them here would break the client's single responsibility.

3. **Ordered layers, gather-then-classify**: authoritative DNS (read zone truth via the existing `dnsRecords`) → recursive convergence (default resolver vs. the three public resolvers; flag any resolver whose answer is a non-Cloudflare target and name it + the observed stale target) → TLS SNI/SAN coverage of the canonical host (only meaningful once DNS has converged) → declared-route HTTP 200 over the public path. Certificate-pack introspection is a *terminal branch only*: run it solely after DNS convergence is proven and the edge still fails SNI; if the deploy token lacks Zone SSL scope, record "cert-pack introspection unavailable: token scope" as evidence rather than halting — a scope gap must never read as a certificate failure.

4. **Evidence + schema**: add a `CustomDomainReadiness` discriminated record in `contracts.ts` with sub-records for authoritative DNS, per-resolver answer (`resolver_id`, `observed_target`, `is_stale`), SNI cert (`subject`, `san[]`, `issuer`, `covers_host`), and per-route HTTP (`path`, `status`); attach it as an **optional** `readiness` field on `GoLiveEvidence`. Extend the `deploy-log.schema.json` go-live branch to declare it (the branch is `additionalProperties: false`, so every new key must be declared) and keep it optional so existing evidence still validates.

5. **Halt codes in lockstep**: add layer-specific codes (`DNS_RESOLVER_STALE`, `DNS_CONVERGENCE_PENDING`, `EDGE_CERTIFICATE_UNREADY`) to `halt-codes.ts`, mirror them into `deploy-error.schema.json` `error_code.enum` and `kit/quickref.md`. The `deploy error schema halt enum matches runtime halt codes` test (`test/deploy-core.test.ts:608`) enforces all three move together — this is a hard gate, not optional hygiene.

6. **Route surface — consume, don't redefine**: take the production-route declaration from the sibling seed's `worker.liveness_routes` surface (`issues/deploy-liveness-root-assumption.md`). Defining a second route field here would be a parallel path the host codebase doesn't need. If the sibling hasn't landed, the readiness evaluator should default to the canonical-host `/` probe (current behavior) and gain route awareness when that field exists.

# Risks

- **`node:tls` / `node:dns` availability and determinism under test.** The SNI and system-resolver probes are real network/DNS IO. They must be injectable (pass collectors in, like `repo-provision.ts` injects `git`/`client`) so tests stay offline and deterministic. Risk: a naive implementation hard-codes `tls.connect`/`dns.resolve` and becomes untestable. Mitigation: dependency-inject the collectors; the pure classifier carries all the asserted logic.
- **DoH "authoritative DNS" ambiguity.** "Cloudflare authoritative DNS" could mean the zone records (already available via `dnsRecords`) or a direct authoritative-NS query. Cheapest correct reading: zone truth via `dnsRecords` is the authoritative baseline; resolver answers are compared against the *Cloudflare-edge expectation* (proxied → Cloudflare IP ranges), and a resolver returning a non-Cloudflare target is the stale signal. Over-engineering a full authoritative-NS walk is a YAGNI risk.
- **Schema back-compat.** If `readiness` is added as required (not optional) on the go-live branch, every historical go-live evidence file fails validation. Must be optional. The `additionalProperties: false` constraint makes this a real, easy-to-miss trap.
- **Token-scope false positives.** If cert-pack introspection halts on a 403 from a scope-limited token, the lane reintroduces exactly the misdiagnosis (a non-certificate problem reported as certificate trouble). Skip-with-evidence is mandatory, not a nicety.
- **Coupling/sequencing with the sibling seed.** If both seeds touch `project-deploy.schema.json` and `deploy-core.ts`'s go-live tail concurrently, they will collide. The interface (`worker.liveness_routes`) must be agreed once; ideally the route seed lands first, or this seed treats the field as optional and additive.
- **Edge-pinned probes leaking into success.** A tempting "fix" is `curl --resolve`-style edge pinning to make the check pass. The seed explicitly forbids that as final evidence; the evaluator's success path must use the normal public resolver path only.

# Simpler Alternative

If the full four-layer evaluator is judged too large for one issue, the minimum that still kills the misdiagnosis is a **two-layer pre-check**: (1) compare the system/default resolver answer against the public-resolver/Cloudflare-edge answer for each custom domain, and (2) only if they agree, run the existing canonical-host `fetch`. A disagreement halts with `DNS_RESOLVER_STALE` naming the resolver and observed target. This delivers acceptance criteria 2–3 and 5 (the stale-resolver misdiagnosis and the no-cert-deletion guarantee) with one new collector and one halt code, deferring SNI/SAN introspection and cert-pack branching to a follow-up. I do **not** recommend stopping there — SNI evidence is what distinguishes "DNS converged but edge cert missing" — but if scope must be cut, the resolver-divergence layer is the highest-value slice and should ship first.

# Checklist

- [ ] Confirm Fork A: `domain-readiness.ts` owns DoH/SNI/route; `cf-rest.ts` gains only `listCertificatePacks`.
- [ ] Confirm Fork B: authoritative baseline = zone truth via `dnsRecords`; system resolver via `node:dns/promises`; public resolvers via DoH `fetch`.
- [ ] Confirm Fork C: gather-then-classify, not halt-on-first-probe.
- [ ] Confirm Fork D: cert-pack scope gap → skip-with-evidence, never a certificate halt.
- [ ] Confirm Fork E: consume sibling `worker.liveness_routes`; no parallel route field; default to `/` when absent.
- [ ] Pure `classifyReadiness` with injected collectors for offline tests.
- [ ] Optional `readiness` on `GoLiveEvidence`; go-live schema branch extended and still back-compatible.
- [ ] New halt codes mirrored across `halt-codes.ts` + `deploy-error.schema.json` enum + `kit/quickref.md`; lockstep test green.
- [ ] Four required scenarios + back-compat validation test.
- [ ] SKILL.md `validation/custom-domain-liveness` contract rewritten from "fetch root, require 200" to the layered model.
- [ ] `bun run hooks:typecheck` and the skill test suite pass.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-16 — Initial independent planning position written from the planning brief and live grounding pass; `codex.md` not read (still pending). — Claude
