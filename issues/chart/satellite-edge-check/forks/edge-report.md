# Edge report after a satellite deploy (#855)

## Question

Q1. Which runs make the edge report, where is it recorded and how does the operator see it? Liveness runs at three site-deploy points in `dev-cf-pages-deploy/scripts/deploy-core.ts` (`finishLivenessFollowUp`, `finishActivatedDeploy`, the plain deploy path), plus shutdown (`shutdown-core.ts`) and pitch deploys, which are not satellite site deploys. The deploy log type is `DeployLog` in `scripts/libraries/contracts.ts`; existing networks hold deploy logs without any edge field.

- (a) Every site deploy that runs liveness records an `edge_check` value in `deploy_log.json` beside `liveness_check`, skipped exactly when liveness is skipped or the run is a dry run; shutdown and pitch never run it. The run's printed result names each site whose edge is not a permanent redirect.
- (b) First deploy only (`run.priorState !== "live"`).
- (c) Recorded only in the network run's summary, no deploy-log field.

Q2. What does the check request, how is it bounded, and what counts as passing? Liveness settles DNS through DoH for up to `liveness_settle_timeout_sec` (default 1800 s) and resolves A records only (`liveness/index.ts` `PAGE_DNS_TYPES = [1]`); the report saw an AAAA-only apex record and no www record.

- (a) Two requests, `http://<domain>/` and `https://www.<domain>/`, redirects off, each host resolved by one DoH round with liveness's resolvers and pinned like liveness, one attempt each under liveness's per-request timeout. Passing is status 301 or 308 with Location `https://<domain>/`. Every other outcome (other status, other Location, unresolved host, request error) is recorded with its detail and never thrown.
- (b) Same requests, but through the settle loop and retry budget liveness uses.
- (c) Also request one emitted non-root path on www to prove the path is kept.

Q3. Does the leaf close #855, or does #855 stay open for the setters (`always_use_https`, the www redirect Worker), which 5a limit 2 and N7 keep off route this session? (map M7)

- (a) The leaf carries #855 in `sources`, so landing closes it; its expected behaviour allows "or the deploy reports that it does not". The close names the setter design kept at satellite-live-edge/forks/edge-redirects.md.
- (b) The leaf is unsourced; #855 stays open as the home of the setter work.

Q4. What charting proof does the leaf's outside operation (public DoH lookups and no-follow HTTP requests to the deployed hosts) get before handoff? No satellite domain is named in #855, the committed fixtures are anonymized, and no network folder is on this host.

- (a) Run the framework's own DoH and pinned-request code against public hosts that show each outcome (a permanent redirect, a 200 with no redirect, an unresolved host), recording what it does not prove.
- (b) Park the chart until a real satellite domain is supplied.
- (c) A local server only.

### Carries

- Destination (CHART.md): after a custom-domain satellite deploy, the deploy records whether `http://<domain>/` and `https://www.<domain>/` answer 301 or 308 to the https apex, beside liveness, as a report that never blocks; an unresolved www is recorded, not thrown.
- Signposts (forks/signposts.md, A's picks under Full autopilot): 1a reproduce on main, cover only what main lacks; 3a remove the free choice at the step the framework owns; 4a deterministic local proof red before the fix, the step that already runs on a real deploy reports the new outcome, the later real run is not a done condition, an outside operation still needs its charting proof; 5a(2) no Cloudflare change of any kind, read-only calls only where a proof needs them; 6a cut over cleanly, tolerate a legacy shape only when reading an existing outside artifact. Needs N7 declined: no test deploy.
- Operator, 2026-12-03, session-wide: "Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."
- Shared map (../parked-needs/slots/map-merged.md): #855 line, M7a (B) and M7b (C), P7 (B), external-operations row "edge check".
- Earlier chart: ../satellite-live-edge/forks/edge-redirects.md (2026-11-24): setters and checks went to Off route together; its recorded design and rejected options.

## Findings

Blind notes: ../slots/edge-report-A.md, edge-report-B.md, edge-report-C.md. Merged: ../slots/edge-report-merged.md. Rebuttals: ../slots/edge-report-rebuttal-B.md, edge-report-rebuttal-C.md. Final shape: ../slots/edge-report-final-shape.md, checked in ../slots/edge-report-final-check-B.md and edge-report-final-check-C.md.

- better-than-training, inspected 2026-12-03 at main 7277b65be1: liveness runs at three site-deploy points in deploy-core.ts; `maybeHashIdenticalUpdate` returns the prior log without liveness; `finishActivatedDeploy` returns the prior log when `recorded`; run-network's reply is `writeLogFacts` text, one `site: status (reason)` line per site; nothing prints to stdout (A,B,C).
- better-than-training: `data/deploy-log.schema.json` is strict (`additionalProperties: false`), hand-maintained (`generate-schemas.ts` writes only `deploy-error.schema.json`), and `cast-satellite-status-report/scripts/gather-network-state.ts` validates every deploy log against it (B,C).
- better-than-training: liveness resolves A only (`PAGE_DNS_TYPES = [1]`); `settleAddresses` drops resolver detail; `pinnedFetch` does not bracket IPv6 literals, so an IPv6 address silently falls back to OS DNS (C, local `::1` repro); no caller passes one today (A,B).
- operator tier (#855): liveness passed on all 5 sites whose only stored record was AAAA `100::`, so the public answer for a proxied Workers custom domain includes A records (A,B,C).
- better-than-training, Google Search Central "Redirects and Google Search" (read 2026-12-03): 301 and 308 are both permanent server-side redirects. Cloudflare "Always Use HTTPS" (dateModified 2026-08-14, read 2026-12-03): zone-wide, all hosts; status code not stated on the page (A).
- Test doubles: `deploy-core.test.ts` `laneFetch` rewrites pinned requests to https (C); the offline world `test/offline-cloudflare/index.ts` answers by hostname only, 200 with no Location, and resolves every zone subdomain including www (B,C final checks).

## Charting proofs

- operation: public DoH lookup (type A, cloudflare-dns.com and dns.google) and pinned GET with `redirect: "manual"` on http and https. command: `bun edge-probe.ts` (scratch, deleted) importing `queryDns` and `pinnedFetch` from `.claude/skills/_shared/libraries/cf-transport/transport.ts`. identity: anonymous public network from this host. version: main 7277b65be1, bun 1.4.5. date: 2026-12-03. result: `http://cloudflare.com/` 301 Location `https://www.cloudflare.com/`; `https://www.cloudflare.com/` 200; `http://example.com/` 200 no Location; `https://www.tamdoma-edge-probe-nx.com/` NXDOMAIN on both resolvers (A). Independent reruns: `http://github.com/` 301 `https://github.com/`, `https://www.github.com/` 301 `https://github.com/`, `https://ipv6.google.com/` unresolved (no-answer) under A, NXDOMAIN host unresolved, 50 to 320 ms per host (B, C). cleanup: none needed (read-only). limits: no satellite zone's real answers (the #855 report supplies those); no path keeping; no rejected TLS request; no Workers custom-domain timing right after a deploy; no 308 seen on the wire (local cases cover it).

## Taken

A's pick under Full autopilot, 2026-12-03. Not operator words. Decided by the operator's session values ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."), signposts 4a, 5a(2) and 6a, and N7.

Q1 (a), Q2 (a), Q3 (a), Q4 (a), in the final shape at ../slots/edge-report-final-shape.md, with one correction from the final checks:

- Q1. Every site deploy that runs liveness (`finishLivenessFollowUp`, `finishActivatedDeploy` when `recorded` is false, the plain path) records `edge_check` in `deploy_log.json` beside `liveness_check`; skipped `{ skipped: true, reason }` exactly when liveness is skipped or the run is a dry run, never a fake pass; shutdown and pitch never run it, and shutdown writes its rewritten log without it. `edge_check` is optional in the hand-maintained schema; a 1.1.0 log without it validates. The `recorded` guard is unchanged. The reply text names a site's edge only when this run ran the check: the deploy functions hand run-network this run's result beside the log, absent when not run (the plan picks the carrier), so hash-identical and recorded reconciles print nothing; a line appears only for a site whose edge is not a permanent redirect, keeping existing line prefixes. Open for the plan: one function owns the check and its skip rule; folding liveness + url-smoke + edge into one helper is allowed only when each path's behavior is kept.
- Q2. The http probe reuses liveness's apex addresses; www gets one capped DoH round (A only, liveness's resolvers) that keeps its resolver detail; the probes run side by side, each under one shared `liveness_check_timeout_seconds` signal across its addresses, unread bodies cancelled. Pass: 301 or 308 and `new URL(location, requestUrl).href === "https://<domain>/"`. Record per request: `url` plus a response (`status_code`, `location`) or a failure (`unresolved` with resolver detail, or `error` with text), and a derived pass flag. Catch only around the DoH round and the two requests.
- Q3. The leaf carries Tamdoma/tamdoma-framework#855 in `sources`. Close comment: first sentence says the deploy reports the gap and does not fix it; then the cut setters, the design path issues/chart/satellite-live-edge/forks/edge-redirects.md and what unblocks them. No new issue.
- Q4. The recorded public probes are the charting proof, with their limits.
- Correction from the final checks (B X1, C 1), a test-double restatement with no product change: besides `laneFetch` keeping the request's protocol, the offline world `test/offline-cloudflare/index.ts` gains a per-URL answer with an optional `location` header, so the network lane can show a passing site.

Pitfalls designed out, binding: no settle loop on www (bounded single round); no fake pass on dry runs; no stale result printed (this-run carrier); no stale field after shutdown; legacy logs validate; parsed Location compare; only 301/308 pass.

Rejected: Q1 (b) first deploy only (redeploys blind, needs `prior_state`), Q1 (c) summary only (single-site runs and follow-ups have none); Q2 (b) settle loop (30 minutes per site and a throw), Q2 (c) non-root www path (setter property, off route), AAAA plus a `pinnedFetch` IPv6 fix (C: unreachable today, adds a transport change the report does not need; recorded only); Q3 (b) keep #855 open (A's own first pick, withdrawn: the per-deploy report is the reminder and the open item has no owner this session); Q4 (b) park (N7), Q4 (c) local server as the proof (it is the leaf's red-first test instead).

Standing dissent: C would resolve AAAA and fix the IPv6 bracketing now (edge-report-C.md Q2). C's Q3 cites ownerless-reports 3a, which signposts 8a lists as spent; the pick rests on B's reasoning.

### Correction, 2026-12-03, A's (means only)

The land run closes a leaf's sources with the fixed text `delivered by <slug>` (akrogon `src/pull.ts` `closeSources`), so it cannot carry Q3's comment. The door posts that comment on #855 at handoff, worded for a leaf not yet landed; landing then closes #855 with the fixed text. The decision is unchanged.
