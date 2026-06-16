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

## Judge Synthesis

Both consultants ran independent positions, one rebuttal each, and an operator-requested deeper round. Judged on host-codebase fit (not authorship), five of the six forks are agreed and one resolves on verified live evidence. There is no remaining fork that needs an operator decision.

- **Fork A — placement of non-REST probes. RESOLVED: split.** Both land identically. The cert-pack call is a genuine Cloudflare REST call and belongs on `cf-rest.ts` as `listCertificatePacks(zoneId)`; DoH, the system-resolver query, the TLS SNI read, and the route fetch are *not* `api.cloudflare.com` calls and go in a new `scripts/libraries/domain-readiness.ts`. Putting DoH/SNI on `cf-rest.ts` would break its single responsibility as a REST client.
- **Fork B — what "authoritative DNS" means. RESOLVED: zone-intent baseline.** Read Cloudflare zone truth via the existing `dnsRecords` (`deploy-core.ts:346`) as the authoritative baseline; collect resolver convergence separately — the system/default resolver via `node:dns/promises`, the public resolvers (1.1.1.1/8.8.8.8/9.9.9.9) via DoH over `fetch`. No full authoritative-nameserver walk; the observed incident was a stale *resolver* path, and a NS-walk is YAGNI unless a small existing primitive makes it cheap.
- **Fork C — halt vs. classify. RESOLVED: gather-then-classify.** Collect every reachable layer into structured evidence first, then classify and halt with the failing-layer code — never halt at the first failed probe. Halt-on-first-failure is exactly what produced the evidence-poor verdict. (Sharpened by Fork F below: the classifier *returns* a verdict and does not throw.)
- **Fork D — cert-pack token scope. RESOLVED: typed diagnostic-unavailable, never a silent skip.** Claude's independent position proposed skip-with-evidence; Claude then conceded to Codex in rebuttal. The cert-pack branch is a *terminal diagnostic that only fires inside an already-failing run* (DNS converged, SNI failed). A silent skip there is success-shaped evidence. So a missing Zone SSL scope produces both a typed `cert_pack_status: permission_missing` on the readiness object *and* a dedicated halt code (so the failing layer is named in the lockstep enum) — not `EDGE_CERTIFICATE_UNREADY`, and not a skip.
- **Fork E — sequencing on the sibling route surface. RESOLVED on live evidence: base evaluator ships now; declared-route consumption is sequencing-dependent.** This was the one real disagreement. Claude argued the issue is independently shippable by reading `worker.liveness_routes` "if present" and falling back to `/`. Codex showed that is mechanically impossible today, and the live surfaces confirm it: `project-deploy.schema.json` closes the `worker` object with `additionalProperties: false` and declares no route field (`project-deploy.schema.json:19-36`, confirmed), and `ProjectDeployConfig.worker` has no route field either (`contracts.ts:29-42`, confirmed). A strict boundary parser rejects any config carrying `worker.liveness_routes` *before* a runtime "if present" read could ever run. Adding that key here would be defining the sibling's surface by stealth, which both consultants forbid. Merged decision: the DNS → resolver → SNI → route-HTTP-over-canonical-`/` evaluator ships now and kills the misdiagnosis on its own; multi-route declared-list consumption is explicitly blocked until the sibling (`issues/deploy-liveness-root-assumption.md`) lands `worker.liveness_routes` in *both* the schema and the type. No loose "if present" read against an undeclared key.
- **Fork F — durable failure-evidence lane (raised in Codex's rebuttal, both agree). RESOLVED.** Both independent positions said "write evidence, then halt," but neither noticed that `runGoLive` persists `GoLiveEvidence` only on the success path (after `checkLiveness` returns — `deploy-core.ts:373,391-393`), the failure path only does `writeFailure(...)` for a `DeployHalt` (`deploy-core.ts:396`), and `DeployHalt.context` is scalar-only (`halt-codes.ts:32`) with no slot for nested resolver/SAN evidence. A classifier that *throws* on a failing layer would discard exactly the structured evidence this issue exists to capture. Resolution (both converged, Claude merged Codex's two options into one): the pure classifier **returns** a `CustomDomainReadiness` verdict and never throws for a layer failure; `runGoLive` persists the readiness evidence on both paths and, on a non-success verdict, calls `halt(<layerCode>, …)`; `deploy-error.schema.json` gains an optional `custom_domain_readiness` object and `writeFailure` accepts the classified verdict so one failure artifact carries both the layer code and the nested evidence. Two guardrails: do **not** widen `DeployHalt.context` to nested objects (it ripples across every halt site and the lockstep enum), and do **not** write a success-shaped `GoLiveEvidence` + `writeDone` before throwing (that would leave a done-marked log beside a failure).

## Decision

Build one new `scripts/libraries/domain-readiness.ts` holding a **pure classifier** (`classifyReadiness(facts) → CustomDomainReadiness`, zero IO, never throws for a layer failure) plus **injectable IO collectors** (DoH `fetch`, `node:dns/promises`, `node:tls` SNI, route `fetch`). Add `listCertificatePacks(zoneId)` to `cf-rest.ts` as the only REST addition. Layers run in order — authoritative DNS (zone intent) → recursive resolver convergence → TLS SNI/SAN coverage → route HTTP over the normal public path — gather-then-classify. `runGoLive`'s final `checkLiveness("https://${canonical_host}/")` tail is replaced by the evaluator; `runGoLive` persists the `custom_domain_readiness` evidence on both success and failure paths, then halts with a layer-specific code on a non-success verdict. The cert-pack branch is terminal-only (after DNS convergence + SNI failure); a missing Zone SSL scope yields a typed `cert_pack_status: permission_missing` plus its own halt code. The base evaluator ships independently against today's config; declared multi-route consumption waits on the sibling's `worker.liveness_routes` surface.

Status: planning forks resolved. Awaiting operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream 1 — Readiness evaluator (pure + IO split)
- [ ] Define ordered layers: authoritative DNS → recursive resolver convergence (default + 1.1.1.1/8.8.8.8/9.9.9.9) → TLS SNI/SAN coverage → route HTTP.
- [ ] Pure classifier `classifyReadiness(facts) → CustomDomainReadiness`: given collected layer facts, **return** a verdict naming the failing layer + halt code. No IO; **never throw** for a layer failure (Fork F — a throwing classifier is what makes the failure path lossy).
- [ ] IO collectors (injected, like `repo-provision.ts` injects `git`/`client`): DoH query, `node:dns/promises` system-resolver query, `node:tls` SNI peer-cert read, route `fetch`.
- [ ] Dry-run path returns a `skipped` readiness record with a reason, mirroring `HttpLivenessCheck`'s skip arm.
- [ ] Gather-then-classify: collect all reachable layers before classifying; never halt at first failed probe.

### Workstream 2 — REST + transport surface
- [ ] Add `listCertificatePacks(zoneId)` to `cf-rest.ts` using `GET /zones/{zone_id}/ssl/certificate_packs?status=all`, dry-run result included.
- [ ] DoH/SNI/route collectors live in `domain-readiness.ts`, not `cf-rest.ts` (Fork A).
- [ ] Token-scope handling per Fork D: cert-pack branch is terminal-only; a Cloudflare 403 produces a typed `cert_pack_status: permission_missing` on the readiness object **and** a non-success verdict — never a silent skip, never reported as a certificate failure.

### Workstream 3 — Evidence contracts + schema
- [ ] `contracts.ts`: `CustomDomainReadiness` discriminated record with sub-types for authoritative DNS, per-resolver answer (resolver id + observed target + stale flag), SNI certificate (subject/SAN[]/issuer/covers-host), per-route HTTP (path/status), cert-pack status, and the classified verdict.
- [ ] Wire optional `custom_domain_readiness` onto `GoLiveEvidence` (Fork D/E naming); retain `liveness_check` for back-compat, derived from the canonical/primary route result (single public fetch, not two — Fork F refinement).
- [ ] Extend `deploy-log.schema.json` go-live branch with the readiness object; keep it optional; preserve `additionalProperties: false` by declaring every new key.
- [ ] Confirm existing go-live evidence (no readiness field) still validates.

### Workstream 4 — Durable failure-evidence lane (Fork F)
- [ ] `runGoLive` persists the `custom_domain_readiness` evidence on **both** the success and failure paths; on a non-success verdict it calls `halt(<layerCode>, …)` after persisting.
- [ ] Extend `deploy-error.schema.json` with an optional `custom_domain_readiness` object; have `writeFailure` accept the classified verdict so one failure artifact carries both the layer code and the nested evidence.
- [ ] Do **not** widen `DeployHalt.context` (`halt-codes.ts:32`) to nested objects — leave it scalar.
- [ ] Do **not** write a success-shaped `GoLiveEvidence` + `writeDone` before halting.

### Workstream 5 — Halt codes (lockstep)
- [ ] Add layer-specific codes — resolver-stale, DNS-convergence-pending, edge-certificate-unready, route-HTTP-failure, and cert-pack-scope-unavailable (~6 codes). Each maps 1:1 to an actual classifier verdict + a test that asserts it; no code without a branch that emits it.
- [ ] Mirror each into `deploy-error.schema.json` `error_code.enum` and `kit/quickref.md`.
- [ ] Verify the `deploy error schema halt enum matches runtime halt codes` test (`test/deploy-core.test.ts:608`) passes.

### Workstream 6 — Project config route surface (sequencing-dependent)
- [ ] Base evaluator ships now: probe the canonical host `/` over the normal public path; no new `project-deploy.schema.json` / `ProjectDeployConfig` route field added by this issue.
- [ ] Declared multi-route consumption is **blocked** until the sibling (`issues/deploy-liveness-root-assumption.md`) lands `worker.liveness_routes` in both `project-deploy.schema.json` and `ProjectDeployConfig.worker`. Do not add a loose "if present" read against an undeclared key (the boundary parser closes `worker` with `additionalProperties: false` and would reject the config).

### Workstream 7 — go-live wiring
- [ ] Replace the single `checkLiveness(`https://${canonical_host}/`)` tail in `runGoLive` with the readiness evaluator, preserving dry-run behavior.
- [ ] Ensure readiness runs over the **normal public path** (no edge-pinning) for final success; `curl --resolve`/edge-pinned probes are diagnostic evidence only.
- [ ] Cert-pack introspection only invoked after DNS convergence proven and edge still fails SNI.

### Workstream 8 — Tests
- [ ] Stale resolver DNS → resolver-stale halt, names resolver + observed stale target, does **not** recommend cert deletion.
- [ ] Valid Cloudflare certificate path → success with SNI subject/SAN evidence.
- [ ] DNS-converged but edge cert missing → edge-certificate-unready classification, then allows cert-pack introspection.
- [ ] Cert-pack branch reached with a scope-limited token → cert-pack-scope halt + `cert_pack_status: permission_missing`, never a certificate verdict.
- [ ] Route-level success over canonical `/` (permissible root 404 deferred to the sibling's route-list surface).
- [ ] Failure path persists `custom_domain_readiness` in the deploy-error artifact (Fork F): a layer failure leaves durable nested evidence, not just a coarse error record.
- [ ] Dry-run returns a skipped readiness record.
- [ ] Back-compat: existing go-live evidence without readiness still validates.

### Workstream 9 — Docs
- [ ] Update SKILL.md `validation/custom-domain-liveness` row + contract from "Fetch the canonical host and require HTML 200" to the layered readiness model.

## Acceptance Criteria

- Go-live evidence records authoritative DNS, recursive resolver answers, TLS SNI certificate status, and route HTTP results as separate structured fields.
- A stale default-resolver answer such as `lp.reliableclinicalexperts.com CNAME hostedc40.carrierzone.com -> 64.29.151.221` produces a DNS-specific halt and does not recommend deleting/recreating Cloudflare certificates.
- When Cloudflare authoritative DNS and public resolvers return Cloudflare IPs but one resolver remains stale, the evidence names the resolver and observed stale target.
- When DNS has converged but the edge does not present a hostname-covering certificate, the evidence classifies it as edge-certificate readiness and only then allows cert-pack introspection; a missing Zone SSL scope at that branch yields a typed `cert_pack_status: permission_missing` plus its own halt code, never a certificate verdict or a silent skip.
- On any layer failure, the deploy-error artifact carries the structured `custom_domain_readiness` evidence (resolver answers, SNI SAN, route results) — the failure path is not lossy.
- `curl --resolve`/edge-pinned checks are diagnostic evidence only, never final go-live success evidence.
- The base readiness pass probes the canonical host over the normal public path and ships independently; declared multi-route liveness is consumed only once the sibling seed lands `worker.liveness_routes`.
- Existing projects without the new readiness field preserve current default behavior (evidence stays back-compatible).
- Tests cover at least: stale resolver DNS, valid Cloudflare certificate path, DNS-converged certificate failure, cert-pack scope-limited token, durable failure-evidence persistence, and back-compat validation.

## Done Means

Go-live, when it can't reach a healthy custom domain, persists structured DNS/resolver/TLS/route evidence on both the success and failure paths and halts with a layer-specific code that tells the next agent exactly which surface failed — and never points at certificate-pack remediation before DNS convergence is proven.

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
- `project-deploy.schema.json` closes the `worker` object with `additionalProperties: false` and declares no `liveness_routes`/`root_404_permitted` key (`project-deploy.schema.json:19-36`), and `ProjectDeployConfig.worker` mirrors it (`contracts.ts:29-42`). A strict boundary parser therefore rejects any config carrying a route field before a runtime "if present" read can run — declared multi-route consumption is sequencing-dependent on the sibling seed, not independently shippable. (confirmed — decisive for Fork E)
- `runGoLive` persists `GoLiveEvidence` only on the success path after `checkLiveness` returns (`deploy-core.ts:373,391-393`); the failure path only does `writeFailure(...)` for a `DeployHalt` (`deploy-core.ts:396`); `DeployHalt.context` is scalar-only (`halt-codes.ts:32`). The failure-evidence lane must be added deliberately (Fork F). (confirmed)

## Addendum Log

- 2026-06-16 — Imported from `issues/custom-domain-readiness.md` as a single issue (no series breakdown; readiness layers are one acceptance-coupled change). Planning grounding pass complete; Claude initial planning position written. — Claude
- 2026-06-16 — Planning synthesis. Merged both positions + both rebuttals + the operator-requested deeper round into one decision brief. Forks A/B/C agreed; Fork D resolved to a typed diagnostic-unavailable verdict + dedicated halt code (Claude conceded to Codex); Fork E resolved on verified live evidence (`project-deploy.schema.json:19-36`, `contracts.ts:29-42`) — base evaluator ships now, declared-route consumption is sequencing-dependent on the sibling seed; Fork F (durable failure-evidence lane) resolved — classifier returns a verdict, `runGoLive` persists-then-halts, `deploy-error.schema.json` extended, `DeployHalt.context` left scalar. No operator decision fork remains. — Claude
