# Blind notes, slot B: edge-report

Written 2026-12-03 against main 7277b65be1. Paths are under `.claude/skills/` unless they start with `issues/`. All code evidence is tier better-than-training, inspected 2026-12-03, unless marked.

## Q1. Which runs, where recorded, how seen

### Pick: (a), with four amendments

Every satellite site deploy that runs liveness records `edge_check` in `deploy_log.json`. Shutdown and pitch never run it.

- A1. The field is optional in the schema, like `url_smoke`. `data/deploy-log.schema.json` has `additionalProperties: false` at the top level and `url_smoke` is absent from `required`. That is the existing way a legacy log stays readable (signpost 6a allows it for an existing outside artifact).
- A2. Skipped shape mirrors liveness: `{ skipped: true, reason }`. A dry run records skipped, not a fake pass. `checkLiveness` returns a made-up 200 on a dry run. The edge check must not copy that, because a made-up "redirects fine" line is a false report.
- A3. The operator sees it in the reply text that already exists. The per-site reply is `DONE\nLog: <path>` (deploy-core.ts, three `writeLogFacts` calls). The network reply is one line per site, `<site_id>: deployed` (run-network.ts, `lines`). `runSingleSiteDeploy` already returns the `DeployLog`, so run-network can append the edge result to that site's line with no new channel. Print a line only for a site whose edge is not a permanent redirect.
- A4. One function holds the check and its skip rule. The three call sites each pass the apex `addresses` liveness already returned.

Reason: with no setter this session, the first deploy is not special. The operator fixes the edge by hand after the first deploy, and the next redeploy is the first run that can show the fix worked. Already-deployed networks get the report at their next redeploy at no extra cost.

Cost: one DoH round and two HTTP requests per site deploy. Measured below at under 0.2 s per host on public hosts. One optional schema field, one new type, generated schema refresh, fixtures for the three paths.

### Rejected

- (b) First deploy only. It came from the 2026-11-24 design where the check ran only where the setter ran. There is no setter now. It also needs `prior_state`, which the skipped-liveness follow-up does not have (issues/chart/satellite-live-edge/forks/edge-redirects.md, correction 2), so it adds a stored field to do less.
- (c) Network summary only. A single-site run and a liveness follow-up have no network summary. Reply text is not a durable record, and the status report reads `deploy_log.json` (cast-satellite-status-report/scripts/gather-network-state.ts names `deploy-log.schema.json`).

### Evidence

- deploy-core.ts: liveness runs in `finishLivenessFollowUp`, `finishActivatedDeploy` and the plain path of `runSingleSiteDeploy`. All three write the log through `writeJsonAtomic(..., deployLogSchema)`.
- deploy-core.ts `maybeHashIdenticalUpdate`: a fourth success path. It runs url-smoke without liveness, writes no log and returns the prior log. The fork does not list it.
- shutdown-core.ts: builds the rewritten log as `{ ...receipt, ... }` and validates it with the same schema.
- contracts.ts `DeployLog`: `url_smoke` sits beside `liveness_check`. Commit dbce1a1f05 added `url_smoke` without changing `_schema_version` "1.1.0".

### Pitfalls

- P1. Shutdown carries a stale `edge_check`. Its spread of `receipt` copies the deploy's value into a log that describes a different run. Removed by: shutdown builds its log without the field, with a test on a receipt that holds one.
- P2. Hash-identical redeploy prints an old result. The returned prior log holds an earlier run's `edge_check`. If run-network prints from the returned log, an operator who fixed the edge by hand still sees the old failure. Removed by: either the hash-identical path prints no edge line, or it runs the check and prints the fresh result without writing the log. I pick print nothing, since that path writes no log today.
- P3. The schema is strict, so the type and the generated schema must change together. Removed by: `bun run skills:generate-schemas` in the leaf and a schema test for both shapes plus a legacy log with no field.
- P4. A report nobody must read. The 2026-11-24 chart rejected a recorded-only check for this reason. Removed by: A3, the result is in the run's reply, not only in a file.

## Q2. Requests, bounds, passing

### Pick: (a), with three amendments

- A5. The `http://<domain>/` request reuses the apex addresses liveness just settled. No second DoH lookup for the apex. Only `www.<domain>` needs one DoH round, through `settleAddresses` (single round, capped, never the settle loop).
- A6. Passing compares parsed URLs, not raw strings: status 301 or 308, and `new URL(location, requestUrl).href` equals `https://<domain>/`.
- A7. A records are enough. P7 from the map is answered: no AAAA lookup is needed.

One attempt per request under `liveness_check_timeout_seconds` (default 30). First settled address only, no failover. Worst case per site is about 5 s DoH plus 2 × 30 s. Every outcome is recorded with its detail and nothing throws, including a rejected request (TLS failure, refused connection, timeout).

Reason: nothing was set, so there is nothing to wait for. One round answers "does it redirect now".

Cost: a www record created seconds before the deploy could read as unresolved once. That is a true report of that moment, and the next deploy corrects it.

### Rejected

- (b) Settle loop and retry budget. `resolveLivenessAddresses` waits `liveness_settle_timeout_sec` (default 1800 s) and then halts. On a network without a www record that is 30 minutes per site and a throw, against a destination that says "recorded, not thrown". Liveness's retry budget is 60 attempts × 30 s backoff.
- (c) A third request on a non-root www path. Path keeping is a property of the setter design, which is off route. The destination and #855's expected behaviour name two addresses. Cost of rejecting: a hand-made www redirect that sends every path to the homepage reads as passing. Record that under "does not prove".

### Evidence

- liveness/index.ts: `PAGE_DNS_TYPES = [1]`. `settleAddresses` is the exported one-round lookup. `resolveLivenessAddresses` is the loop that halts `LIVENESS_SETTLE_TIMEOUT`. `checkLiveness` returns `addresses` beside the log value.
- _shared/libraries/cf-transport/transport.ts `pinnedFetch`: swaps the hostname for the address, sets `host` and `tls.serverName`. No scheme check.
- Measured, 2026-12-03, bun 1.4.5, the framework's own `queryDns` and `pinnedFetch` with liveness's two resolvers, type A, `redirect: "manual"`:
  - `http://example.com/` → 200, no Location.
  - `http://github.com/` → 301, `https://github.com/`.
  - `https://www.github.com/` → 301, `https://github.com/`.
  - `https://www.github.com/a/b?x=1` → 301, `https://github.com/a/b?x=1`.
  - `http://www.cloudflare.com/` and `http://developers.cloudflare.com/` → 301 to the same host on https (Cloudflare's own edge).
  - `https://ipv6.google.com/` (AAAA only) → unresolved, both resolvers `no-answer`.
  - `https://no-such-host-zzq.example/` → unresolved, both resolvers `nxdomain`.
  - Each host took 50 to 172 ms in total.
- Tier operator (intake, #855): liveness and url_smoke passed on all 5 sites while each zone held only AAAA `100::` for the apex. Liveness resolves A only, so the public answer for that proxied record included A addresses. That settles A7.
- Tier model-knowledge, no stronger source searched: Cloudflare's Always Use HTTPS answers 301. `100::` is the placeholder Cloudflare writes for a Workers custom domain.

### Pitfalls

- P5. `pinnedFetch` on plain http was never used in the repo before. Removed by: the measurement above (four http URLs answered correctly), kept as the charting proof.
- P6. Raw string compare of Location fails on a harmless variant such as a relative or mixed-case value. Removed by A6.
- P7. A www host with a DNS record but no certificate rejects the request instead of answering. No public host I probed shows this. Removed by: a local test where the injected `pinned` rejects, asserting the outcome is recorded with the error text and nothing throws.
- P8. `mergeAddresses` reads type 28 answers that `PAGE_DNS_TYPES` never asks for. It is dead today and harmless. The leaf must not turn AAAA on to "fix" P7 of the map: pinning to an IPv6 address needs bracketed hosts in `pinnedFetch` and this host may have no IPv6 route. Removed by A7.
- P9. Catching every error to honour "never thrown" can hide a programming error. Removed by: catch only around the DoH round and the two requests, and record the error message in the outcome.

## Q3. Does the leaf close #855

### Pick: (a)

The leaf carries #855 in `sources` and landing closes it. The close comment names what was cut (the `always_use_https` setter and the www redirect Worker), where the design is kept (issues/chart/satellite-live-edge/forks/edge-redirects.md), and what unblocks it (a recorded custom-domain deploy with a satellite token, or a Cloudflare write grant).

Reason: #855's expected behaviour reads "answers http and www with a permanent redirect ..., or the deploy reports that it does not". The second half is met in full. An issue left open for work that no grant allows is an open item nobody can act on. After this leaf, every deploy of an unfixed site prints the gap, which is a better reminder than an open issue.

Cost: the setter work has no open GitHub item. This reverses my own 2026-11-24 note (B G1, "#855 stays open"). That note was written when both checks and setters went off route and nothing in #855 was delivered.

### Rejected

- (b) Unsourced leaf, #855 stays open. The leaf would deliver exactly what #855's expected behaviour allows and then not be credited to it. #855's title also says no step "checks" either address, and that part is fixed.

### Evidence

- Tier operator: issues/chart/satellite-edge-check/INTAKE.md, #855 "Expected behavior" and "Urgency" (workaround: change each account by hand).
- issues/chart/parked-needs/slots/map-merged.md, M7a (B) and M7b (C).
- issues/chart/satellite-edge-check/forks/signposts.md, 5a(5): GitHub closes with a comment are allowed.

### Pitfalls

- P10. The close reads as "sites now redirect". Removed by: the comment's first sentence says the deploy reports the gap and does not fix it.
- P11. The setter design is lost in a chart folder. Removed by: the close comment quotes the file path and the missing proofs. Filing a follow-up issue is an option I leave to A (see U4).

## Q4. Charting proof for the outside operation

### Pick: (a), and it is already run

The measurement under Q2 is that proof: the framework's `queryDns` and `pinnedFetch`, unchanged, against public hosts that show a permanent redirect on http, a permanent redirect from www to apex, a 200 with no redirect, a host with no A record and an NXDOMAIN host. A can rerun it in under a minute.

What it does not prove:
- N1. What a satellite zone answers. #855 itself supplies that as tier operator: http 200, www no record.
- N2. Whether an absent www record reads `nxdomain` or `no-answer`. Both map to "unresolved", so the leaf treats them the same and records the resolver detail.
- N3. The rejected-request case (P7), which only the local seam shows.
- N4. That a www redirect keeps the path (rejected Q2 c).

Reason: signpost 4a asks for a charting proof of any outside operation, N7 forbids a test deploy, and the operation here is two public read-only request kinds the repo already makes for liveness.

Cost: none beyond the run already done.

### Rejected

- (b) Park for a real domain. Contradicts N7 ("no test deploys, do your best") and 4b was not taken. A real domain would add only N1, which the report already gives.
- (c) Local server only. It cannot show that `pinnedFetch` works over plain http against a real edge or what the two DoH resolvers return for a missing record. Those are the outside facts. The local seam is still needed as the red-first test, so (a) and a local test both ship, for different jobs.

### Evidence

- The Q2 measurement, 2026-12-03.
- liveness/index.ts `LivenessDeps`: `doh`, `fetch`, `sleep` and `pinned` are injectable, so the red-first test needs no network.
- issues/chart/satellite-live-edge/forks/edge-redirects.md Findings: recorded domains are anonymized, no network folder is on this host.

### Pitfalls

- P12. Public hosts change their answers. Removed by: the proof is a charting record with a date, not a committed test. Committed tests use the injected seam only.
- P13. The red-first test passes for the wrong reason if it only checks that a field exists. Removed by: three cases with distinct expected outcomes (redirect to apex, 200, unresolved) plus the rejected-request case.

## Questions the fork does not ask

- U1. Does the hash-identical redeploy path report the edge? It runs no liveness and writes no log. My pick: no check and no printed line there (P2).
- U2. Does shutdown strip an existing `edge_check` from the receipt it rewrites? My pick: yes (P1).
- U3. Does the status report (`cast-satellite-status-report`, STATUS.html) show the edge result? It already reads the deploy log. My pick: not in this leaf. The reply line is enough, and the strict-schema reader keeps working because the field is optional.
- U4. Does the close of #855 also file a new issue for the setters? My pick: no, the close comment carries the pointer. A new issue blocked on a grant is the same stale item under a new number.
- U5. What exact shape is one request's outcome? My pick: a union that cannot hold a contradictory state, either a response (`status_code`, `location`) or a failure (`error`), plus `url` and a derived pass flag. One shape for both requests.
- U6. Do the three call sites keep their own copies of the liveness, smoke and edge sequence, or does one function own it? The three copies already differ slightly in how they skip url-smoke. My pick: one small function for the edge check and its skip rule only. Merging the three sequences is a refactor outside this leaf.

## Inputs read and skipped

Read: the fork file, INTAKE.md, forks/signposts.md, the named lines of parked-needs/slots/map-merged.md, satellite-live-edge/forks/edge-redirects.md, liveness/index.ts, cf-transport/transport.ts, the named functions of deploy-core.ts, shutdown-core.ts and run-network.ts, contracts.ts `DeployLog`, `LivenessCheck`, `UrlSmoke`, data/deploy-log.schema.json (required list and strictness).

Skipped: url-smoke/index.ts, run-per-pitch.ts, the website lane (dev-cf-workers-deploy), decommission scripts, all tests and fixtures, Cloudflare public documentation (no fetch made).
