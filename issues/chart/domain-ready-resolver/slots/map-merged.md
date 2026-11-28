# Map merged: domain-ready-resolver

From map-A.md, map-B.md, map-C.md, each written blind. Tags name the slots whose own map holds the line.

## Mechanism (A,B,C)

- `adoptExistingZone` (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts`) reads NS through `resolveNsDefault` = `cloudflareTransport().resolveNs` = `node:dns/promises` `resolveNs` (OS stub, `127.0.0.53` on this host (B)). A throw and a different set both halt `CF_ZONE_DELEGATION_MISMATCH`; success writes one `system` attempt.
- `domain-ready.ts` `finishSites` `lookup` calls it for both modes, one read per site per run, no poll (A,B,C). `purchase-domains.ts` never calls it (B,C). New-mode domains reach it right after registration, when caches are hottest (C).
- `cf-transport` `queryDns` already reads NS (type 2) unchanged; it races resolvers and keeps only the first positive per type (A,B,C). Proven free 2026-11-24 by A (`cloudflare.com`, unregistered `.com`) and B (`example.com`, unregistered `.com`, `www.github.com`).
- `CloudflareTransport.resolveNs` has one production caller (A,B,C). Test users: `cf-transport.test.ts` (live OS call, (B)), offline twin `offlineResolveNs` and `self-test.test.ts`, `deploy-core.test.ts` and `shutdown-core.test.ts` stubs (A,B,C).
- `offlineFetch` answers DoH only for type 1 and NXDOMAIN for other types; `run-satellite-update-replay.ts` runs adoption under this seam, so the twin must answer type 2 from `state.zones[].name_servers` in the same leaf (B,C).
- `purchase-log.schema.json` `attempts` items are free objects; pages preflight reads only `all_resolved` (A,B,C). No schema change, no migration (8a).
- Halt code readers: the core, `per-network.md`, `adopt-existing-zone.md`, `verify-activation.md`, `run-fixtures.ts`, `domain-ready.test.ts` (A,B,C). `NETWORK_INCOMPLETE` summary prints only `site_id: code`, so the code name is all the operator sees first (C).
- `.com` negative TTL 900 s: public resolvers that were asked also cache NXDOMAIN up to 15 minutes (A,B,C, RFC 2308 section 5).

## Forks and positions

F1 Source of the NS read.
- Public DoH, Cloudflare and Google, through `queryDns`, type 2, no OS fallback (A,B,C).
- Rejected: OS plus retry or wait (2a: a wait raise is never a fix) (A,B); TLD servers over UDP 53 (deploy-lane 1c) (A,B,C); querying the zone's own `name_servers`, which answer regardless of delegation (C); Cloudflare-only (C); quorum with Quad9 (C); Registrar API or RDAP read (B).
- Resolver list: state the purchase lane's two URLs once in the core, the caller passing the list per deploy-lane Q3 (A,B). C would export one shared default list from `cf-transport` or reuse pages `RESOLVERS`.

F2 Verdict.
- One `queryDns` call per resolver; pass when any resolver returns exactly the zone's set; mismatch when some resolver returned a set and none matches; otherwise the new code (A,B,C). C adds: accept as soon as a match arrives without waiting on a hung sibling; a per-request cap bounds the wait anyway.
- Rejected: one racing call (arrival order decides; stale old set wins) (A,B,C); both must agree (one lagging resolver restores #871) (A,B,C).

F3 Halt codes.
- Two codes: `CF_ZONE_DELEGATION_MISMATCH` only for an answered, different set; a new code (name open, e.g. `CF_ZONE_DELEGATION_UNVERIFIED`) when no resolver returned a set, carrying each resolver's outcome; both keep "rerun later" (mismatch: fix nameservers) (A,B,C).
- Rejected: one code with a better message (the report's complaint is the name) (A,B,C); three codes splitting NXDOMAIN from resolver failure (same operator step, needs a tie-breaker on mixed outcomes) (B,C).

F4 Seam and dead surface.
- `adoptExistingZone` and `RunDomainReadyOptions` take a `queryDns`-typed dependency defaulting to `cloudflareTransport().queryDns`; delete `ResolveNs`, `resolveNsDefault`, `CloudflareTransport.resolveNs`, the `node:dns` import in `transport.ts`, `offlineResolveNs` and its `dns` call kind and tests that only cover them; teach `offlineFetch` type 2 (B,C; A: delete the member and twin).
- C: keep the DoH fetcher separate from the Cloudflare API fetcher so API-only stubs keep working (plan detail).
- C: extend the existing `cf-transport.test.ts` static guard to ban `node:dns`/`resolveNs` in the purchase skill. A, B: removal is the fix (4a); no new guard named.
- Rejected: keep `ResolveNs` and swap the default body; a `string[]` or throw cannot carry per-resolver outcomes (B,C).

F5 Propagation record: one attempt per resolver (URL, outcome, nameservers, timestamp); `all_resolved` stays the pass flag (A,B,C).

F6 New mode keeps the NS read (one rule for both modes) (B). Not raised by A or C; both assume it.

F7 Timing: one round per run, per-request cap from the caller (C: 5000 ms like pages), no poll (A,B,C).

Re-decision of deploy-lane Q4 under 3a: every recorded reason is gone (#871 names it; domain-lane handed off with no open leaf on the function); the check moves (A,B,C).

Split: one leaf; the twin and production change together (A,B,C).

## Outside operations

- DoH GET type 2 at Cloudflare and Google with `accept: application/dns-json` (A,B,C); proven free (A, B). Recorded NS reply fixtures are not yet captured; the existing DoH fixtures hold types 1 and 28 only (B,C).
- Cloudflare zones GET: unchanged (A,B,C).

## Pitfalls

- Public negative cache inside the TLD's negative TTL: reported honestly under the new code, no poll (A,B,C).
- Hosts blocking both DoH endpoints: the new code names each resolver's error; no OS fallback (B,C).
- Leaving `transport.resolveNs` invites a fourth copy after #19, #608 (B).
- Trailing dots and case: `normalizeNameserver` covers them (A,B,C).
- `run-fixtures.ts` "unresolvable nameservers as a delegation mismatch" is a false expectation after the split (A,B,C).
- Empty `zone.name_servers` would match an empty answer set (C). Not raised by A or B.
- Do not touch `dev-cf-workers-deploy` `domain-readiness.ts` local diagnostic (operator decision in #19) (B,C).

## Where slots differ

- D1 Resolver list home: core constant (A,B) vs shared export in `cf-transport` (C).
- D2 Static guard extension: none (A,B) vs extend the existing guard (C).
- D3 Empty `name_servers` guard (C only).
- D4 Early accept on first match without waiting for the sibling (C only).
