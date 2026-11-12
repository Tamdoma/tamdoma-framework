# Public liveness (#608)

## Question

Q1. What decides that a fresh domain resolves during deploy liveness?
- a Any one public DoH resolver (Cloudflare, Google, plus the existing list) returning an A or AAAA address; serving is then proven by the pinned HTTPS check.
- b A quorum of two public resolvers (the Workers readiness rule).
- c The zone's authoritative nameservers.

Q2. Which deploy HTTP checks stop using the OS resolver?
- a Every one in the pages lane: liveness settle, liveness GET and every URL-smoke request connect to the publicly resolved address with hostname SNI, Host and certificate verification.
- b Only the settle lookup.

Q3. Where does the shared part live and who uses it?
- a One shared resolver and pinned fetch in `_shared/libraries/cf-transport/` with an offline-seam entry; pages liveness and URL smoke use it; `transport.lookup` is deleted; `dev-cf-workers-deploy` `domain-readiness.ts` and `dev-build-emdash` `verify-go-live.ts` take their DoH query from it and keep their own verdict rules.
- b Fix pages only; leave the sibling copies.

Q4. Does the purchase lane's `adoptExistingZone` NS check (`resolveNs` through the OS stub) move onto the shared resolver here?
- a No: recorded only; it is not liveness, no report names it, and domain-lane owns that function's next change.
- b Yes, as its own leaf.

### Carries

- Signposts (forks/signposts.md Taken): 1a, 3a (a fix that exists in a sibling copy is merged into one shared part), 4a, 5a (recorded real replies at the parse boundary), 7a (outside fact: live outside state wins).
- Closed #19 (commit 30197c0a89) fixed the same mechanism in `dev-cf-workers-deploy` readiness; the 2026-09-18 operator decision kept that lane's 2-of-3 resolver rule and a separately reported local resolver (issues/closed/go-live-domain-probe/chart/forks/resolution-path.md).
- Operator instruction, whole session: do more with less.

## Findings

Merged map notes: slots/public-liveness-merged.md (from slots/map-{A,B,C,D}.md, written blind).

Charting observations, A, 2026-11-12, free unauthenticated reads, Bun 1.4.4, this machine (systemd-resolved stub 127.0.0.53):

- P1 DoH A query for elkgrovefootnotes.com (a live satellite): Cloudflare `https://cloudflare-dns.com/dns-query` HTTP 200 Status 0, answers 188.114.97.8, 188.114.96.8; Google `https://dns.google/resolve` HTTP 200 Status 0, answers 188.114.96.12, 188.114.97.12 (different anycast addresses); Quad9 `https://dns.quad9.net:5053/dns-query` timed out after 10 s (Bun fetch) and curl -m 10 returned 000 with 0 bytes, matching D's empty body. Negative shape (Status 3 with SOA authority) recorded by B (slots/map-B.md E2, E4). Cleanup: none needed. Limits: proves reply shapes and that Quad9's JSON endpoint is unreachable from this machine today; not the historical negative-cache incident.
- P2 Pinned Bun fetch: `fetch("https://188.114.96.8/", { headers: { Host }, tls: { serverName: "elkgrovefootnotes.com" }, redirect: "manual" })` returned 200 text/html with the site title. Against 8.8.8.8 with serverName elkgrovefootnotes.com it failed `ERR_TLS_CERT_ALTNAME_INVALID`, so Bun verifies the certificate against `tls.serverName`; any Cloudflare anycast address serves the zone's certificate by SNI (openssl to 1.1.1.1 with that SNI showed CN=elkgrovefootnotes.com). Cleanup: none. Limits: Bun 1.4.4 only; does not prove redirect re-pinning or AAAA connects.

- P3 DoH for workers.dev names (pitch hosts, D L3), Cloudflare DoH, 2026-11-12T16:45Z: `workers.dev` Status 0 with A answers; a nonexistent `example-pitch.workers.dev` Status 3 with SOA authority TTL 1800 (clyde.ns.cloudflare.com), so a pitch host looked up before it exists is negative-cached up to 30 minutes too. Cleanup: none. Limits: no real account-subdomain pitch host read.
- C (rebuttal, 2026-11-12): Quad9 `:5053/dns-query` timed out at 12 s and `:443/dns-query` answered "DoH unable to decode BASE64-URL" to a JSON name/type query.

## Taken

A's pick, 2026-11-12, under full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12). A's answer, not operator words. Merged notes slots/public-liveness-merged.md; rebuttals slots/rebuttal-{B,C,D}.md.

- Q1: 1a. Resolution is decided by the first positive A answer from Cloudflare (`https://cloudflare-dns.com/dns-query`) or Google (`https://dns.google/resolve`) DoH JSON; the query returns on the first positive without waiting for the other, each request is bounded by the time left to the settle deadline, a DoH failure (network, HTTP status, non-JSON, DNS Status other than 0 or 3) is kept apart from NXDOMAIN, and both failing at the deadline halts `LIVENESS_SETTLE_TIMEOUT` naming each resolver's last error; there is no OS-resolver fallback. Only `Status`, `Answer[].type` and `Answer[].data` are read, addresses selected by `type === 1`. IPv4 only. Serving stays proven by the HTTPS check (B F15). Decided by 7a (outside fact wins) and 1a (removes the stall class). Rejected 1b: one lagging public resolver restores the stall (D). Rejected 1c: needs NS names and UDP 53 (A,C,D). Quad9 left out of this lane's list (P1, C, D). Standing dissent: B F19 keeps IPv6.
- Q2: 2a. Liveness settle, the liveness GET, every URL-smoke request and `runPerPitchDeploy`'s liveness connect to a publicly resolved address with `tls.serverName` and `Host` set to the hostname and normal certificate verification (P2). Liveness keeps following redirects: each hop's host is resolved through the same public resolver and pinned (B F16), so the gate does not change; URL smoke keeps `redirect: "manual"`. Rejected 2b: moves the stall to the GET loop and fails URL smoke at once (A,B,C,D). Standing dissent: D L4 would make liveness manual.
- Q3: 3a. One shared public resolver and pinned fetch in `_shared/libraries/cf-transport/` with an offline-seam entry (D L6), the resolver list passed by the caller (D L1). Leaf 1 moves pages liveness, URL smoke and pitch liveness onto it and deletes `transport.lookup` and its offline twin. Leaf 2, blocked by leaf 1, moves `dev-cf-workers-deploy` `domain-readiness.ts` and `dev-build-emdash` `verify-go-live.ts` onto the shared DoH query, each keeping its own verdict rule and resolver list, and replaces EmDash's untyped `dohIp` parser with typed selection (B F17). Pinned-fetch copies (Workers https.request probes, EmDash `makePinnedFetch` via curl) stay; recorded only. Decided by 3a (a fix in a sibling copy is merged into one shared part) and 1a (the live harm fix first). Rejected 3b: #19 fixed one copy and #608 came back in the next (D M5). C would order the shared part with the sibling merge first; A puts the pages fix first.
- Q4: 4a. `dev-cf-domain-purchase` `adoptExistingZone` keeps `resolveNs`; recorded only for domain-lane. Rejected 4b: outside this chart's destination and no report names it. C and D (optional) would include it.

Correction, A, 2026-11-12, after the focused final check (slots/final-check-{B,C,D}.md); binding where it changes the answer above:

- Query shape (C FC2): the shared DoH query takes the resolver list and the record types from the caller; pages passes Cloudflare and Google with type A; Workers readiness keeps its three resolvers and types A and AAAA, so its recorded `resolvers[].aaaa` evidence is unchanged.
- Timing (D F5, C FC3): each DoH request has its own cap, the smaller of the settle poll interval (5 s) and the time left, and every poll asks every listed resolver again; a hung resolver cannot hold a poll. Outside settle, the caller's timeout signal bounds the query.
- Resolution count (C FC3, D F8): each check resolves a host once, not once per request; URL smoke resolves its origin once per run and pins every request to that address; liveness resolves each redirect hop's host once.
- Seam (D F7): the shared pinned fetch takes the hostname URL plus the address and builds the address URL only inside the real transport, so the offline seam and injected `deps.fetch` keep seeing hostnames.
- Consumers (D F6): leaf 1's criteria name the shutdown redeploy (`scripts/shutdown-core.ts`, driven by `admin-satellite-network-decommission`) beside network deploy, per-site deploy and pitch deploy.

Correction 2, A, 2026-11-12, after the second focused check (slots/final-check2-{B,C,D}.md); binding where it changes the answers above:

- Address failover (C FC3): a check keeps every address the resolve returned and spreads its GET attempts across them, so one edge address that does not yet serve the certificate cannot fail the check while another serves.
- URL-smoke resolve (D G5): URL smoke uses the addresses liveness proved in the same call. Where no liveness ran before it (`maybeHashIdenticalUpdate`, `finishActivatedDeploy` under a recorded log, the shutdown rerun), it runs the same settle resolve as liveness and fails under `LIVENESS_SETTLE_TIMEOUT` with each resolver's error, never as `URL_SMOKE_FAILED`.

Later charting observation, A, 2026-11-12T16:56Z, free unauthenticated DoH A queries (curl): `www.github.com` on Cloudflare answers a type-5 CNAME first (`data: "github.com."`) then a type-1 A `140.82.121.4`; Google the same with trailing dots (`140.82.121.3`); `www.microsoft.com` answers two CNAMEs before the A. EmDash `verify-go-live.ts` `dohIp` returns the first `data` containing a dot, so on this real reply it returns `github.com.` as the address. Limits: proves the reply shape and the parser's wrong pick by reading; no run of `dohIp` against the reply. Record for leaf shared-dns-query (P4).

Correction 3, A, 2026-11-12, after the leaf review (slots/leaf-review-{B,C,D}.md); binding where it changes the answers above:

- Failover budget (B F23): one liveness attempt is a bounded round across the candidate addresses, so `liveness_check_attempts: 1` reaches a serving address after a failing one.
- URL-smoke resolve (C): only `maybeHashIdenticalUpdate` runs URL smoke with no liveness before it. `finishActivatedDeploy` under a recorded log runs no smoke, and the shutdown rerun runs liveness first. Correction 2's list narrows to that one path.
- Query contract (B F26, C, D B3, D B4): the per-request cap is a caller argument (pages passes the smaller of 5 s and the time left; Workers can keep 30 s). The result is kept per record type, a first positive for one type never cuts off another, and one-resolver calls are supported.
- Pinned fetch (C, D B5): the caller's `tls` options merge with `serverName`, so a test `ca` reaches the real transport, and the URL's port is kept.
- Address channel (C, D B7): addresses travel beside `DeployLog["liveness_check"]`, never inside it; `data/deploy-log.schema.json` stays unchanged.
- Pitch (B F25, D B2): pitch deploy runs liveness only, as today.

No further peer check: every line adopts a peer's own fix.

Fixture capture, A, 2026-11-12T17:04:39Z, free unauthenticated DoH JSON GETs, run from issues/chart/deploy-lane/fixtures/ (B F27): for n in www.github.com example.com deploy-lane-proof.invalid: `curl -s -m 10 -H 'accept: application/dns-json' "https://cloudflare-dns.com/dns-query?name=$n&type=A" > cloudflare-$n-A.json` and `curl -s -m 10 "https://dns.google/resolve?name=$n&type=A" > google-$n-A.json`; plus `curl -s -m 10 -H 'accept: application/dns-json' "https://cloudflare-dns.com/dns-query?name=example.com&type=AAAA" > cloudflare-example.com-AAAA.json`; capture time in CAPTURED. Result: eight complete bodies, 251 to 299 bytes; Cloudflare `www.github.com` lists type 5 `github.com.` then type 1 `140.82.121.3`. Cleanup: none. Limits: addresses and TTLs as of capture; no client domain (N6).
