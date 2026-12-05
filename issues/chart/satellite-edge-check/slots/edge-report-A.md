# edge-report, slot A notes (blind, written before reading B and C)

## Q1 · runs, record, visibility
- Pick (a). Every site deploy that runs liveness (deploy-core.ts `finishLivenessFollowUp`, `finishActivatedDeploy`, plain path) writes `edge_check` beside `liveness_check`; skipped exactly when liveness is skipped or dry run; never shutdown or pitch. The network run's per-site line (run-network.ts, `lines` = `<site>: <status> (<reason>)`, written into the DONE/FAILED log text) names an edge that is not a permanent redirect, so the operator sees it without opening JSON. Cost: one optional schema field (`data/deploy-log.schema.json`), one per-site line change.
- Reject (b): redeploys would never show a fixed or regressed edge; keying on prior_state adds a branch for no gain. Reject (c): the per-site deploy log is the record the ledger and status already read; a summary-only value is lost on single-site runs.
- Evidence: better-than-training, deploy-core.ts liveness call sites and run-network.ts `lines` (HEAD 7277b65be1, read 2026-12-03); `shutdown-core.ts` rewrites deploy logs through the same schema.
- Pitfalls: existing deploy logs lack the field → schema keeps it optional (6a: legacy shape tolerated when reading an outside artifact). The three call sites drift → one function called at each, its result passed into the log the same way liveness is (plan decides whether to fold liveness+smoke+edge into one helper).
- Ask: none.

## Q2 · requests, bound, pass
- Pick (a). Two requests, redirects off, each host resolved by one DoH round (liveness resolvers, A records, as liveness) and pinned; one attempt under `liveness_check_timeout_seconds`. Pass: 301 or 308 and `new URL(location, request).href === "https://<domain>/"`. Other status, other Location, unresolved host, request error: recorded with detail, never thrown.
- Reject (b): 1800 s settle per site on a www that never resolves on today's networks (the report's normal case). Reject (c): an extra request proves Cloudflare path handling, not this repo's; the Destination asks only whether the redirect exists.
- Evidence: Google Search Central redirects page (read 2026-12-03) lists 301 and 308 together as permanent. P7 is answered by the report itself: liveness (A only) passed on all 5 sites whose only stored record was AAAA `100::`, so proxied hosts publish A. Free probe (below) shows the pinned transport carries http and returns status plus Location with redirects off.
- Pitfalls: a 302 from a misconfigured rule passes as "redirect" → only 301/308 pass. A relative Location → resolved against the request URL before comparing.

## Q3 · close or keep #855
- Pick (b). Leaf unsourced; #855 stays open as the home of the setter work. The user-visible defect (http 200, www dead) is not fixed by a report; closing it leaves the setter design in an Off-route section with no open identity pulling it back. The earlier chart already decided "#855 stays open" (edge-redirects.md correction 8, B G1). Signpost 1a: a half-landed report keeps its rest.
- Reject (a): the "or reports" clause is satisfied literally, but the close would drop the only open pointer to the setters, and a new seed for them would add an artifact to replace one we already have.
- Cost: #855 stays in the open list after the leaf lands.

## Q4 · charting proof
- Pick (a). Run done 2026-12-03 with the framework's own `queryDns` and `pinnedFetch` (cf-transport/transport.ts, bun 1.4.5, anonymous public network): `http://cloudflare.com/` → 301 Location `https://www.cloudflare.com/`; `http://example.com/` → 200, no Location; `https://www.tamdoma-edge-probe-nx.com/` → both resolvers NXDOMAIN, unresolved. Limits: no satellite host; does not show a satellite's real answers, which is what the leaf reports and does not rely on.
- Reject (b): no domain exists on this host and N7 declined test deploys; parking adds nothing the report relies on. Reject (c): a local server proves the leaf's own code, which is the done-criterion's job, not the outside operation.
