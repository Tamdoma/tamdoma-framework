# Implementation report: go-live-public-resolution

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Head: `1bc8e9605` — "go-live readiness: public DoH resolution with per-address TLS verification"

Two delegated units: (1) test-surface rewrite, (2) runtime + schemas + docs. B removed dead `sanCoversHost` and a redundant type alias after unit 2.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — full rewrite: `createPublicAddressResolver` (DoH A/AAAA per resolver + `local` system entry; DoH `Status` 0/3 = empty answer, anything else = `error`), `createTlsProbe` (default verification, `reachable` vs `verified` split via cert-error codes, peer cert captured on rejection), `createRouteProbe` (`https.request` by verified address with `servername`/`Host` kept, 5-hop cross-host redirect re-resolution, `status: 0` on transport failure — 599 gone), collector dedup/quorum/`verified_address`/cert-pack gating, classifier chain `authoritative_dns_mismatch → dns → connect → cert_pack_scope_unavailable/certificate → http → ready`, new halt map.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `CustomDomainReadiness`: verdicts `ready | authoritative_dns_mismatch | dns | connect | certificate | http | cert_pack_scope_unavailable`; `resolvers` → `{resolver_id, a, aaaa, error?, local?, working}`; added `probes` and `verified_address`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — added `CUSTOM_DOMAIN_{DNS,CONNECT,CERTIFICATE,HTTP}_FAILED`; removed `RESOLVER_STALE`, `DNS_CONVERGENCE_PENDING`, `EDGE_CERTIFICATE_UNREADY`, `ROUTE_HTTP_FAILURE`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `customDomainLivenessFromReadiness` guards empty `routes` (failure verdicts carry `routes: []`).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`, `data/deploy-error.schema.json` — verdict enums, `resolverReadiness`, new `tlsProbeReadiness`, `probes`/`verified_address` required, `error_code` enum swap.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `readinessDependencies` rewritten to the new seam; `tlsFixture` helper (openssl-generated CA + server certs, `https.createServer` on `127.0.0.1:0`, real `Bun.spawn` captured at module load); all readiness tests updated; 7 new scenario tests covering every criterion-4 case.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`, `SKILL.md` — halt-code list and readiness descriptions (flagged in plan D12 as outside the design's owned-surface list).

## Commands run

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — **154 pass, 0 fail**, 802 expect calls (final run after B cleanup).
- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- Red evidence (unit 1, before runtime): 130 pass / 24 fail, all failures on missing exports or old-verdict assertions — fail-first confirmed.
- Greps: zero `rejectUnauthorized`, zero `599`, zero old verdict/code names in the skill.

## Known limitations

- `connect` verdict has no dedicated test and is shadowed by `dns` in the real flow (quorum requires reachable addresses, so `connect` can only fire when dns already failed); kept as a distinct recorded outcome per locked design.
- Route transport-failure `status: 0` and the 5-hop redirect cap have no dedicated test; covered indirectly by the redirect-ready test and the no-599 grep.
- System-resolver `ENOTFOUND`/`ENODATA` treated as empty answer (parity with DoH NXDOMAIN); other system errors recorded as `error`.
- `sni.covers_host` is derived from `verified_address !== null` (Node's `checkServerIdentity` enforces SAN coverage during verification); `sanCoversHost` helper deleted as dead code.

## Unverified criteria

- Criterion 6 (live read-only invocation against an operator-named hostname) is operator-owned per the design; not run. Everything else verified by the green suite above.
