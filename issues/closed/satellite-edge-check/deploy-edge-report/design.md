# Design: deploy-edge-report

## Binding decisions, verbatim

### Signposts (issues/chart/satellite-edge-check/forks/signposts.md, copy of parked-needs), heading `## Taken`

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words.

1a 2a 3a 4a 5a 6a 7a 8a.

Reasons: the operator's words for this session and the last ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."; N6 "you can always check if they need to be improved"; N7 "no test deploys, do your best") and the built-in values (removing over adding, function over form, systems thinking). 1a and 2a stop the session porting what main already holds. 3a and 6a remove the free choice and the dead path instead of adding guards. 4a and 5a keep every proof local and the one live call inside the approved grant. Dissent: C on 7a's order and on shipping fake-API-proven Cloudflare code (signposts-C.md 3a, 5a).

What the session prioritizes and gives up: it lands the Buffalo build-gate port and the client-data boundary first. It gives up a live proof of #855's edge behaviour and any retrofit of already-deployed networks.

### Edge report (issues/chart/satellite-edge-check/forks/edge-report.md), heading `## Taken`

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

### Exclusions

- The setters (`always_use_https`, the www redirect Worker) are not in this leaf: signpost 5a(2) and N7. Their design stays at issues/chart/satellite-live-edge/forks/edge-redirects.md.
- AAAA resolution and the `pinnedFetch` IPv6 bracket fix are not in this leaf (C's standing dissent recorded above).
- `cast-satellite-status-report` STATUS.html shows no edge line; it only keeps reading deploy logs.
- No retrofit of deployed networks (6a). The #855 comment is the door's, posted at handoff.

## Standing design

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here: every criterion is proven by own local tests through the seams that already exist (`LivenessDeps` `doh` and `pinned`, `laneFetch` in `deploy-core.test.ts`, the offline Cloudflare world in `test/offline-cloudflare/`), red before the change. No live request runs in a test; the outside operation's behaviour was observed at charting (readiness `proofs`). The `edge_check` record is mechanical (status and Location against one right answer), so a script decides it. Extending the two test doubles to answer per URL with an optional Location header is test input, not machinery. No paid call, no live run.

## Leaf architecture

Owned surfaces, under `.claude/skills/` unless named otherwise:

- `dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` or a sibling validation module: the edge check. Input: domain, the apex addresses liveness returned, config, skip and dry-run flags, the existing `DohDeps`/`LivenessDeps` seams. Output: the `edge_check` value. It never throws for a request outcome. Open for the plan: the module's place and name, and how the www lookup keeps its resolver detail (`settleAddresses` returns addresses only; the unexported `queryAddresses` returns `{ result, detail }`).
- `dev-cf-pages-deploy/scripts/libraries/contracts.ts`: `DeployLog` gains optional `edge_check`, a union that cannot hold a contradictory state: skipped with reason, or two request records (`url`, then a response with `status_code` and `location`, or a failure that is `unresolved` with resolver detail or `error` with text) and a derived pass flag.
- `dev-cf-pages-deploy/data/deploy-log.schema.json` (hand-maintained, `additionalProperties: false`): `edge_check` under `properties` only, not `required`.
- `dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` `makeDeployLog` and `dev-cf-pages-deploy/scripts/deploy-core.ts` `finishLivenessFollowUp`, `finishActivatedDeploy`, `runSingleSiteDeploy`: run the check after liveness where liveness runs, write the value in the same log write. The `recorded` guard in `finishActivatedDeploy` is unchanged. `maybeHashIdenticalUpdate` runs nothing new. Open for the plan: the carrier that tells the caller this run's edge result (absent when the check did not run), and whether liveness + url-smoke + edge fold into one helper at the three call sites, allowed only when each path keeps its current behaviour (the url-smoke skip handling differs between them today).
- `dev-cf-pages-deploy/scripts/run-network.ts`: the per-site reply line names a failing edge from this run's result only; `reconcilePendingSite`'s finish reaches the line the same way.
- `dev-cf-pages-deploy/scripts/shutdown-core.ts`: the rewritten log omits `edge_check`.
- Tests and doubles in `dev-cf-pages-deploy/test/`: `deploy-core.test.ts` `laneFetch` keeps the request's protocol; `offline-cloudflare/index.ts` gains a per-URL answer with an optional `location` header, so the network lane can show both a passing and a failing site. The change is additive: the hostname-keyed `OfflineControls.liveness` answers and their fields keep working for `test/_helpers/network-fixture.ts` and `dev-cf-domain-purchase/test/domain-ready.test.ts` (B).
- Docs: `dev-cf-pages-deploy/subroutines/validation/liveness.md` (or, for a new sibling module, its own `.md`) describes the check, and `dev-cf-pages-deploy/SKILL.md` `## Subroutines` keeps one catalog row per subroutine `.md`: `.claude/hooks/scripts/scan-skill-shape.ts` reports a subroutine `.md` missing from the catalog and `hooks:selftest` fails on it (B,C).
- `package.json` `test:cf-pages-deploy` lists its test files one by one: a new test file is added to that list, or the tests go into files already listed (C).

Consumers of changed state:

- `cast-satellite-status-report/scripts/gather-network-state.ts` validates every deploy log against the strict schema: the optional field keeps old and new logs valid (criterion 4).
- `shutdown-core.ts` spreads the receipt into its rewritten log: it must drop `edge_check` (criterion 2).
- `subroutines/validation/preflight/index.ts` reads `liveness_check.skipped` from the prior log: unchanged.
- `cast-satellite-status-report/scripts/gather-network-state.ts` loads the same schema file by path (`deploySchemaPath`), so criterion 4's schema test covers its read (B).
- Existing network tests assert `site-X: deployed` and `already_deployed` in the reply: the line starts stay.

Necessary dependencies: none. No blocked-by.
