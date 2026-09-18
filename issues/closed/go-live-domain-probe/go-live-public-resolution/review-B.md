# Review B: go-live-public-resolution

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Reviewed head: `1bc8e9605` — "go-live readiness: public DoH resolution with per-address TLS verification"
Debate: `debate: no` — no positions/rebuttals expected; plan.md + design.md are the contract.

## Verdict: nits

## Verification evidence

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 154 pass, 0 fail (run by B during implement; diff unchanged since).
- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings unrelated).
- Greps: zero `rejectUnauthorized`, zero `599`, zero old verdict/code names under the skill.
- `git status` clean; single commit on leaf branch; no `issues/` files on the branch.

## Criteria check

- C1 `resolvePublicAddresses` + per-candidate probes + verified target reuse + no `rejectUnauthorized`: met. `createPublicAddressResolver` emits `{resolver_id, a, aaaa, error?, local?, working}` for 3 DoH resolvers + system; `dedupIpv4Candidates` shares probe results across identical addresses; `verified_address` feeds `sni` and `probeRoutes`.
- C2 contract carries outcomes + resolver table; schemas validate emitted artifacts; halt map per outcome; 599 gone: met. Both schemas updated in lockstep; `writeJsonAtomic` + `validateWithSchema` assertions cover success and each failure artifact.
- C3 consistency guard kept; probe addresses only from public DNS; placeholders never probed: met. `authoritative_dns_mismatch` is first in the chain; candidates derive solely from resolver answers (system included as evidence, never quorum); `dedupIpv4Candidates` additionally drops placeholder literals.
- C4 all seven named scenarios present: stale-local pass, 1-working/1-unreachable/1-error → `CUSTOM_DOMAIN_DNS_FAILED`, 2-working+1-failure pass, expired + untrusted cert → `CUSTOM_DOMAIN_CERTIFICATE_FAILED` (real TLS via openssl fixture, trust not mocked), TLS-good/route-503 → `CUSTOM_DOMAIN_HTTP_FAILED`, wrong-destination + valid TLS/HTTP → `CUSTOM_DOMAIN_AUTH_DNS_MISMATCH`, cross-host redirect re-resolves `other.example.test` through `resolvePublicAddresses`.
- C5 both commands green.
- C6 operator-owned live acceptance: correctly left open in report.

## Findings

### Nits

- N1 — `ReadinessDependencyOptions` carries dead options `probe_tls_calls`, `probe_routes_calls`, `resolve_verified_address_calls`, `resolve_verified_address_hosts` (only `resolve_calls` is used). Harmless fixture surface; trimming is cosmetic.
- N2 — `requireReadinessFactory` indirection ("missing export … red: unit 2 not landed") is now dead weight post-landing; direct imports would do. Cosmetic.
- N3 — `connect` verdict is unreachable in the real flow (quorum requires reachable addresses, so `connect` only fires when `dns` already failed). Locked design requires the four recorded outcomes; documented in report as a limitation, not a defect.
- N4 — Route transport failures collapse to `status: 0` with no error string, thinner evidence than `probes[].error`. Acceptable; the verdict still isolates the http outcome.
- N5 — `resolveVerifiedAddressForHost` re-resolves per route path on redirect chains (no cache). Bounded by route count × 5 hops; fine at current scale.

### Fixes

None.

## Notes for the record

- `sni.covers_host` is derived from `verified_address !== null`; Node's `checkServerIdentity` enforces SAN coverage during verification, so the old `sanCoversHost` helper was correctly deleted as dead code.
- `cert_pack_status` gating (`verified_address === null && probes.some(reachable)`) preserves the terminal-certificate-branch diagnostic and the `cert_pack_scope_unavailable` upgrade.
- Lesson recorded: `learnings/history/2026-09-18-real-subprocess-spawn-capture.md` + active LESSONS.md line (real-subprocess fixtures must capture `Bun.spawn` at module load; left for operator commit).
- Plan D12 doc updates (SKILL.md, quickref.md) verified accurate against the new codes/outcomes.
