# Merged notes: public-liveness (#608)

Sources: map-A.md, map-B.md, map-C.md, map-D.md, each written blind.

## Verified

- Liveness settle uses `transport.lookup` = `node:dns/promises` lookup (OS getaddrinfo); liveness is its only production caller (A,B,C,D).
- The liveness GET and every URL-smoke request use hostname fetch through the same OS path; fixing settle alone moves the stall to the GET loop (60 x 30 s) and makes URL smoke fail at once (no retry) (A,B,C,D).
- `dns.resolve*` would not escape: resolv.conf points at the 127.0.0.53 stub (C,D).
- Public resolvers hold their own negative cache; Cloudflare DoH lagged Google 15 min in #608 (A,B,C,D).
- Sibling copies: `dev-cf-workers-deploy` `domain-readiness.ts` (3 DoH resolvers, per-address TLS and route probes, 2-of-3 rule) (A,B,C,D); `dev-build-emdash` `verify-go-live.ts` (1 DoH resolver, `curl --resolve`, `makePinnedFetch`, also used by `crawl-compare.ts`) (C,D).
- Purchase lane has no DoH in code; `adoptExistingZone` calls `resolveNs` through the OS stub (B,C,D).
- Quad9 JSON endpoint gave an empty body or timeout from this machine (D; A charting proof P1).
- Bun fetch with `tls.serverName` to an IP verifies the hostname certificate (D P6; A charting proof P2).

## Q1 what decides resolution

- a Any one public resolver positive, then pinned verified HTTPS proves serving (A,B O7,C,D). Reason: a positive answer for a new name cannot be stale; a quorum brings the stall back while one resolver holds NXDOMAIN (D). Cost: no claim of worldwide propagation (B R1).
- b Quorum 2-of-3 (none for pages; kept for Workers by its own 2026-09-18 decision) (B,D).
- c Authoritative NS (none): needs NS names and UDP 53 (A,C,D).
- DoH failures are kept apart from NXDOMAIN; all providers failing halts naming each error, never falls back to the OS resolver (B O9, C, D P2).

## Q2 which checks

- a Liveness settle, liveness GET and every URL-smoke request pinned (A,B,C,D). Redirects: URL smoke stays `redirect: manual`; liveness follow must re-resolve and re-pin per hop or stay manual (B R6, C F5, D P6).

## Q3 shared part

- a One shared resolver plus pinned fetch in `_shared` (A,B,C,D). Location: `cf-transport` (A,D) or new `_shared/libraries/public-dns/` (C). Consumers: pages liveness and URL smoke; Workers readiness takes its DoH query from it and keeps its verdict and TLS probes (A,B,C,D); emdash `verify-go-live.ts` takes it too (C,D). `transport.lookup` and its offline twin go (A,B,C,D); `resolveNs` stays for purchase (B).
- Split: one leaf (B, A) or pages first then readiness merge as a dependent leaf (C L1 then L2, D L2 then L3).

## Q4 purchase NS

- a Leave out (B preserves `resolveNs`).
- b Include: C (in L2), D (optional L4, or hand to domain-lane).

## Pitfalls and what removes them

- Never weaken TLS: pin with SNI and Host, verify against the hostname (A,B,C,D); proven on Bun (P2).
- Read only Status, Answer[].type, Answer[].data; Google adds a trailing dot; select by type, not punctuation (B,D P3,P5).
- Anycast: resolvers return different addresses; never compare sets (C; P1).
- IPv6: Workers readiness probes IPv4 only; pages must not lose current IPv6 reach (B R2) vs probe v4 only (C).
- DoH polling volume over 1800 s: back off or round-robin (C).
- Offline seam: the preload registers a transport; the new member needs a seam entry (A,D).
- Fixtures: four recorded DoH bodies (B E1-E4) at the parse boundary; client domains anonymized under N6 (C).

## Points where slots differ

- Q3 location (cf-transport vs new module) and whether emdash joins.
- Q3 split into one leaf or two.
- Q4 purchase NS in or out.
- IPv6 handling.
