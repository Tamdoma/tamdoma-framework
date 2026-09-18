# Brief: go-live-public-resolution

## What
The go-live readiness gate resolves the custom domain's public A/AAAA through the DoH resolver policy, probes the bounded IPv4 candidates needed to prove at least two resolver answer sets contain a working address, connects TLS and fetches routes by a verified address with `servername` and `Host` kept and certificate verification on, and returns four distinct outcomes: dns, connect, certificate, http. Local resolver health is reported as information. The Cloudflare record check keeps its consistency guard and never supplies probe addresses. IPv6 is recorded, not required.

## Why
`defaultSni` connects by hostname through the system resolver with verification off and folds every error into `covers_host:false`, which the classifier reports as `CUSTOM_DOMAIN_EDGE_CERTIFICATE_UNREADY`, so a stale workstation cache blocks a healthy deploy with the wrong diagnosis (GitHub Tamdoma/tamdoma-framework#19).

## Done-criteria
1. `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` gains `resolvePublicAddresses(host)` returning per-resolver `{resolver, a[], aaaa[], error?}`; probes run per candidate address with results shared for identical addresses; the verified target is used consistently for the final TLS and route checks; `rejectUnauthorized:false` is removed; a resolver query error is never recorded as an empty answer.
2. `contracts.ts:287-330` `CustomDomainReadiness` carries `dns`, `connect`, `certificate`, `http` outcomes and the resolver table; `data/deploy-log.schema.json:135,367-383,447-454` and `data/deploy-error.schema.json` and their fixtures validate the new shape, and emitted success and each failure artifact validate against them. The halt map (`domain-readiness.ts:229-240`) maps each outcome to its own code; the synthetic status 599 is gone.
3. `deploy-core.ts:970-989` keeps the expected-target or placeholder consistency check (:975-986, `domain-readiness.ts:184`) and obtains probe addresses only from public DNS; record content and the placeholder list (`domain-readiness.ts:48`) never become a probe target.
4. Tests in `scripts/test/deploy-core.test.ts` (fixtures :71,:214,:234-238,:2941,:2958,:2994 updated): stale local DNS with healthy public DNS passes; resolver A working, B stale unreachable, C error fails with the dns code; two working answer sets plus one failure passes; certificate expired or untrusted with matching SAN halts with the certificate code; TLS good and route fetch failing halts with the http code; an existing record pointing to the wrong destination with valid TLS and HTTP fails the consistency check; a redirect to another host resolves that host through the same path.
5. `bun run test:cf-workers-deploy` and `bun run hooks:parity && bun run contracts:verify` pass.
6. Live acceptance, owner operator: one read-only invocation of the readiness function against an operator-named hostname the operator already owns, using the deploy skill's registered Cloudflare credentials, with the JSON result retained; the mutating go-live command is not run for this.

