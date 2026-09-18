# Intake: go-live-domain-probe

## Scope
Go-live readiness gates public service readiness with one resolution path and distinct DNS, connect, certificate and HTTP outcomes. Single destination.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#19

## Source: Tamdoma/tamdoma-framework#19

# Go-live readiness gate resolves through the local system resolver and reports DNS failure as an unready edge certificate

Source: Tamdoma/tamdoma-framework#19
URL: https://github.com/Tamdoma/tamdoma-framework/issues/19

Unverified intake. Diagnosed on consumer project d-r-maintenance-office-cleaning; no upstream fix applied.

## Observation

`dev-cf-workers-deploy` route `go-live` refused a correct cutover with:

```
CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY
```

The certificate was fine. The real failure was DNS resolution on the operator's own machine.

`libraries/domain-readiness.ts` `defaultSni` opens `tls.connect({ host })`, which resolves the hostname through the local system resolver. When that resolution fails, the error is swallowed and the probe returns `covers_host: false`, which the verdict at the bottom of the same file reports as an unready edge certificate.

In this case systemd-resolved held a negative cache entry for `www.officecleaning-bergennj.com` from before the nameserver change propagated. Proving the certificate was actually fine took a manual probe that bypasses the resolver:

```
curl -sS -o /dev/null -w '%{http_code}\n' \
  --resolve www.officecleaning-bergennj.com:443:<edge-ip> \
  https://www.officecleaning-bergennj.com/
# 200, SAN *.officecleaning-bergennj.com
```

`resolvectl flush-caches` then made the gate pass with no other change.

The gate therefore reports on the operator's DNS cache rather than on Cloudflare's state, and it reports the wrong cause. A stale negative cache is the normal condition right after a nameserver change, which is exactly when go-live runs.

## Location

Repository `Tamdoma/tamdoma-framework`. Surface: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — `defaultSni` (roughly lines 127-164) and the verdict construction (roughly line 193). Reached from `scripts/deploy-core.ts` `assertReadyCustomDomain` (roughly line 933), called by `runGoLive` (roughly line 1702).

Observed on consumer project `d-r-maintenance-office-cleaning`, workspace `website`, zone `officecleaning-bergennj.com`, running the `go-live` route with `confirm_cutover: true`, `dry_run: false`.

## Reproduction

Deterministic given a stale negative DNS cache.

1. Point a domain's nameservers at Cloudflare and let the local resolver attempt a lookup for the apex or `www` before propagation completes, caching the NXDOMAIN.
2. Wait for propagation, so the record and the edge certificate are both live and reachable.
3. Run the `go-live` route.
4. It fails `CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY`, naming the certificate, which is not the failing component.
5. `resolvectl flush-caches` and re-run. It passes with nothing else changed.

## Expected behavior

Two separate defects.

First, the probe should not depend on the operator's resolver for a fact about Cloudflare. Resolve the edge address from an authoritative or Cloudflare-side source and connect to that address with `servername` set to the hostname, the same shape as the `curl --resolve` above.

Second, a resolution failure is not a certificate failure. `defaultSni` should not collapse a thrown DNS error into `covers_host: false`. The distinct states — cannot resolve, resolved but cannot connect, connected but the certificate does not cover the host — each deserve a distinct code, so the operator is told what to fix.

The first change removes the failure class. The second makes any remaining failure legible.

## Urgency

Medium to high. Not data loss, but it blocks the cutover at the last step with an error that points at the wrong system, and the message actively misleads the operator into investigating Cloudflare certificate provisioning. Workaround is `resolvectl flush-caches` (or the platform equivalent) before re-running, which is only discoverable once the real cause is known.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a, under `.claude/skills/dev-cf-workers-deploy/scripts/`.
- `libraries/domain-readiness.ts:54-58,72-80` queries public DoH for CNAME only; `:96-122` turns failed lookups into empty targets; `:127-164` (`defaultSni`) connects TLS by hostname through the system resolver with `rejectUnauthorized:false` and collapses every error into `covers_host:false`; `:166-169` fetches routes by hostname and collapses failures to status 599; `:183-195` then reports `CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY` (both).
- `deploy-core.ts:970-989` reads Cloudflare DNS records as the authoritative observation; record content is configuration, and proxied records answer with Cloudflare edge addresses publicly. `domain-readiness.ts:48` lists placeholder addresses `100::` and `192.0.2.1` (both).
- `test/deploy-core.test.ts` sni fixtures at :71, :214, :234-238, :2941, :2958, :2994 assume hostname connect.
