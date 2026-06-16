# Planning Brief — Custom Domain Readiness

Seed: `issues/custom-domain-readiness.md`
Coordinates with: `issues/deploy-liveness-root-assumption.md` (route-target liveness contract)

## User Intent Snapshot

- **Requested change:** Give the Cloudflare Workers go-live lane a layered custom-domain readiness evaluator that records DNS, resolver, TLS/SNI, and per-route facts as separate structured evidence, and classifies a failure by the layer that actually broke before any remediation is recommended.
- **Outcome sought:** A failed public HTTPS check tells the next agent *which* surface failed — stale resolver cache, Cloudflare authoritative DNS, TLS certificate at the edge, or route serving — instead of collapsing all four into one ambiguous "liveness failed."
- **Why this matters now:** The `lp.reliableclinicalexperts.com` go-live was misdiagnosed as a stuck Cloudflare certificate pack when the real cause was a stale local resolver still pointing at `hostedc40.carrierzone.com`. The framework steered toward destructive certificate remediation it should never have suggested.
- **Constraints and exclusions:** No one-off DNS/resolver-cache edits to the live landing page. No certificate-pack deletion/recreation unless DNS convergence is already proven and the edge still fails SNI. `curl --resolve`/edge-pinned probes are diagnostic only, never final success evidence. Existing projects without the new fields keep current behavior. Do not duplicate the route-target liveness contract owned by the sibling root-assumption seed.
- **Decision trigger:** Both planning consultant files carry substantive independent positions plus rebuttal addendums, the planning forks below are resolved, and the operator approves moving to implementation planning.

## Scope

In scope (the shared `dev-cf-workers-deploy` primitive only):

- A readiness evaluator that classifies custom-domain go-live health in ordered layers (authoritative DNS → recursive resolver convergence → TLS SNI/SAN → declared route HTTP).
- New structured evidence fields on `GoLiveEvidence` and the `deploy-log.schema.json` go-live branch for each layer.
- New layer-specific halt codes (DNS-stale, DNS-divergence, certificate/edge readiness) so the failing layer is named.
- A gated, *later* certificate-pack introspection branch (`GET /zones/{zone_id}/ssl/certificate_packs?status=all`) that only runs after DNS convergence is proven, behind explicit Zone SSL token scope.
- The minimal project-config surface needed to declare production routes for custom-domain readiness, reusing whatever the sibling seed introduces rather than inventing a parallel field.
- SKILL.md subroutine contract update for `validation/custom-domain-liveness`.

## Non-Goals

- The route-target liveness contract (which routes to probe, root-404 permitted, unifying bring-up + go-live on one probe surface). That is the sibling seed `issues/deploy-liveness-root-assumption.md`. This seed consumes the route list; it does not own defining it.
- Any live mutation of `lp.reliableclinicalexperts.com` DNS or resolver cache.
- Build-trigger UUID recovery, prep→consume schema drift, cutover rollback mechanics.
- Bring-up liveness (`workers_dev_url`) changes — readiness classification is a go-live (custom-domain) concern.

## Deliverables

- A readiness module under `.claude/skills/dev-cf-workers-deploy/scripts/libraries/` (e.g. `domain-readiness.ts`) holding the layered evaluator and its pure classification logic.
- New REST/transport helpers as needed: certificate-pack listing on the existing `cf-rest.ts` client; DNS-over-HTTPS and TLS SNI probes (these are *not* Cloudflare REST calls and need a placement decision — see Decision Framing).
- `contracts.ts`: a `CustomDomainReadiness` evidence type and its sub-records (authoritative DNS, per-resolver answer, SNI certificate subject/SAN/issuer, per-route HTTP), wired onto `GoLiveEvidence`.
- `deploy-log.schema.json`: go-live branch extended with the readiness object (backward-compatible / optional so existing evidence stays valid).
- `project-deploy.schema.json`: the route-declaration surface (coordinated with sibling seed).
- New halt codes in `halt-codes.ts`, mirrored into `deploy-error.schema.json` `error_code.enum` and `kit/quickref.md` (the `deploy error schema halt enum matches runtime halt codes` test enforces all three stay in lockstep).
- Tests in `test/deploy-core.test.ts` (or a new readiness test file) covering the four required scenarios.
- SKILL.md subroutine row + `validation/custom-domain-liveness` contract text.

## Inputs Reviewed

- Seed `issues/custom-domain-readiness.md` (this issue's source).
- Sibling seed `issues/deploy-liveness-root-assumption.md` — confirms the route-target contract is owned there and must not be duplicated here; its Field Findings record the same misdiagnosis from the readiness angle.
- `deploy-core.ts` — `checkLiveness`, `runGoLive`, `dnsRecords` pre-mutation preview.
- `cf-rest.ts` — REST client surface (DNS records, custom-domain attach, canonical redirect; no cert-pack/SNI/resolver helpers).
- `contracts.ts` — `HttpLivenessCheck`, `GoLiveEvidence`, `ProjectDeployConfig`.
- `deploy-log.schema.json`, `project-deploy.schema.json`.
- `halt-codes.ts` + the schema/quickref lockstep test.
- `test/deploy-core.test.ts` — dry-run fixture model, `fetch` stubbing pattern.
- SKILL.md subroutine table.

## Findings

1. **One liveness fact, four failure surfaces.** `runGoLive` (`deploy-core.ts:373`) ends in a single `checkLiveness(`https://${canonical_host}/`)`. `checkLiveness` (`deploy-core.ts:201`) is one `fetch` with retry; a failure raises `WORKERS_DEV_LIVENESS_FAILED`/`LIVENESS_HTTP_ERROR` with no DNS, resolver, or certificate context. DNS, TLS, root-route, and route-serving failures are indistinguishable in the evidence.
2. **DNS is only previewed, never verified post-cutover.** `runGoLive` calls `client.dnsRecords(zone_id, hostname)` (`deploy-core.ts:346`) once, *before* mutation, purely to reject unexpected record types. It is a record-shape preview against the Cloudflare API — not a resolver-convergence or public-path check. Nothing queries authoritative or recursive DNS after attach.
3. **The REST client cannot express readiness.** `cf-rest.ts` exposes `dnsRecords`, `attachCustomDomain`, `createCanonicalRedirect`, builds wiring. There is no certificate-pack endpoint and no DNS-over-HTTPS/SNI helper. Cert-pack listing is a natural REST addition; DoH and TLS SNI are **not** Cloudflare REST calls and need a separate home.
4. **Evidence schema is closed.** `GoLiveEvidence`/`deploy-log.schema.json` (go-live branch, `additionalProperties: false`) store only `liveness_check` (the `HttpLivenessCheck` union). There is no slot for authoritative DNS, per-resolver answers, SNI subject/SAN/issuer, or per-route results. The schema's `additionalProperties: false` means new fields must be added deliberately and kept optional for back-compat.
5. **Halt codes are coarse and lockstep-guarded.** `HALT_CODES` has only `WORKERS_DEV_LIVENESS_FAILED`, `LIVENESS_HTTP_ERROR`, `DNS_CUTOVER_BLOCKED`. None distinguishes "stale resolver" from "edge has no matching cert." Adding codes requires editing `halt-codes.ts`, `deploy-error.schema.json` enum, and `kit/quickref.md` together — a test asserts all three match.
6. **Config has no route surface; the sibling seed introduces one.** `project-deploy.schema.json` `worker` has no liveness-route field. The root-assumption seed proposes `worker.liveness_routes` / `worker.root_404_permitted`. This seed should consume that surface, not define a competing one.
7. **Dry-run + fetch-stub is the established test seam.** Tests run `dry_run: true` and replace `globalThis.fetch`. The new evaluator must have a dry-run path (skip live DNS/TLS/HTTP) and be drivable by stubbed `fetch`/injected probes so the four required scenarios are deterministic and offline.

## Decision Framing

- **Fork A — Where do non-REST probes (DNS-over-HTTPS, TLS SNI) live?** Options: (1) a new `domain-readiness.ts` library that owns DoH + `node:tls` SNI + route fetch, keeping `cf-rest.ts` strictly Cloudflare-REST; (2) bolt them onto the `cf-rest.ts` client. The host pattern keeps `cf-rest.ts` a pure REST client, so (1) fits — but the cert-pack call *is* REST and belongs on `cf-rest.ts`. Likely answer: split — cert-pack on `cf-rest.ts`, DoH/SNI/route in `domain-readiness.ts`. Confirm in positions.
- **Fork B — Resolver identity for the "system default resolver."** The seed wants the *default/local* resolver compared against public resolvers. Public resolvers (1.1.1.1/8.8.8.8/9.9.9.9) are reachable via DoH over `fetch`. The system resolver needs `node:dns`/`node:dns/promises` (Bun-supported). Decide whether "authoritative DNS" is read via the existing Cloudflare REST `dnsRecords` (zone truth) or via querying the zone's authoritative nameservers directly.
- **Fork C — Halt vs. classify-and-continue.** When a layer fails, does the evaluator `halt` immediately with a layer-specific code (matching the existing halt-on-failure go-live model), or record full multi-layer evidence first and then halt? The seed wants *evidence then classification*, so the evaluator should gather all reachable layers, write structured evidence, and then halt with the failing-layer code — not halt at the first failed `fetch`.
- **Fork D — Certificate-pack token scope.** Cert-pack introspection needs Zone SSL + Certificates permissions; the Workers deploy token may lack them. Decide: skip-with-evidence when the token can't read packs (record "cert-pack introspection unavailable: token scope") vs. halt. Leaning skip-with-evidence so a scope gap never masquerades as a certificate failure.
- **Fork E — Scope coupling with the sibling seed.** Decide the integration contract: does this seed assume `worker.liveness_routes` already exists (sibling lands first), or define it defensively if absent? Sequencing affects whether this is independently implementable.

## Detailed Checklist

### Workstream 1 — Readiness evaluator (pure + IO split)
- [ ] Define ordered layers: authoritative DNS → recursive resolver convergence (default + 1.1.1.1/8.8.8.8/9.9.9.9) → TLS SNI/SAN coverage → declared-route HTTP.
- [ ] Pure classifier: given collected layer facts, return the failing layer + halt code (no IO in the classifier so it is unit-testable).
- [ ] IO collectors: DoH query, `node:dns` system-resolver query, `node:tls` SNI peer-cert read, route `fetch`.
- [ ] Dry-run path returns a `skipped` readiness record with a reason, mirroring `HttpLivenessCheck`'s skip arm.
- [ ] Gather-then-classify: collect all reachable layers before halting; never halt at first failed probe.

### Workstream 2 — REST + transport surface
- [ ] Add `listCertificatePacks(zoneId)` to `cf-rest.ts` using `GET /zones/{zone_id}/ssl/certificate_packs?status=all`, dry-run result included, mapped to a readiness-specific halt on failure.
- [ ] Decide + implement DoH/SNI placement per Fork A (likely `domain-readiness.ts`).
- [ ] Token-scope handling per Fork D (skip-with-evidence when cert-pack read is forbidden).

### Workstream 3 — Evidence contracts + schema
- [ ] `contracts.ts`: `CustomDomainReadiness` discriminated record with sub-types for authoritative DNS, per-resolver answer (resolver id + observed target + stale flag), SNI certificate (subject/SAN[]/issuer/covers-host), per-route HTTP (path/status), and the classified verdict.
- [ ] Wire `readiness` onto `GoLiveEvidence` (optional for back-compat).
- [ ] Extend `deploy-log.schema.json` go-live branch with the readiness object; keep it optional; preserve `additionalProperties: false` by declaring every new key.
- [ ] Confirm existing go-live evidence (no readiness field) still validates.

### Workstream 4 — Halt codes (lockstep)
- [ ] Add layer-specific codes (e.g. `DNS_RESOLVER_STALE`, `DNS_CONVERGENCE_PENDING`, `EDGE_CERTIFICATE_UNREADY`) to `halt-codes.ts`.
- [ ] Mirror into `deploy-error.schema.json` `error_code.enum`.
- [ ] Add each to `kit/quickref.md`.
- [ ] Verify the `deploy error schema halt enum matches runtime halt codes` test passes.

### Workstream 5 — Project config route surface (coordinated)
- [ ] Reuse the sibling seed's `worker.liveness_routes` surface; only add a custom-domain-readiness-specific field if the sibling's surface genuinely cannot express the need (record the absence-of-primitive reason).
- [ ] Default behavior unchanged when no routes declared (probe `/`).

### Workstream 6 — go-live wiring
- [ ] Replace the single `checkLiveness(`https://${canonical_host}/`)` tail in `runGoLive` with the readiness evaluator, preserving dry-run behavior.
- [ ] Ensure readiness runs over the **normal public path** (no edge-pinning) for final success.
- [ ] Cert-pack introspection only invoked after DNS convergence proven and edge still fails SNI.

### Workstream 7 — Tests
- [ ] Stale resolver DNS → `DNS_RESOLVER_STALE`-class halt, names resolver + observed stale target, does **not** recommend cert deletion.
- [ ] Valid Cloudflare certificate path → success with SNI subject/SAN evidence.
- [ ] DNS-converged but edge cert missing → certificate/edge-readiness classification, then allows cert-pack introspection.
- [ ] Route-level success with a permissible root 404.
- [ ] Back-compat: existing go-live evidence without readiness still validates.

### Workstream 8 — Docs
- [ ] Update SKILL.md `validation/custom-domain-liveness` row + contract from "Fetch the canonical host and require HTML 200" to the layered readiness model.

## Acceptance Criteria

- Go-live evidence records authoritative DNS, recursive resolver answers, TLS SNI certificate status, and route HTTP results as separate structured fields.
- A stale default-resolver answer such as `lp.reliableclinicalexperts.com CNAME hostedc40.carrierzone.com -> 64.29.151.221` produces a DNS-specific halt and does not recommend deleting/recreating Cloudflare certificates.
- When Cloudflare authoritative DNS and public resolvers return Cloudflare IPs but one resolver remains stale, the evidence names the resolver and observed stale target.
- When DNS has converged but the edge does not present a hostname-covering certificate, the evidence classifies it as certificate/edge readiness and only then allows cert-pack introspection with the proper token scope.
- `curl --resolve`/edge-pinned checks are diagnostic evidence only, never final go-live success evidence.
- Landing-page packages can declare production routes for liveness; all declared routes must return HTTP 200 over the normal public path.
- Existing projects without the new route/readiness fields preserve current default behavior.
- Tests cover at least: stale resolver DNS, valid Cloudflare certificate path, DNS-converged certificate failure, route-level success with a permissible root 404.

## Done Means

Go-live, when it can't reach a healthy custom domain, halts with a layer-specific code and structured DNS/resolver/TLS/route evidence that tells the next agent exactly which surface failed — and never points at certificate-pack remediation before DNS convergence is proven.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `issues/deploy-liveness-root-assumption.md`

## Doc/Code Tensions

- SKILL.md describes `validation/custom-domain-liveness` as "Fetch the canonical host and require HTML 200," but the live Cloudflare Custom Domain failure requires DNS convergence and TLS SNI evidence before a canonical-host fetch is meaningful. (`.claude/skills/dev-cf-workers-deploy/SKILL.md:140`, diverged)
- The seed cites the sibling at `issues/open/deploy-liveness-root-assumption.md`, but it actually lives at `issues/deploy-liveness-root-assumption.md` (bare, not yet imported into `open/`). Coordination is by content, not by that path. (diverged)
- `deploy-log.schema.json` go-live branch is `additionalProperties: false` with only `liveness_check`; it cannot represent DNS/resolver/SNI/route facts until extended. (confirmed)
- Cloudflare Workers Custom Domain docs say Cloudflare creates DNS records and issues certificates for the hostname, but the framework never verifies the *client* resolver path is using that Cloudflare-created DNS before diagnosing certificate readiness. (confirmed against `deploy-core.ts:345-373`)

## Addendum Log

- 2026-06-16 — Imported from `issues/custom-domain-readiness.md` as a single issue (no series breakdown; readiness layers are one acceptance-coupled change). Planning grounding pass complete; Claude initial planning position written. — Claude
