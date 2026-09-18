# Brief 1: readiness test surface rewrite (deploy-core.test.ts)

## 1. Goal

Rewrite the readiness test surface in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` to the new public-resolution model (plan D1-D11). The file must compile and exercise the new dependency seam; it will be RED until unit 2 lands the runtime. Deliver red evidence, not green.

## 2. Numbered acceptance criteria

1. `readinessDependencies` builds `CustomDomainReadinessDependencies` with the new keys `{authoritativeDns, resolvePublicAddresses, probeTls, probeRoutes, certificatePacks}`; `sni`/`route` keys are gone.
2. A TLS fixture helper generates a fixture CA and server certs via real `openssl` (lazy, real `Bun.spawn` captured at module load) and serves them through `https.createServer` on `127.0.0.1:0`.
3. New scenario tests exist and assert: stale local + healthy public passes; resolver A working + B unreachable + C error → `CUSTOM_DOMAIN_DNS_FAILED`; two working + one failure → pass; expired or untrusted cert → `CUSTOM_DOMAIN_CERTIFICATE_FAILED`; TLS good + route failure → `CUSTOM_DOMAIN_HTTP_FAILED`; wrong-destination record + valid TLS/HTTP → `CUSTOM_DOMAIN_AUTH_DNS_MISMATCH`; cross-host redirect re-resolves the redirect host through `resolvePublicAddresses`.
4. Every existing readiness test is updated to the new verdicts (`dns`, `connect`, `certificate`, `http`, `authoritative_dns_mismatch`, `cert_pack_scope_unavailable`), codes (`CUSTOM_DOMAIN_DNS_FAILED`, `CUSTOM_DOMAIN_CONNECT_FAILED`, `CUSTOM_DOMAIN_CERTIFICATE_FAILED`, `CUSTOM_DOMAIN_HTTP_FAILED`), and facts shape (`resolvers` entries `{resolver_id, a, aaaa, error?, local?, working}`, `probes`, `verified_address`).
5. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` parses and runs; readiness tests fail only on missing exports/behavior (red), never on syntax or type errors in the test file itself.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `readinessDependencies` :212-247, classify tests :2929-3130, go_live readiness tests :2757-3280, `createResolverCollector` test :3105-3130, `afterEach` restore :698-703
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — current exports being replaced
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` :287-330 — current `CustomDomainReadiness`
- `issues/open/go-live-domain-probe/go-live-public-resolution/plan.md` (in the registered checkout, not the worktree) — D1-D12 and Implementation notes
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Only file changed: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

New dependency seam (unit 2 implements; write against these names):

```ts
type ResolverAddressObservation = {
  resolver_id: string; a: string[]; aaaa: string[];
  error?: string; local?: boolean; working: boolean;
};
type TlsProbeResult = {
  address: string; reachable: boolean; verified: boolean;
  error?: string; certificate?: { subject: string; san: string[]; issuer: string };
};
// dependencies: { authoritativeDns, resolvePublicAddresses, probeTls, probeRoutes, certificatePacks }
// probeTls(input: {hostname, address}) → TlsProbeResult
// probeRoutes(input: {hostname, address, route_paths, resolveVerifiedAddress}) → RouteObservation[] ({path, status})
// factories exported from domain-readiness.ts:
//   createPublicAddressResolver(fetcher, systemResolver)
//   createTlsProbe(options?: {ca?: string | string[]; port?: number})
//   createRouteProbe(options?: {ca?: string | string[]; port?: number})
//   resolvePublicAddressesForHost helper used by collector for redirects (not needed by tests)
```

New `CustomDomainReadiness` non-skipped shape: `{skipped, verdict, authoritative_dns, resolvers, probes, verified_address, sni, routes, cert_pack_status}`; verdict enum `ready | authoritative_dns_mismatch | dns | connect | certificate | http | cert_pack_scope_unavailable`. `sni` keeps `{subject, san, issuer, covers_host}`.

Fixture helper sketch: `tlsFixture()` lazily creates `<fixture.root>/tls/`, spawns real openssl (`req -x509 -newkey rsa:2048` CA; `req -newkey` + `x509 -req -CA ca -CAkey -CAcreateserial -extfile <san-file>` for valid; `-not_before 20200101000000Z -not_after 20200201000000Z` for expired), returns `{ca, port, close}` wrapping `https.createServer({key, cert}, handler).listen(0, "127.0.0.1")`. Capture `const realSpawn = Bun.spawn` at module top; use it inside the helper.

`readinessDependencies` new options (rename/replace as needed): `resolver_entries?: ResolverAddressObservation[]` (default: three working DoH entries answering `["203.0.113.10"]` plus a `local` system entry), `probes?: TlsProbeResult[]` (default: one `{address:"203.0.113.10", reachable:true, verified:true, certificate:{subject:"www.example.test", san:["www.example.test"], issuer:"Fixture CA"}}`), `route_status`/`route_statuses`/`route_calls`/`cert_pack_*`/`placeholder_backed` kept. `resolvePublicAddresses` default returns `resolver_entries`; `probeTls` default returns `probes.find(p => p.address === input.address)`; `probeRoutes` default maps `route_paths` to statuses and must record `resolveVerifiedAddress` calls when tests pass a spy via options.

For real-TLS tests, inject `resolvePublicAddresses` returning entries whose `a` is `["127.0.0.1"]`, and `probeTls: createTlsProbe({ca: fixture.ca, port: fixture.port})`, `probeRoutes: createRouteProbe({ca: fixture.ca, port: fixture.port})`. Untrusted-cert test uses `createTlsProbe({port})` without `ca`.

Redirect test: server answers `301` with `Location: https://other.example.test/landing` for `/`, `200` for `/landing`; cert SANs cover both `www.example.test` and `other.example.test`; injected `resolvePublicAddresses` returns `["127.0.0.1"]` for any host and records calls; assert it was called with `other.example.test` and the run reaches `ready`.

## 5. Do-not, reasons and exceptions

- Do not edit any file outside `test/deploy-core.test.ts`; runtime and schemas are unit 2. Exception: none — return a mismatch instead.
- Do not mock TLS trust: no fake `probeTls` returning `verified` for the real-TLS scenario tests (injected `probes` arrays are fine for classify/fixture-style tests that never touch a socket). Reason: standing design "never mock trust". Exception: none.
- Do not weaken or delete a scenario the plan names; if an existing test contradicts the new model (e.g. placeholder bypass, `dns_convergence_pending`), rewrite it to assert the new behavior and say so in the report. Exception: none.
- Do not add `rejectUnauthorized` anywhere. Reason: locked design. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restating: exclusions above stand; the only escape is a mismatch return or a revised brief.

## 6. Ordered steps

1. Rewrite `readinessDependencies` + `ReadinessDependencyOptions` to the new seam (criteria 1, 4).
2. Add the `tlsFixture` helper with lazy openssl generation (criterion 2).
3. Update every `classifyReadiness` facts literal and go_live readiness test to new verdicts/codes/shape (criterion 4). Placeholder tests become "placeholder records stay informational; quorum still required".
4. Replace the `createResolverCollector` test with a `createPublicAddressResolver` test: fake fetcher returning DoH `Answer` type-1/28 entries, fake system resolver; assert `{resolver_id, a, aaaa, working}` per entry and that a fetch failure sets `error` (not empty arrays).
5. Add the seven scenario tests (criterion 3).
6. Run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; paste the red output showing failures are missing-export/assertion failures only (criterion 5).

Advisory size: 1 file, under 40 turns.

## 7. Commands

Changed-test command (run it; it does not execute this test file but is the configured gate):

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

Red/green evidence command for this unit (run and paste output):

```
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

## 8. Done-when, evidence and report

File parses and runs under `bun test`; readiness tests fail red on missing runtime exports/behavior, zero failures from test-file syntax or stale verdict names in assertions. Paste both command outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
