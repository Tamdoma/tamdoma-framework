# Brief: deploy-edge-report

## What

Every satellite site deploy that runs liveness (`deploy-core.ts` `finishLivenessFollowUp`, `finishActivatedDeploy` when its `recorded` guard is false, and the plain deploy path) also requests `http://<domain>/` and `https://www.<domain>/` with redirects off, and records the two answers as `edge_check` in `deploy_log.json` beside `liveness_check`. A request passes when it answers 301 or 308 and its Location resolves to `https://<domain>/`. Any other answer, an unresolved www and a rejected request are recorded with their detail and never thrown, so the deploy still ends `live`.

The http request reuses the apex addresses liveness just settled. The www host gets one capped DoH round (liveness's resolvers, A records) that keeps its resolver detail, never the settle loop. A dry run or a `skip_liveness_check` run records `edge_check` as skipped with its reason. Shutdown and pitch deploys never run the check, and shutdown writes its rewritten log without `edge_check`.

The run's reply text (`writeLogFacts` in `deploy-core.ts` and `run-network.ts`) names each site whose edge is not a permanent redirect, only when this run ran the check. A passing site, a hash-identical redeploy and a reconcile whose log was already recorded add no edge line. Existing `site-X: deployed` and `already_deployed` line starts stay.

## Why

Tamdoma/tamdoma-framework#855: on all 5 sites of network `everis-milpitas-ca-2026-11`, `http://<domain>/` answered 200 with no redirect and `https://www.<domain>/` did not resolve, while liveness and url_smoke passed and every site ended `live`. No deploy step checks either address. #855's expected behaviour is a permanent redirect "or the deploy reports that it does not". Setting `always_use_https` and a www redirect Worker would need a Cloudflare change and a test deploy, which this session rules out (signpost 5a(2), N7). This leaf delivers the report, so #855 closes when it lands. Already-deployed networks get the report at their next redeploy.

## Done-criteria

Red first applies to every clause that adds behaviour. A clause saying something is absent (no field, no line) is a guard that holds after the change, with its stated setup. (A,B)

1. A site deploy whose http and www requests answer 301 and 308 to `https://<domain>/` records both as passing. Requests answering 200 with no Location, 302 to `https://<domain>/` (C), 301 to another host, an unresolved www (with each resolver's answer), or a rejected request (with its error text) are each recorded as failing. An unresolved www costs one DoH round and no settle-loop wait. Proof: own tests on the check's injected `doh` and `pinned` seams. A whole deploy through a test world with a failing edge still writes its log and ends `live`. Proof: own test through `laneFetch` or the offline world (B).
2. `finishLivenessFollowUp`, `finishActivatedDeploy` (with `recorded` false) and the plain deploy path each write `edge_check`. A dry run and a `skip_liveness_check` run write `{ skipped: true, reason }`, never a passing result. A pitch deploy log holds no `edge_check`. Shutdown over a receipt that holds `edge_check` writes a log without it. Proof: own tests.
3. In the network run's reply text, a site whose edge fails is named with its failing answers. A reconcile of a pending site with `recorded` false and a failing edge names it too, keeping the `already_deployed` line start (C). A site whose edge passes, a hash-identical redeploy of a site whose stored log holds a failing `edge_check`, and a reconcile with `recorded` true add no edge line. A single-site deploy names a failing edge in its own reply text. Proof: own tests on the offline Cloudflare world.
4. A version 1.1.0 deploy log without `edge_check` and logs holding each `edge_check` shape (skipped, passing, failing) validate against `data/deploy-log.schema.json`, the file `cast-satellite-status-report` also loads by path for its deploy-log read (B). Proof: own tests.
