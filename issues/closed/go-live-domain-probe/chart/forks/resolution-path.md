# Resolution path

## Question
Q7. Gate go-live on public readiness (resolve public A/AAAA once, connect by that address with servername and Host kept, verify the certificate) and report local resolver health separately, or keep the workstation resolver in the gate?
Q8. What proves public propagation: one designated public resolver, a small explicit resolver set with per-resolver outcomes, or every returned edge address?

### Carries
- Halt map `domain-readiness.ts:229-240` and contracts `contracts.ts:290-310` change with the outcome model.
- Consumer diagnostic used `curl --resolve`, a one-off, not the fix.

## Findings
- better-than-training (both): Node TLS docs (nodejs.org/api/tls.html) read 2026-09-18: `servername` with an IP `host` keeps SNI; `rejectUnauthorized:false` disables trust and expiry checks, so SAN match alone is not readiness.
- better-than-training (B): Cloudflare proxy status docs (developers.cloudflare.com/dns/proxy-status/): proxied records publish edge addresses, not the API record content.
- better-than-training (both): `domain-readiness.ts` lines above; the route fetch shares the broken resolver, so a TLS-only fix leaves the gate wrong.
- Q7 recommendation (both): public readiness gate, one resolved target fed to TLS and HTTP, four distinct outcomes.
- Q8 recommendation (both): small explicit resolver policy with recorded per-resolver results and bounded address attempts. Quorum and IPv4/IPv6 requirement need the operator because they change when deploys proceed.

## Taken
Operator 2026-09-18: "7a | 8a"
Public readiness gate with one resolved target, full certificate verification, four distinct outcomes, local resolver reported separately. Propagation: per-resolver results recorded; success is at least two of three resolvers returning a working IPv4 address; IPv6 recorded, not required. Foreclosed: hostname connect, single designated resolver.
