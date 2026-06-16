# Implementation Brief — Custom Domain Readiness

Seed: `issues/custom-domain-readiness.md`
Inherited decision: `issues/open/custom-domain-readiness/planning/plan.md` (`## Judge Synthesis` / `## Decision`)
Coordinates with: `issues/deploy-liveness-root-assumption.md` (route-target liveness contract)

## Inherited Intent Snapshot

- **Requested change:** Implement the layered custom-domain readiness evaluator decided in `planning/plan.md` — authoritative DNS → recursive resolver convergence → TLS SNI/SAN → route HTTP over the canonical path — recording each layer as separate structured evidence.
- **Execution outcome sought:** Go-live persists DNS/resolver/TLS/route facts as separate evidence on both the success and failure paths and halts with a layer-specific code naming the surface that broke.
- **Why this implementation matters now:** Prevent the destructive-certificate-remediation misdiagnosis seen on `lp.reliableclinicalexperts.com`, where a stale local resolver pointing at `hostedc40.carrierzone.com` was misread as a stuck Cloudflare certificate pack.
- **Constraints and exclusions:** No live resolver/DNS edits; no cert-pack deletion before DNS convergence; edge-pinned (`curl --resolve`) probes are diagnostic only, never success evidence; back-compat preserved (existing evidence without the new field still validates); do not define the sibling route-target surface.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning approved (`P-synth` → `I-draft`); both implementation consultant positions and rebuttals exist; this brief is synthesized; the operator marks the issue execution-ready (`I-synth` → `I-ready`).

## Implementation Scope

Implement, inside the shared `dev-cf-workers-deploy` skill only:

- A new `scripts/libraries/domain-readiness.ts` holding a pure `classifyReadiness(facts) → CustomDomainReadiness` classifier plus injected IO collectors (DoH `fetch`, `node:dns/promises`, `node:tls` SNI, route `fetch`).
- One REST addition: `listCertificatePacks(zoneId)` on `cf-rest.ts`.
- `contracts.ts`: a `CustomDomainReadiness` discriminated record and an optional `custom_domain_readiness` field on `GoLiveEvidence` and `DeployError`.
- `deploy-log.schema.json` and `deploy-error.schema.json`: the readiness object declared, optional, with `additionalProperties: false` preserved.
- Layer-specific halt codes added in lockstep across `halt-codes.ts`, `deploy-error.schema.json` `error_code.enum`, and `kit/quickref.md`.
- `runGoLive` go-live wiring: replace the single `checkLiveness` tail with the evaluator and a single-writer failure-evidence path.
- Tests in `test/deploy-core.test.ts` (or a sibling readiness test file).
- SKILL.md `validation/custom-domain-liveness` contract update.

## Non-Goals

- The route-target liveness contract (which routes to probe, root-404 permitted, unifying bring-up + go-live on one probe surface) — owned by `issues/deploy-liveness-root-assumption.md`. No `worker.liveness_routes` / `worker.root_404_permitted` added here.
- Any live mutation of `lp.reliableclinicalexperts.com` DNS or resolver cache.
- Build-trigger UUID recovery, prep→consume schema drift, cutover rollback mechanics.
- Bring-up liveness (`workers_dev_url`) changes.
- Widening `DeployHalt.context` beyond its current scalar shape; turning ordinary Cloudflare REST authorization failures into non-errors.

## Deliverables

- `scripts/libraries/domain-readiness.ts` (new).
- `scripts/libraries/cf-rest.ts` — `listCertificatePacks(zoneId)` added.
- `scripts/libraries/contracts.ts` — `CustomDomainReadiness` + optional `custom_domain_readiness` on `GoLiveEvidence` and `DeployError`.
- `scripts/libraries/halt-codes.ts` — new layer codes + the `ReadinessHalt extends DeployHalt` carrier.
- `scripts/deploy-core.ts` — `runGoLive` rewired; `writeFailure` extended.
- `data/deploy-log.schema.json`, `data/deploy-error.schema.json` — readiness object declared optional.
- `kit/quickref.md` — new halt codes mirrored.
- `test/deploy-core.test.ts` (or sibling) — the required scenarios.
- `SKILL.md` — `validation/custom-domain-liveness` row + contract rewritten.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The `checkLiveness` tail is subsumed by the route-HTTP layer, not run alongside it — one public-path fetch, not two.

## Decision (carried from planning, plus the one implementation fork)

The planning decision (`planning/plan.md` `## Decision`) is the inherited contract and is unchanged: a pure classifier that **returns** a verdict and never throws for a layer failure; injected collectors; cert-pack as the only REST addition; gather-then-classify in ordered layers; `runGoLive` persists `custom_domain_readiness` on both paths then halts with a layer code; cert-pack branch terminal-only with a typed `permission_missing` + dedicated code; base evaluator ships now, declared multi-route consumption blocked on the sibling.

The single implementation-level fork — **how the classified verdict reaches the failure artifact** — is resolved by convergence:

- **Resolved: a narrow `ReadinessHalt extends DeployHalt` single-writer carrier.** The classifier returns the verdict; on a non-success verdict `runGoLive` throws a `ReadinessHalt` carrying one typed `readonly readiness: CustomDomainReadiness` field; the existing shared `catch` branches on `instanceof ReadinessHalt` and calls `writeFailure(log_path, runId, error, error.readiness)`, so the rich payload is written exactly once by the one existing writer.
- **Why not inline persist-then-halt:** writing the rich deploy-error artifact inside the `try` and then throwing a plain `DeployHalt` does not bypass the shared `catch` (`deploy-core.ts:395-397`) — the catch re-runs `writeFailure` (`deploy-core.ts:70-80`), which builds a code-only `DeployError` and writes it to the same deterministic `errorPath` via `writeJsonAtomic` (`deploy-core.ts:79-80`), overwriting the rich artifact. Codex's independent "persist-then-halt" wording is superseded by its own rebuttal, which accepts the carrier.
- **Constraint (Codex):** `ReadinessHalt` stays a narrow go-live/readiness carrier; it must not become a general nested-halt-context pattern, and `DeployHalt.context` stays scalar.
- **Acceptable fallback:** if the reviewer rejects a new error subclass, a single function-scoped `let readiness: CustomDomainReadiness | undefined` hoisted above the `try` and passed into the existing catch's `writeFailure` also satisfies single-write. The subclass is preferred (typed carry, illegal "readiness halt without readiness" state unrepresentable); inline-write-then-throw is rejected because it double-writes.

## Risks

- **Preserving the lossy failure path.** If the classifier throws, or `writeFailure` still writes only the scalar `DeployError`, the issue ships new success-path diagnostics while still dropping failure evidence. The carrier + extended `writeFailure` is the mitigation; the durable-failure-evidence test is the guard. (`deploy-core.ts:70-80,395-397`)
- **Double-write of the failure artifact.** The `errorPath` is deterministic; any path that writes it twice (inline write + shared-catch write) clobbers the rich payload. Single-writer carrier prevents this.
- **Lockstep test breakage mid-change.** Editing `halt-codes.ts` without the schema enum and quickref in the same commit fails `test/deploy-core.test.ts:608`. Treat the three as one atomic edit.
- **Schema back-compat.** `custom_domain_readiness` must be optional on both `deploy-log.schema.json` and `deploy-error.schema.json`; both are `additionalProperties: false`, so every nested key must be declared. A readiness-less log must still validate.
- **Untestable collectors.** Hard-calling `tls.connect`/`dns.resolve`/`fetch` inside the classifier forces live network. Inject collectors; keep all asserted logic pure.
- **Cert-pack permission handling bleeding into ordinary REST.** `permission_missing` is an explicit diagnostic-union return consumed by the classifier and only on the terminal cert-pack introspection branch. Every other Cloudflare REST call keeps its typed halt through the shared transport path; this issue does not turn ordinary 403s into non-errors. (`cf-rest.ts`, `.claude/skills/_shared/libraries/cf-transport/`)
- **Edge-pinned success leak.** Final success uses the normal public path only.
- **Sibling route-surface scope creep.** No `worker.liveness_routes`/`root_404_permitted` read until the sibling lands both schema and type; the `worker` object is closed (`additionalProperties: false`).

## Ordered Execution Structure

Execute in dependency order so the lockstep test and back-compat stay green at every commit.

### Step 1 — Contracts (pure types, zero runtime impact)
- [x] In `contracts.ts` add `CustomDomainReadiness`: a `skipped: true` arm (reason) mirroring `HttpLivenessCheck` (`contracts.ts:132-144`) for dry-run, and a resolved arm carrying `verdict`, authoritative-DNS facts, `resolvers: Array<{ resolver_id; observed_target; is_stale }>`, `sni: { subject; san: string[]; issuer; covers_host }`, `routes: Array<{ path; status }>`, and `cert_pack_status`.
- [x] Add optional `custom_domain_readiness?: CustomDomainReadiness` on `GoLiveEvidence` (`contracts.ts:179-202`); keep required `liveness_check` (`contracts.ts:199`).
- [x] Add the same optional field to the `DeployError` type.

### Step 2 — Schemas (declared + optional)
- [x] Extend the `deploy-log.schema.json` go-live branch and `deploy-error.schema.json` with the `custom_domain_readiness` object; declare every nested key; keep `additionalProperties: false`; keep the field out of each `required` list.

### Step 3 — Halt codes + carrier (one lockstep commit)
- [x] Add ~five/six layer codes to `halt-codes.ts` (resolver-stale, DNS-convergence-pending, edge-certificate-unready, route-HTTP-failure, cert-pack-scope-unavailable) — each maps 1:1 to a classifier verdict that actually emits it.
- [x] Add `class ReadinessHalt extends DeployHalt` with one `readonly readiness: CustomDomainReadiness` field; keep `DeployHalt.context` scalar (`halt-codes.ts:32`).
- [x] Mirror every new code into `deploy-error.schema.json` `error_code.enum` (`deploy-error.schema.json:9-33`) and `kit/quickref.md` in the same commit.
- [x] Run `test/deploy-core.test.ts:608` — the enum/schema/quickref lockstep must be green.

### Step 4 — `domain-readiness.ts` (pure classifier + injected collectors)
- [x] `classifyReadiness(facts: ReadinessFacts): CustomDomainReadiness` — zero IO; **returns** the verdict; never throws for a layer failure.
- [x] Injected collectors (dependency object, like `repo-provision.ts` injects `git`/`client`): DoH `fetch` (1.1.1.1/8.8.8.8/9.9.9.9), `node:dns/promises` system resolver, `node:tls` SNI peer cert, route `fetch` over the normal public path.
- [x] Gather-then-classify: collect all reachable layers before classifying; never halt at first failed probe.
- [x] Dry-run path returns the `skipped` readiness record.

### Step 5 — `cf-rest.ts` (one REST addition)
- [x] Add `listCertificatePacks(zoneId)` (`GET /zones/{zone_id}/ssl/certificate_packs?status=all`) following the existing client-method pattern, with a dry-run result.
- [x] On a Cloudflare 403 at this terminal branch, return `cert_pack_status: permission_missing` (explicit diagnostic union) to the classifier — not a throw, not a silent skip. Other REST methods keep the existing typed-halt behavior through the shared transport.

### Step 6 — go-live wiring (single-writer failure path)
- [x] Replace the `checkLiveness("https://${canonical_host}/")` tail (`deploy-core.ts:373`) with the readiness evaluator, preserving dry-run.
- [x] Derive `liveness_check` from the **primary/canonical route result** — one public-path fetch feeds both the legacy `liveness_check` and the new route evidence; no second canonical-host fetch, no edge-pinning.
- [x] On success: assemble `GoLiveEvidence` with `custom_domain_readiness` populated; existing `writeJsonAtomic`/`writeDone` unchanged.
- [x] On a non-success verdict: throw `ReadinessHalt(<layerCode>, …, readiness)`.
- [x] Extend the shared `catch` (`deploy-core.ts:395-397`): `if (error instanceof ReadinessHalt) await writeFailure(log_path, runId, error, error.readiness); else if (error instanceof DeployHalt) await writeFailure(log_path, runId, error);`.
- [x] `writeFailure` (`deploy-core.ts:70-80`) gains an optional 4th param `readiness?: CustomDomainReadiness`; when present it is written onto the `DeployError` payload. Do **not** write a success-shaped `GoLiveEvidence` + `writeDone` before halting.
- [x] Cert-pack introspection invoked only after DNS convergence is proven and the edge still fails SNI.

### Step 7 — Tests
- [x] Stale resolver → resolver-stale halt naming resolver + observed stale target; does **not** recommend cert deletion.
- [x] Valid Cloudflare certificate path → success with SNI subject/SAN evidence.
- [x] DNS-converged but edge cert missing → edge-certificate-unready, then allows cert-pack introspection.
- [x] Cert-pack branch reached with a scope-limited token → cert-pack-scope halt + `cert_pack_status: permission_missing`, never a certificate verdict.
- [x] Durable failure-evidence persistence → a layer failure leaves `custom_domain_readiness` in the deploy-error artifact (single write, not clobbered).
- [x] Route-level success over canonical `/`.
- [x] Dry-run → skipped readiness record.
- [x] Back-compat → existing go-live evidence without readiness still validates.

### Step 8 — Docs
- [x] Rewrite the SKILL.md `validation/custom-domain-liveness` row + contract from "Fetch the canonical host and require HTML 200" to the layered readiness model.

## Review Addendum

QA reviewer pass (Codex, 2026-06-16):
- [x] Reviewed the worktree diff against this implementation brief.
- [x] Re-ran `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [x] Re-ran `bun run hooks:typecheck`.
- [x] Re-ran `bun run test:migrate-deploy-workers:typecheck`.
- [x] Re-ran the strict targeted `tsc` command for `domain-readiness.ts`, `contracts.ts`, and `halt-codes.ts`.
- [x] Add the missing Step 7 regression tests for live success/SNI evidence, DNS-converged edge-certificate failure, terminal cert-pack-scope go-live halt, and route HTTP behavior.

## Regression Checklist

- [x] `test/deploy-core.test.ts:608` halt-enum lockstep green after every code addition.
- [x] Existing go-live evidence (no readiness field) validates against `deploy-log.schema.json`.
- [x] Existing deploy-error artifacts (no readiness field) validate against `deploy-error.schema.json`.
- [x] `DeployHalt.context` unchanged (scalar-only); no new halt site widens it.
- [x] One public-path fetch per go-live (no double fetch).
- [x] Failure artifact written exactly once on a readiness halt (no double-write).
- [x] `bun run hooks:typecheck` and the skill test suite pass.

## Rollout Notes

Additive and back-compatible: new fields are optional, existing projects keep current behavior. The base evaluator ships independently against today's config; declared multi-route consumption is deferred to the sibling. No data migration. Risk is concentrated in the `runGoLive` tail rewrite and the lockstep edit — both covered by tests above.

## Done Means

Go-live, when it can't reach a healthy custom domain, persists structured DNS/resolver/TLS/route evidence on both the success and failure paths and halts with a layer-specific code that tells the next agent exactly which surface failed — written exactly once — and never points at certificate-pack remediation before DNS convergence is proven.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/_shared/libraries/cf-transport/`
- `issues/deploy-liveness-root-assumption.md`

## Doc/Code Tensions

- `writeFailure` builds a `DeployError` from only `error.code`/`error.message`/`error.phase` and writes to a deterministic `errorPath` via `writeJsonAtomic`; the shared `catch` calls it for every `DeployHalt` (`deploy-core.ts:70-80,395-397`, confirmed). The failure-evidence carrier must route through this one writer or it double-writes.
- `runGoLive` derives `liveness_check` from a single `checkLiveness("https://${canonical_host}/")` tail (`deploy-core.ts:373`, confirmed); the route-HTTP layer subsumes it — one fetch, not two.
- `project-deploy.schema.json` closes `worker` with `additionalProperties: false` and declares no route field; `ProjectDeployConfig.worker` mirrors it (confirmed in planning). Declared multi-route consumption is sequencing-dependent on the sibling seed.
- SKILL.md `validation/custom-domain-liveness` now names the layered readiness model and legacy liveness derivation (confirmed).

## Addendum Log

- 2026-06-16 — Implementation scaffold created during import. Awaiting planning approval before implementation positions. — Claude
- 2026-06-16 — Implementation synthesis. Migrated the scaffold into an execution-grade brief carrying forward `planning/plan.md`'s decision. Both implementation consultant positions + rebuttals judged on host-codebase fit. The one implementation fork (failure-write mechanism) resolved by convergence to a narrow `ReadinessHalt extends DeployHalt` single-writer carrier (Codex's rebuttal accepted Claude's carrier; Codex's inline persist-then-halt rejected as double-writing through the shared catch, grounded at `deploy-core.ts:70-80,79-80,395-397`). Adopted Codex's plan-migration-first ordering, the terminal-only cert-pack `permission_missing` diagnostic union, and the single-fetch `liveness_check` derivation. No operator decision fork remains. — Claude
- 2026-06-16 — QA reviewer pass recorded. Contract surfaces are implemented and verification passes. Follow-up Step 7 tests were added for live success/SNI, DNS-converged edge-certificate failure, terminal cert-pack-scope go-live halt, and route HTTP behavior; the focused suite now passes 30 tests. — Codex
- 2026-06-16 — Merge BLOCKED at D-merge (SHARED-LOGIC collision). Rebasing `worktree-custom-domain-readiness` onto current `main` conflicts on all three shared deliverables — `deploy-core.ts`, `SKILL.md`, `test/deploy-core.test.ts` — because the sibling `deploy-liveness-routes` issue merged into `main` first (commits `539e8f96`/`0726a802`/`92f2dc68`) and rewrote the same custom-domain-liveness contract with incompatible semantics. Sibling generalized `checkLiveness(url, phase)` → exported `checkLiveness(baseUrl, routes[], phase)` and wired both the bring-up and go-live tails to consume `config.worker.liveness_routes ?? ["/"]`; this branch instead replaced the go-live custom-domain tail with the layered readiness evaluator hardcoded to a single `route_path: "/"`, kept the old 2-arg `checkLiveness`, and never consumed `liveness_routes`. Every mechanical resolution regresses one feature: taking the branch side reverts the sibling's multi-route `checkLiveness` + bring-up wiring; taking `main` drops the entire readiness evaluator. This is exactly the "declared multi-route consumption deferred until the sibling lands" follow-up (Non-Goals; `## Doc/Code Tensions`) — the sibling has now landed, so integration is new design+implementation work (extend the readiness evaluator to probe `config.worker.liveness_routes ?? ["/"]`; keep the sibling's multi-route `checkLiveness` for bring-up; reconcile the `validation/custom-domain-liveness` SKILL.md row to describe both layered readiness and multi-route). That belongs in C-fix, not a merge-time conflict pick. Rebase aborted cleanly; both trees clean; branch and worktree preserved; no merge in progress. Issue held at D-merge per the merge Failure Rule. — Claude
