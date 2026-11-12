# Design: shared-dns-query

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

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 3a (a fix that exists in a sibling copy is merged into one shared part, not ported a second time), 5a (recorded real replies at the parse boundary).

Exclusions: Q1's resolver list, IPv4-only rule and first-positive verdict, Q2's pinned checks, address failover and the URL-smoke resolve are pages-lane decisions owned by leaf pages-public-liveness; this leaf keeps each consumer's own verdict rule, resolver list and record types. The Workers quorum weakened by an unreachable Quad9 (D, final check) is recorded only, not changed here. Pinned-fetch copies (Workers `https.request` probes, EmDash `makePinnedFetch`) stay (Q3).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: the existing Workers readiness tests (synthetic DoH payloads in `dev-cf-workers-deploy/test/deploy-core.test.ts`) and EmDash go-live tests are the regression proof that verdicts and evidence did not change; the CNAME-first behavior is a bug fix proven red first on the recorded `www.github.com` body (`issues/chart/deploy-lane/fixtures/cloudflare-www.github.com-A.json`), committed unchanged as a fixture. No live call. Lesson retirement follows the lesson rule's Retire clause: the untyped parser is the only reachable path that selects DNS answers by punctuation (the other DoH copy selects by type), so removing it stops the mechanism on every reachable path.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (`createPublicAddressResolver`, `fetchDohAddresses`), `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` (`dohIp`, `DOH_BASE`, its callers), their tests (`dev-cf-workers-deploy/test/deploy-core.test.ts` readiness cases, `dev-build-emdash/test/go-live-checks.test.ts`, `route-cli.test.ts` where it touches DoH), `learnings/LESSONS.md` (one line) and `learnings/history/2026-10-02-dns-answer-record-types.md`.

Consumed interface (owner: leaf pages-public-liveness, which accepts it in its brief): the shared DoH query on `cloudflareTransport()`, taking hostname, resolver list (one resolver supported), record types, a per-request cap and a deadline or signal, returning per record type addresses, none, or per-resolver failures (C, D C3, B F26).

States this change alters and their consumers:

- Workers readiness scheduling: today it awaits every resolver (30 s each) because `classifyReadiness` counts working resolvers. Decided: readiness calls the query once per resolver with types A and AAAA and a 30 s cap, so verdicts and `a` / `aaaa` / `working` observations stay the same; error wording may change.
- Workers readiness fetch injection: `createDefaultReadinessDependencies` passes a fetcher used by tests. Open for the plan: how tests keep injecting DoH replies once the query lives in the transport (the transport seam, or a fetcher parameter on the query).
- EmDash fetch injection: `verify-go-live.ts` takes `fetchImpl` for DoH in tests. Same open question.
- `GO_LIVE_DNS_FAILED` messages: kept as the failure code.

Dependencies: `blocked-by: pages-public-liveness`, for the shared DoH query it adds.
