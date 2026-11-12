# Design: pages-public-liveness

## Binding decisions, verbatim

From issues/chart/deploy-lane/forks/public-liveness.md, "## Taken" (A's picks under full autopilot, with three corrections; the last correction binds where it changes an earlier answer):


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

Correction 3, A, 2026-11-12, after the leaf review (slots/leaf-review-{B,C,D}.md); binding where it changes the answers above:

- Failover budget (B F23): one liveness attempt is a bounded round across the candidate addresses, so `liveness_check_attempts: 1` reaches a serving address after a failing one.
- URL-smoke resolve (C): only `maybeHashIdenticalUpdate` runs URL smoke with no liveness before it. `finishActivatedDeploy` under a recorded log runs no smoke, and the shutdown rerun runs liveness first. Correction 2's list narrows to that one path.
- Query contract (B F26, C, D B3, D B4): the per-request cap is a caller argument (pages passes the smaller of 5 s and the time left; Workers can keep 30 s). The result is kept per record type, a first positive for one type never cuts off another, and one-resolver calls are supported.
- Pinned fetch (C, D B5): the caller's `tls` options merge with `serverName`, so a test `ca` reaches the real transport, and the URL's port is kept.
- Address channel (C, D B7): addresses travel beside `DeployLog["liveness_check"]`, never inside it; `data/deploy-log.schema.json` stays unchanged.
- Pitch (B F25, D B2): pitch deploy runs liveness only, as today.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 3a (a fix in a sibling copy is merged into one shared part; a test that encodes the defect changes with the fix), 5a (recorded real replies kept as fixtures at the parse boundary), 7a (outside fact: live outside state wins).

Exclusions: moving `dev-cf-workers-deploy` `domain-readiness.ts` and `dev-build-emdash` `verify-go-live.ts` onto the shared query belongs to leaf shared-dns-query, which is blocked by this leaf; this leaf does not change either. The purchase lane's `resolveNs` stays (Q4). The reconcile decisions belong to leaf rebuilt-attempt-reset.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: DoH replies are an outside stage; the recorded real bodies in `issues/chart/deploy-lane/fixtures/` (example.com A and AAAA, `deploy-lane-proof.invalid` NXDOMAIN, `www.github.com` CNAME-first, from Cloudflare and Google, captured 2026-11-12T17:04:39Z, commands in the fork) are copied unchanged into the leaf's test fixtures at the parse boundary and never hand-patched; failure variants (timeout, HTTP error, non-JSON, SERVFAIL) are hand-written negative inputs. The pinned connect is proven at the real boundary with a local `Bun.serve` TLS server and a test certificate authority passed as the caller's `tls.ca` (observed at charting, readiness proof 3); that local server and CA setup inside a test is not machinery. The local-NXDOMAIN case is an injected failing OS lookup and hostname fetch, never a change to system caches. No live call in the leaf's proofs. No client domain in committed fixtures (N6 pending).

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/cf-transport/` (`transport.ts`, `index.ts`, `cf-transport.test.ts`), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` and `liveness.md`, `subroutines/validation/url-smoke/index.ts` and `url-smoke.md` where it names resolution, `scripts/deploy-core.ts` and `scripts/shutdown-core.ts` only where they pass addresses from liveness to URL smoke, `scripts/libraries/contracts.ts` only if the settle result type that carries addresses beside `DeployLog["liveness_check"]` lives there (`data/deploy-log.schema.json` is not owned and does not change), `test/offline-cloudflare/` (seam entries, DoH hosts), and the tests of these files (`test/url-smoke.test.ts`, `test/subroutines/validation/liveness.test.ts`, `test/shutdown-core.test.ts`, `test/deploy-core.test.ts` where it mocks `node:dns/promises`).

Interfaces (names are the plan's): a public address query `(hostname, resolvers, types, perRequestCap, signal-or-deadline) -> per record type: addresses | none | failure with per-resolver errors`, one resolver being a supported call; a pinned fetch `(hostnameUrl, address, init) -> Response` that keeps the URL's port and merges `init.tls` with `serverName`. Consumer: leaf shared-dns-query uses the per-type result, single-resolver calls and its own cap. Both on the object `cloudflareTransport()` returns, so the one existing seam covers them (D L6).

States this change alters and their consumers:

- `transport.lookup` removed. Consumers: `checkLiveness` (moves to the query), `test/offline-cloudflare/self-test.test.ts` (asserts the lookup twin; changes with it), `test/deploy-core.test.ts` and `test/shutdown-core.test.ts` (`node:dns/promises` mocks; change with it).
- The offline fetch throws on unknown hosts: the DoH hosts become known to the seam, or the query is seamed directly. Open for the plan: which, keeping hostname-keyed `controls.liveness`.
- URL smoke gains an address input. Consumers: `runSingleSiteDeploy`, `maybeHashIdenticalUpdate`, `shutdown-core.ts`. Decided: addresses flow from liveness when it ran in the same call, beside the persisted `liveness_check` value; `maybeHashIdenticalUpdate` runs the settle resolve. `runPerPitchDeploy` runs liveness only and `finishActivatedDeploy` under a recorded log runs no smoke.
- Liveness redirect handling moves from Bun's automatic follow to a manual follow that re-resolves and pins each hop. Open for the plan: the hop limit, matching Bun's default follow limit so the gate does not change.

Reusable after checking preconditions: `domain-readiness.ts` `fetchDohAddresses` shows the parse shape (it awaits every resolver with a 30 s timeout, so its scheduling is not reused). Its local TLS test setup uses `tls.connect`, not `fetch`, so the pinned-fetch proof follows readiness proof 3 instead.

Dependencies: none.
