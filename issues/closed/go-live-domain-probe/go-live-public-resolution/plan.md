# Plan: go-live-public-resolution

Debate off (`debate: 'no'`); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — Probe model: reachability vs verification.** `probeTls` connects `tls.connect({host: address, port, servername: hostname, ca?})` with default verification (no `rejectUnauthorized` option anywhere). Result: `{reachable, verified, error?, certificate?}`. `reachable` = TCP connect plus TLS handshake completed (`secureConnect`) **or** the handshake failed on a certificate error — a cert rejection proves the transport works. Certificate errors are classified by `err.code` in `CERTIFICATE_ERROR_CODES` (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `CERT_HAS_EXPIRED`, `DEPTH_ZERO_SELF_SIGNED_CERT`, `SELF_SIGNED_CERT_IN_CHAIN`, `UNABLE_TO_GET_ISSUER_CERT`, `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, `ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_DECRYPT_CERT_SIGNATURE`, `CERT_SIGNATURE_FAILURE`, `CERT_NOT_YET_VALID`, `ERR_TLS_CERT_*`); every other error code and timeout is `reachable:false`. `verified` = `secureConnect` with `authorizationError === null`. `certificate` (`{subject, san[], issuer}`) is populated whenever the peer presented one (reachable or cert-rejected). Verified in this environment: Bun `tls.connect` fires `error` with `code`/`authorizationError` set for cert failures, `ECONNREFUSED` for closed ports; `https.request` accepts `host: <ip>, servername, ca, headers.host` and verifies correctly.
- **D2 — `resolvePublicAddresses(host)` returns four entries.** Three DoH resolvers reuse `resolverIds` (cloudflare, google, quad9); each issues an A query and an AAAA query (`type=1`/`type=28`), collecting `Answer` entries of the matching type. DoH `Status` 0 (NOERROR) and 3 (NXDOMAIN) are empty answers; any other `Status`, non-2xx, or fetch failure sets `error` — a query error is never recorded as an empty answer. A fourth entry `resolver_id: "system", local: true` comes from `resolve4`/`resolve6` (errors captured into `error`), reporting local resolver health as information only. Entry shape: `{resolver_id, a: string[], aaaa: string[], error?: string, local?: boolean}`.
- **D3 — Quorum: a resolver is `working` when at least one of its IPv4 answers is `reachable`.** Success requires ≥2 of the 3 DoH resolvers `working`; `local` entries never count. Probe candidates are the deduplicated union of all IPv4 answers (system included for evidence, never for quorum). AAAA is recorded, never probed. This makes the four outcomes independently failable: `dns` (fewer than two working resolvers), `connect` (no reachable address at all — only reachable when dns already failed, kept as a distinct recorded outcome per the locked design), `certificate` (reachable but no verified address), `http` (verified address but a route fetch fails).
- **D4 — One verified address feeds TLS evidence and every route fetch.** `verified_address` = first probe (in dedup order) with `verified: true`. `sni` keeps its existing `{subject, san, issuer, covers_host}` shape, populated from the verified probe's certificate (`covers_host = verified_address !== null`; Node's `checkServerIdentity` already enforces SAN coverage when verification passes, so `sanCoversHost`/`parseSubjectAlternativeNames` are reused only to populate the field). `probeRoutes` fetches each route over `https.request({host: verified_address, servername: hostname, headers: {host: hostname}, ca?})`, `redirect: manual` semantics — no fetch to `https://hostname`, no synthetic status: a transport failure records `status: 0` and fails the `http` outcome; the 599 sentinel is deleted.
- **D5 — Redirects re-enter the same resolution path.** `createRouteProbe` takes `resolveVerifiedAddress: (host) => Promise<string | null>`; on a 3xx `Location` whose host differs, it calls that callback for the redirect host, then continues the fetch to the returned verified address with `servername`/`Host` switched to the redirect host (bounded: max 5 hops, same-host redirects followed directly). The collector wires the callback to a `resolveVerifiedAddressForHost` helper that runs `resolvePublicAddresses` → dedup → `probeTls` → first verified (no quorum — quorum is a gate-level rule for the canonical host only). No verified address for the redirect host records `status: 0`.
- **D6 — Verdict enum: `ready | authoritative_dns_mismatch | dns | connect | certificate | http | cert_pack_scope_unavailable`.** The four outcome names are the verdicts, matching the brief's outcome vocabulary. `authoritative_dns_mismatch` stays first (the Cloudflare record consistency guard; record content and the `192.0.2.1`/`100::` placeholder list never become probe targets). `cert_pack_scope_unavailable` stays last: `cert_pack_status` is fetched only when `verified_address === null && probes.some(reachable)` (the terminal certificate branch), and `permission_missing` upgrades `certificate` to `cert_pack_scope_unavailable`. Removed verdicts: `resolver_stale`, `dns_convergence_pending`, `edge_certificate_unready`, `route_http_failure`. `placeholder_backed` no longer bypasses anything — placeholders never reach the probe set because probe addresses come only from public DNS.
- **D7 — Halt codes renamed to outcome names.** Add `CUSTOM_DOMAIN_DNS_FAILED`, `CUSTOM_DOMAIN_CONNECT_FAILED`, `CUSTOM_DOMAIN_CERTIFICATE_FAILED`, `CUSTOM_DOMAIN_HTTP_FAILED` to `HALT_CODES`, `deploy-error.schema.json` `error_code` enum, and `kit/quickref.md`; remove `CUSTOM_DOMAIN_RESOLVER_STALE`, `CUSTOM_DOMAIN_DNS_CONVERGENCE_PENDING`, `CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY`, `CUSTOM_DOMAIN_ROUTE_HTTP_FAILURE`. `CUSTOM_DOMAIN_AUTH_DNS_MISMATCH` and `CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE` unchanged.
- **D8 — Contract shape.** `CustomDomainReadiness` (non-skipped): `{skipped, verdict, authoritative_dns (unchanged), resolvers: ResolverAddressObservation[], probes: TlsProbeResult[] & {address}, verified_address: string | null, sni, routes, cert_pack_status}`. `ResolverObservation`/`SniObservation`/`RouteObservation` type aliases updated; `observed_target`/`is_stale`/`resolverConverged`/`resolverConvergenceProven`/`fetchDohTarget`/`createResolverCollector`/`CnameResolver`/`resolveCname` deleted. Both schemas mirror this: `resolverReadiness` → `{resolver_id, a, aaaa, error?, local?, working}`; new `tlsProbeReadiness` `{address, reachable, verified, error?, certificate?}`; `customDomainReadiness` required list gains `probes`, `verified_address`.
- **D9 — Dependency seam.** `CustomDomainReadinessDependencies` becomes `{authoritativeDns, resolvePublicAddresses, probeTls, probeRoutes, certificatePacks}` — `sni` and `route` are replaced. Factories: `createPublicAddressResolver(fetcher, systemResolver)`, `createTlsProbe({ca?, port?})`, `createRouteProbe({ca?, port?, resolveVerifiedAddress})`. `createDefaultReadinessDependencies(authoritativeDns, certificatePacks)` wires defaults with no `ca`/`port` (production). Tests inject `resolvePublicAddresses` pointing at fixture addresses and `probeTls`/`probeRoutes` built by the factories with `ca`/`port` bound to a local TLS fixture — trust is never mocked.
- **D10 — Local TLS fixture via openssl.** A test helper spawns `openssl` (verified present, 3.6.4) once per run into the fixture temp dir: fixture CA (`req -x509 -newkey rsa:2048`), server CSR, then `x509 -req -CA ca -extfile <san>` for a valid cert and `-not_before/-not_after 2020…` for an expired cert (verified working). `https.createServer({key, cert})` on `127.0.0.1:0` serves both TLS probes and route fetches; SANs can cover multiple fixture hosts for the redirect case.
- **D11 — `customDomainLivenessFromReadiness` guards empty routes.** Failure verdicts now carry `routes: []`; return `{skipped: true, reason: "custom_domain_readiness_not_ready"}` when `routes[0]` is absent (dead value on the failure path, but must not crash). Success path unchanged.
- **D12 — Doc surfaces updated in place.** `kit/quickref.md` halt-code list and `SKILL.md` (`:178` phase row, `:243` invariant) describe the public-resolution gate and new codes. Outside the design's owned-surface list; flagged for review rather than left stale.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — full rewrite of collectors/classifier; `resolverIds` :56, `sanCoversHost` :63, `defaultSni` :127, `defaultRoute` :157, `classifyReadiness` :176, halt map :229
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `CustomDomainReadiness` :287-330
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES`, `ReadinessHalt`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `customDomainLivenessFromReadiness` :941, `assertReadyCustomDomain` :960, `createGoLiveReadinessDependencies` :970, call site :1843-1851, `expectedCustomDomainTarget` :894
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `customDomainReadiness` :355-390, `resolverReadiness` :437, `sniReadiness` :447, `routeReadiness` :458
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `error_code` enum, mirrored `$defs`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `readinessDependencies` :212-247, classify tests :2929-3130, go_live readiness tests :2757-3280
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` :88-97 and `SKILL.md` :178, :243 — doc surfaces
- `issues/chart/go-live-domain-probe/forks/resolution-path.md` — locked fork ("7a | 8a")

## Interfaces

```ts
type ResolverAddressObservation = {
  resolver_id: string;
  a: string[];
  aaaa: string[];
  error?: string;
  local?: boolean;   // system entry only; excluded from quorum
  working: boolean;  // collector-computed: ≥1 IPv4 answer reachable
};

type TlsProbeResult = {
  address: string;
  reachable: boolean;
  verified: boolean;
  error?: string;
  certificate?: { subject: string; san: string[]; issuer: string };
};

type CustomDomainReadinessDependencies = {
  authoritativeDns(input: ReadinessCollectorInput): Promise<AuthoritativeDnsObservation>;
  resolvePublicAddresses(input: ReadinessCollectorInput): Promise<ResolverAddressObservation[]>;
  probeTls(input: { hostname: string; address: string }): Promise<TlsProbeResult>;
  probeRoutes(input: { hostname: string; address: string; route_paths: string[] }): Promise<RouteObservation[]>;
  certificatePacks(input: ReadinessCollectorInput): Promise<CertificatePackLookup>;
};

createPublicAddressResolver(fetcher, systemResolver) → resolvePublicAddresses impl
createTlsProbe(options?: { ca?: string | string[]; port?: number }) → probeTls impl
createRouteProbe(options: { ca?: string | string[]; port?: number; resolveVerifiedAddress(host): Promise<string | null> }) → probeRoutes impl
```

## Checklist

1. `domain-readiness.ts`: replace CNAME-observation collector with `createPublicAddressResolver` (D2); add `createTlsProbe` (D1) and `createRouteProbe` (D4/D5); rewrite `collectCustomDomainReadiness` orchestration (D3/D4/D6); rewrite `classifyReadiness` verdict chain (D6); rewrite `readinessHaltCodes` (D7); delete `defaultSni`, `defaultRoute`, `createResolverCollector`, convergence helpers, `resolveCname` import.
2. `contracts.ts`: new `CustomDomainReadiness` shape (D8).
3. `halt-codes.ts`: swap four codes (D7).
4. `deploy-core.ts`: guard `customDomainLivenessFromReadiness` (D11); `createGoLiveReadinessDependencies` unchanged signature, now returns the new dependency shape (D9).
5. `deploy-log.schema.json` + `deploy-error.schema.json`: verdict enums, `resolverReadiness`, new `tlsProbeReadiness`, `customDomainReadiness` required/properties, `error_code` enum (D6-D8).
6. `deploy-core.test.ts`: rewrite `readinessDependencies` to the new seam; add TLS fixture helper (D10); update all `classifyReadiness` fixtures and go_live readiness tests to new verdicts/codes; add the criterion-4 scenario tests (stale-local/healthy-public pass; A working + B stale-unreachable + C error → `CUSTOM_DOMAIN_DNS_FAILED`; two working + one failure → pass; expired or untrusted cert → `CUSTOM_DOMAIN_CERTIFICATE_FAILED`; TLS good + route failure → `CUSTOM_DOMAIN_HTTP_FAILED`; wrong-destination record + valid TLS/HTTP → `CUSTOM_DOMAIN_AUTH_DNS_MISMATCH`; cross-host redirect re-resolves through `resolveVerifiedAddress`).
7. `kit/quickref.md`, `SKILL.md`: code list and readiness descriptions (D12).
8. Run verification below.

## Done-criteria mapping

- Criterion 1 (`resolvePublicAddresses`, per-candidate probes with shared results, verified target reused, `rejectUnauthorized:false` gone): D1-D4, checklist 1.
- Criterion 2 (contract carries four outcomes + resolver table; schemas + emitted artifacts validate; halt map per outcome; 599 gone): D6-D8, checklist 2/5.
- Criterion 3 (consistency check kept; probe addresses only from public DNS; placeholders never probed): D3/D6, `authoritative_dns_mismatch` first in the chain.
- Criterion 4 (named test scenarios): checklist 6.
- Criterion 5 (`bun run test:cf-workers-deploy`, `bun run hooks:parity && bun run contracts:verify`): verification below.
- Criterion 6 (live read-only invocation, operator-owned): open limitation below — not agent-executable.

## Verification

- `bun run test:cf-workers-deploy` from repo root (must use `./`-prefixed path internally — already does).
- `bun run hooks:parity && bun run contracts:verify` from repo root (blocking `checks.test`).
- Emitted `workers-go-live-evidence.json` (success) and `workers-deploy-error.json` (each failure verdict) validate via `writeJsonAtomic` and the test `validateWithSchema` assertions.

## Implementation notes

2026-09-18, constraints found while writing worker briefs; each refines a plan decision without changing it:

- `probeRoutes` takes `resolveVerifiedAddress` as an input field, not a `createRouteProbe` option (refines D5/D9). The collector passes its own `resolveVerifiedAddressForHost` closure, so an injected `probeRoutes` still exercises the real redirect re-resolution path through the injected `resolvePublicAddresses`/`probeTls`. `createRouteProbe` binds only `{ca?, port?}`.
- `Host` header on route fetches is set explicitly via `headers: {host: hostname}`; `https.request` would otherwise send the IP. Port is not appended (fixture TLS servers ignore Host).
- `probeTls` reads `socket.getPeerCertificate()` inside the error handler too: Bun supplies the peer cert on cert-rejection errors, which populates `certificate` evidence on the `certificate`-failure path.
- TLS fixture certs are generated lazily on first use with the real `Bun.spawn` captured at module load, because tests stub `Bun.spawn` for wrangler; generation must not route through the stub.
- `placeholder_backed` loses its quorum bypass (consequence of D6, not a new decision): the old model skipped convergence for placeholder records; the new gate always requires ≥2 working DoH resolvers since probe addresses come only from public DNS. The three placeholder tests are rewritten to assert records stay informational.

## Open limitation

Done-criterion 6 is operator-owned: one read-only invocation of the readiness path against an operator-named hostname using the deploy skill's env-bound Cloudflare credentials, JSON retained; the mutating go-live is not run. The agent can prepare the invocation but cannot name the operator's hostname; this stays open until the operator runs it.
