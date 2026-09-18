# Brief 2: runtime rewrite, schemas, docs (domain-readiness.ts, contracts.ts, halt-codes.ts, deploy-core.ts, schemas, kit docs)

## 1. Goal

Implement the public-resolution readiness gate (plan D1-D12) so the unit-1 test surface turns green. Files: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`, `scripts/libraries/contracts.ts`, `scripts/libraries/halt-codes.ts`, `scripts/deploy-core.ts`, `data/deploy-log.schema.json`, `data/deploy-error.schema.json`, `kit/quickref.md`, `SKILL.md`.

## 2. Numbered acceptance criteria

1. `resolvePublicAddresses` returns `{resolver_id, a, aaaa, error?, local?, working}` for cloudflare/google/quad9 DoH plus a `local: true` system entry; DoH `Status` 0/3 = empty answer, other status/non-2xx/fetch failure = `error` (never an empty answer).
2. `probeTls` uses `tls.connect` with default verification (no `rejectUnauthorized` anywhere); `reachable` = `secureConnect` or cert-code error; `verified` = `secureConnect` with `authorizationError === null`; `certificate` populated whenever the peer presented one.
3. Quorum: a resolver is `working` when ≥1 of its IPv4 answers is reachable; verdict `dns` when fewer than 2 of 3 DoH resolvers work; `connect` when no probe is reachable; `certificate` when reachable but none verified; `http` when a route fetch fails; `authoritative_dns_mismatch` first; `cert_pack_scope_unavailable` when cert-pack lookup returns `permission_missing` on the terminal certificate branch.
4. `verified_address` (first verified probe, dedup order) feeds `sni` and every `probeRoutes` fetch; `Host`/`servername` stay the hostname; route transport failure records `status: 0` (no 599).
5. Cross-host redirects call `resolveVerifiedAddress(redirectHost)` and continue to the returned address with `servername`/`Host` switched; max 5 hops; no verified address → `status: 0`.
6. `cert_pack_status` fetched only when `verified_address === null && probes.some(reachable)`.
7. `customDomainLivenessFromReadiness` returns `{skipped: true, reason: "custom_domain_readiness_not_ready"}` when `routes[0]` is absent.
8. Both schemas validate emitted success and every failure artifact; `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` is green.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — full rewrite; keep `resolverIds` :56, `sanCoversHost` :63-71, `parseSubjectAlternativeNames` :73, `normalizeReadinessTarget`, `isPlaceholderRecordContent`, `allPlaceholderBacked`, `ReadinessHalt` usage, `haltCodeForReadiness`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` :287-330
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` list
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — :941-990 (liveness derive + `createGoLiveReadinessDependencies`), :1843-1851 (call site)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` :355-495 and `data/deploy-error.schema.json` (mirrored `$defs` + `error_code` enum)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — unit-1 expectations (read it first; it defines the exact shapes)
- `issues/open/go-live-domain-probe/go-live-public-resolution/plan.md` (registered checkout) — D1-D12 + Implementation notes
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`domain-readiness.ts` exports (test file imports these): `createPublicAddressResolver`, `createTlsProbe`, `createRouteProbe`, `classifyReadiness`, `collectCustomDomainReadiness`, `createDefaultReadinessDependencies`, `haltCodeForReadiness`, types `ResolverAddressObservation`, `TlsProbeResult`, `CustomDomainReadinessDependencies`, `ReadinessCollectorInput`, `AuthoritativeDnsObservation`, `RouteObservation`, `ReadinessFacts`, `CertificatePackLookup`, `normalizeReadinessTarget`, `isPlaceholderRecordContent`, `allPlaceholderBacked`.

Signatures:

```ts
createPublicAddressResolver(fetcher: ReadinessFetch, system: (host: string) => Promise<{a: string[]; aaaa: string[]; error?: string}>): (input: ReadinessCollectorInput) => Promise<ResolverAddressObservation[]>
createTlsProbe(options?: { ca?: string | string[]; port?: number }): (input: { hostname: string; address: string }) => Promise<TlsProbeResult>
createRouteProbe(options?: { ca?: string | string[]; port?: number }): (input: { hostname: string; address: string; route_paths: string[]; resolveVerifiedAddress: (host: string) => Promise<string | null> }) => Promise<RouteObservation[]>
```

`collectCustomDomainReadiness` flow: dry_run skip → `authoritativeDns` + `resolvePublicAddresses` in parallel → dedup IPv4 candidates → `probeTls` each → mark `working` per resolver → `verified_address` → `probeRoutes` only when verified → `cert_pack_status` per criterion 6 → `classifyReadiness`. `resolveVerifiedAddressForHost` closure inside the collector runs resolve→dedup→probe→first-verified for redirect hosts (no quorum).

`classifyReadiness` chain order: `authoritative_dns_mismatch` → `dns` → `connect` → `cert_pack_scope_unavailable`/`certificate` → `http` → `ready`.

`contracts.ts`: verdict enum `ready | authoritative_dns_mismatch | dns | connect | certificate | http | cert_pack_scope_unavailable`; `resolvers` → `ResolverAddressObservation[]`; add `probes: TlsProbeResult[]`, `verified_address: string | null`; `sni`, `routes`, `cert_pack_status`, `authoritative_dns` unchanged.

`halt-codes.ts`: add `CUSTOM_DOMAIN_DNS_FAILED`, `CUSTOM_DOMAIN_CONNECT_FAILED`, `CUSTOM_DOMAIN_CERTIFICATE_FAILED`, `CUSTOM_DOMAIN_HTTP_FAILED`; remove `CUSTOM_DOMAIN_RESOLVER_STALE`, `CUSTOM_DOMAIN_DNS_CONVERGENCE_PENDING`, `CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY`, `CUSTOM_DOMAIN_ROUTE_HTTP_FAILURE`. Halt map: `dns→CUSTOM_DOMAIN_DNS_FAILED`, `connect→CUSTOM_DOMAIN_CONNECT_FAILED`, `certificate→CUSTOM_DOMAIN_CERTIFICATE_FAILED`, `http→CUSTOM_DOMAIN_HTTP_FAILED`, `authoritative_dns_mismatch→CUSTOM_DOMAIN_AUTH_DNS_MISMATCH`, `cert_pack_scope_unavailable→CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE`.

`deploy-core.ts`: only the `routes[0]` guard (criterion 7); `createGoLiveReadinessDependencies` keeps its signature and returns the new dependency shape via `createDefaultReadinessDependencies`.

Schemas (both files, mirrored): `resolverReadiness` → required `[resolver_id, a, aaaa, working]`, properties `a`/`aaaa` string arrays, `error`/`local` optional, `working` boolean; new `tlsProbeReadiness` required `[address, reachable, verified]`, optional `error`, `certificate` (`{subject, san[], issuer}`); `customDomainReadiness` required gains `probes`, `verified_address`; verdict enum updated; `routeReadiness` unchanged (`status` integer — 0 allowed); `error_code` enum updated per halt codes.

`kit/quickref.md`: swap the four code names in the list. `SKILL.md` :178 phase row and :243 invariant: describe public-resolution gate (DoH resolver set, per-address TLS verification, four outcomes) replacing "resolver convergence, TLS SNI/SAN" wording.

## 5. Do-not, reasons and exceptions

- Do not add `rejectUnauthorized` anywhere — locked design; no exception.
- Do not let Cloudflare record content or the placeholder list (`192.0.2.1`, `100::`) become a probe target — locked design; no exception.
- Do not change `runGoLive`'s signature or the `readinessDependencies?` parameter — call sites and tests depend on it; no exception.
- Do not edit `test/deploy-core.test.ts` — unit 1 owns it; if a test expectation is wrong, return a mismatch with evidence. Exception: none.
- Do not broaden `local` entries into quorum or probe-target exclusion — system answers are probed for evidence but never count; no exception.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restating: exclusions above stand; the only escape is a mismatch return or a revised brief.

## 6. Ordered steps

1. `contracts.ts` new shape (criteria 3, 8).
2. `halt-codes.ts` code swap (criterion 3).
3. `domain-readiness.ts` rewrite: DoH A/AAAA resolver, `createTlsProbe`, `createRouteProbe` with redirect handling, collector orchestration, classifier, halt map (criteria 1-6).
4. `deploy-core.ts` liveness guard (criterion 7).
5. Both schemas (criterion 8).
6. `kit/quickref.md`, `SKILL.md` doc updates.
7. Run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` until green; paste output.

Advisory size: 8 files, under 60 turns.

## 7. Commands

Changed-test command (configured gate):

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

Green evidence command (run and paste output):

```
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

## 8. Done-when, evidence and report

`bun test` green for the whole file; emitted evidence/error artifacts validate against updated schemas (asserted in tests); both commands' outputs pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
