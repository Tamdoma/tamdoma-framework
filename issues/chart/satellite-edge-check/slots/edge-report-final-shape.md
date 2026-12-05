# edge-report, proposed final shape after the rebuttals (A's pick under Full autopilot), 2026-12-03

Base: edge-report-merged.md "A's proposed final shape". Corrections from the rebuttals are marked [corr].

Q1 (a). Every site deploy that runs liveness (deploy-core.ts `finishLivenessFollowUp`, `finishActivatedDeploy` when `recorded` is false, the plain path) records `edge_check` in `deploy_log.json` beside `liveness_check`. Skipped `{ skipped: true, reason }` exactly when liveness is skipped or the run is a dry run, never a fake pass. Shutdown and pitch never run it; shutdown writes its rewritten log without `edge_check`. `edge_check` sits under `properties` only in the hand-maintained `data/deploy-log.schema.json` [corr C Q1.2: not a generated file]; a 1.1.0 log without it validates. The `recorded` guard stays as it is.
- [corr B D1, C Q1.1] One rule for every path: the run's reply text names a site's edge only when this run ran the check. The deploy functions hand run-network this run's edge result beside the returned log, absent when the check did not run; the plan picks the carrier. So the hash-identical path prints nothing and a reconciled site prints only when `recorded` was false. A line appears only for a site whose edge is not a permanent redirect, keeping the existing `site-X: deployed` / `already_deployed` prefixes. Single-site runs name it in their own reply text the same way.
- Open for the plan: one function owns the edge check and its skip rule; folding liveness + url-smoke + edge into one helper at the three call sites is allowed only when each path's behavior is kept.

Q2 (a). `http://<domain>/` reuses the apex addresses liveness just settled. `https://www.<domain>/` gets one capped DoH round with liveness's resolvers, A records only, never the settle loop; [corr C Q2.1] that lookup returns its resolver detail (for example by exporting the existing `queryAddresses`), since `settleAddresses` drops it. The two probes run side by side, each under one shared `liveness_check_timeout_seconds` signal across its addresses, unread bodies cancelled. Pass: status 301 or 308 and `new URL(location, requestUrl).href === "https://<domain>/"`. Record per request: `url` plus either a response (`status_code`, `location`) or a failure (`unresolved` with resolver detail, or `error` with its text), and a derived pass flag. Catch only around the DoH round and the two requests. The `pinnedFetch` IPv6 bracket bug is unreachable (no caller passes an IPv6 address) and recorded only.

Q3 (a). The leaf carries Tamdoma/tamdoma-framework#855 in `sources`. The close comment's first sentence says the deploy now reports the gap and does not fix it; then it names the cut setters (`always_use_https`, the www redirect Worker), the design path issues/chart/satellite-live-edge/forks/edge-redirects.md and what unblocks them (a recorded custom-domain deploy with a satellite token, or a Cloudflare write grant). No new issue is filed.

Q4 (a). The three independent public probes are the charting proof; limits: no satellite zone's real answers, no path keeping, no rejected TLS request, no Workers custom-domain timing.

Proof in the leaf (red first, local, injected `doh` and `pinned` seams):
1. Probe cases: http 301 to apex (pass), www 308 to apex (pass), 200 with no Location, 301 to another host, unresolved www with resolver detail, rejected request with its error text; none throws.
2. [corr B D2] A dry run and a `skip_liveness_check` run record `{ skipped: true, reason }`.
3. [corr B D2] Shutdown over a receipt holding `edge_check` writes a log without it.
4. [corr B D2] Reply text: a line for a failing site, none for a passing site, none on the hash-identical path.
5. A 1.1.0 deploy log without `edge_check` validates against the schema.
- [corr C Q2.2] Test doubles: `deploy-core.test.ts` `laneFetch` keeps the request's protocol so http and https probes are told apart.
