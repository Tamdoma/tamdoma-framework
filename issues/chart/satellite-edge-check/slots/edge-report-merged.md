# edge-report, merged notes (A, B, C), 2026-12-03

Sources: edge-report-A.md, edge-report-B.md, edge-report-C.md. Tags name the slots whose own notes hold the line.

## Q1 · runs, record, visibility
- (a) (A,B,C) every site deploy that runs liveness records `edge_check` beside `liveness_check`; never shutdown or pitch. Cost: one optional schema field, one type, generated schema refresh, test doubles.
- (b) rejected (A,B,C): redeploys stay blind with no setter; gating needs `prior_state` the follow-up path lacks (edge-redirects.md correction 2) (B,C).
- (c) rejected (A,B,C): single-site runs and follow-ups have no network summary; the status report reads `deploy_log.json` (B,C).
- Skipped shape `{ skipped: true, reason }` like `url_smoke`; a dry run records skipped, never a fake pass (B,C).
- Schema: `edge_check` under `properties` only, not `required`; a 1.1.0 log without it still validates (A,B,C). `gather-network-state.ts` validates every deploy log against the strict schema (C).
- Visibility: the run's `writeLogFacts` text (the reply the operator and the caller read; nothing prints to stdout) names each site whose edge is not a permanent redirect, keeping the `site-X: deployed` / `already_deployed` prefixes existing tests assert (A,B,C).
- Paths not running it: `maybeHashIdenticalUpdate` (runs no liveness, writes no log) records and prints nothing, so an old result is never shown as fresh (B,C). Shutdown builds its rewritten log without `edge_check` so a stale value is not carried (B).
- Reconciled sites: `reconcilePendingSite` finishes through `finishActivatedDeploy` and drops the log; run-network reports those sites' edge too (C).
- `finishActivatedDeploy` `recorded` guard stays keyed on liveness, url-smoke and version/hash (C).
- Differ: one function for the edge check and its skip rule only (B) vs folding liveness + url-smoke + edge into one shared helper at the three call sites (C). A: the three copies already differ in url-smoke skip handling; folding is allowed when each path's behavior is kept, and is left to the plan.

## Q2 · requests, bound, pass
- (a) (A,B,C) two requests, redirects off, one attempt each under `liveness_check_timeout_seconds`; pass = 301 or 308 and `new URL(location, requestUrl).href === "https://<domain>/"` (A,B,C); every other outcome recorded with detail, never thrown.
- Apex request reuses the addresses liveness just settled; only `www.<domain>` gets one DoH round through `settleAddresses` (single round, capped), never the settle loop (B,C).
- Probes run side by side; each probe has one shared timeout signal across its addresses; unread bodies are cancelled (C). B: first address only. A: C's form keeps a dead first address from reading as an error at no extra wall time.
- Catch only around the DoH round and the two requests; record the error text (B).
- (b) rejected (A,B,C): 1800 s settle and 60 × 30 s retry per site against a www that has no record today, and it throws.
- (c) rejected (A,B,C): path keeping belongs to the off-route setter design; stated under "does not prove".
- Differ: A records only (B: A records are enough; proxied hosts publish A, shown by liveness passing on all 5 AAAA-`100::` sites; pinning IPv6 needs brackets) vs `[1, 28]` plus an IPv6 bracket fix in `pinnedFetch` (C, with a local `::1` repro showing the unbracketed address falls back to OS DNS). A: A records only. The bracket bug is unreachable today (no caller passes an IPv6 address) and is recorded only.
- Record shape: one shape per request that cannot hold a contradictory state: `url` plus either a response (`status_code`, `location`) or a failure (`unresolved` with resolver detail, or `error`), and a derived pass flag (B,C).

## Q3 · close #855
- (a) (B,C) leaf carries #855 in `sources`; landing closes it. #855's expected behaviour accepts "or the deploy reports that it does not"; an open issue no grant lets anyone act on is stock; every later deploy of an unfixed site shows the gap. The close comment's first sentence says the deploy reports the gap and does not fix it, then names the cut setters, the design path satellite-live-edge/forks/edge-redirects.md and what unblocks them (a recorded custom-domain deploy with a satellite token, or a Cloudflare write grant) (B,C).
- (b) (A, withdrawn) keep #855 open as the setters' home. A withdraws: the per-deploy report is the reminder, and the open item has no owner this session. C cites ownerless-reports 3a, which signposts 8a lists as spent; the argument stands without it.
- No new setter issue is filed (B).

## Q4 · charting proof
- (a) (A,B,C) already run three times independently with the framework's `queryDns` and `pinnedFetch`: http 301 to apex (github.com), www 301 to apex (www.github.com), http 200 no Location (example.com), 301 to a non-apex Location (cloudflare.com), AAAA-only host unresolved under A (ipv6.google.com), NXDOMAIN unresolved. 50 to 320 ms per host.
- Does not prove: a satellite zone's real answers (the #855 report supplies those), path keeping, a rejected TLS request, Workers custom-domain timing right after deploy (A,B,C).
- (b) rejected (A,B,C): N7 declined, nothing the leaf relies on is gained. (c) rejected as the proof (A,B,C); the local seam is the leaf's red-first test.

## A's proposed final shape (for the rebuttal)
Q1 (a) with every agreed line above; helper folding open for the plan. Q2 (a) with apex address reuse, one www DoH round, side-by-side probes with a shared per-probe timeout and failover, A records only, the union record. Q3 (a). Q4 (a). Red-first test on the injected seam (`doh`, `pinned`) with cases: redirect to apex (pass), 308 (pass), 200, 301 to another host, unresolved, rejected request; plus a 1.1.0 log without the field validating.
