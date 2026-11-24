# HTTPS and www at deploy (#855)

## Question

Q1. How does a deployed satellite send `https://www.<domain>/` to `https://<domain>/` with a permanent redirect? The satellite Worker is static assets only with one custom domain, the apex (`_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig`, `dev-cf-pages-deploy/scripts/deploy-core.ts` `customDomains: [run.domain]`). The deploy tokens on everis hold zone settings, Workers and DNS edit; reading the zone's dynamic redirect ruleset returned 403 (#855).

- (a) A second, script-only redirect Worker per site on the `www.<domain>` custom domain, deployed through the existing Wrangler runner with the token deploy already holds; its name is recorded in the deploy log and decommission's delete-worker deletes it with the site Worker.
- (b) A zone Single Redirect rule (www to apex, 301) plus a proxied `www` DNS record. No extra Worker, but every account's token needs a redirect-rules scope the tokens lack today (operator re-scopes each token).
- (c) The site Worker gains a script and `www` as a second custom domain, redirecting non-apex hosts, with `run_worker_first` so assets do not answer first; every request then runs the script.

Q2. Which step owns zone HTTPS (`always_use_https` on) and the www redirect, and when does it run?

- (a) Deploy, on the first deploy of a site (not on redeploys), before liveness, with the token it already holds.
- (b) Purchase's domain-ready command, when the zone first reads active. That command is GET-only by contract today (`per-network.md`).

Q3. What proves the edge at deploy? url-smoke today requests only the https apex URLs the dist emits (`dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` `emittedPageUrls`).

- (a) The deploy's live checks also request `http://<domain>/` and `https://www.<domain>/` with redirects off and require a permanent redirect whose Location is the https apex URL; either failing halts the deploy instead of writing `live`.
- (b) Report only: record the two answers in the deploy log and let the site go `live`.

Q4. Charting proof. Signpost 7a forbids live zone writes at charting and N2 (Cloudflare read) is pending, so the `always_use_https` PATCH and any redirect-rule call cannot be observed before handoff. What does the contract keep?

- (a) Keep what existing proven machinery reaches (Wrangler deploy with a custom domain) and the read-only checks (Q3, public HTTP requests); cut what no proof reaches to Off route with #855 left open for it.
- (b) Park the chart for an operator grant to run one reversible zone write on a throwaway zone.

### Carries

- Signpost 7a: deploy sets HTTPS and www redirect with the token it already holds and checks both; charting proofs make no purchase and no live zone write. Signpost 8a: new walks only; the everis hand-made www Workers and `always_use_https` are recorded only. Signpost 4a/operator: remove over add.
- Needs row N2 pending.
- Map note (merge-suite-truth/slots/map-C.md G7): C recommended a zone redirect rule over a Worker and decommission cleanup.
- Related: forks/renewal-shown.md, forks/route-preflight.md.

## Findings

Merged notes: ../slots/edge-redirects-merged.md. Blind notes: ../slots/edge-redirects-{A,B,C}.md. Rebuttals: ../slots/edge-redirects-rebuttal-{B,C}.md.

- better-than-training, inspected 2026-11-24: `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-deploy-first/meta.json` "custom domains are outside the capture grant, so workers_dev true and routes [] here" (B,C). No recorded custom-domain deploy and no recorded `always_use_https` reply in the repository.
- better-than-training: recorded domain names in `dev-cf-domain-purchase/test/fixtures/recorded/` are anonymized (`fixture-available-2026.com`); no everis or gill network folder is committed or cloned here; the intake names no domain (A, 2026-11-24). No public read-only call reaches a real satellite from the door.
- better-than-training, developers.cloudflare.com/workers/static-assets/redirects (read 2026-11-24): destination may be an external link; domain-level rows are unsupported because the source holds a hostname; redirects apply whether or not an asset matches; default 302 (C, confirmed by B rebuttal D1). Changed the recorded www mechanism to a `_redirects`-only static-assets Worker.
- better-than-training: `p1-versions-upload/stdout.txt` "Changes to triggers ... must be applied with the command wrangler triggers deploy" (B rebuttal D7).
- better-than-training: liveness settle defaults to 1800 s per host, so a recorded check on old networks without a www record waits 30 minutes per site (B rebuttal D5).

## Taken

A's pick under full autopilot, 2026-11-24: Q4 (a) corrected: the whole #855 piece goes to Off route, setters and checks together. Decided by signpost 7a ("charting proofs make no purchase and no live zone write: read-only calls and recorded responses only") and the Take proof rule; B's rule (a halting check ships only with its setter) applied to both halves.

Off-route design recorded for the leaf that lands when a proof becomes possible: Q1 a static-assets Worker on the `www.<domain>` custom domain whose folder holds only `_redirects` with `/* https://<domain>/:splat 301`, rendered by `renderWorkersStaticAssetsConfig`, name from one shared function deploy and decommission import, delete by derived name with absent accepted and without `hosting_network_key`, quota counts two scripts on first deploy, name length checked in preflight. Q2 deploy owns it and `always_use_https`, on the first-deploy path only (zone id from `purchase_log.json`). Q3 two requests, `http://<domain>/` and `https://www.<domain>/<one emitted non-root path>`, redirects off, 301 or 308 to the same path on the https apex, www settled by its own DoH lookup, run only where the setter ran (first deploy and its follow-ups keyed on stored `prior_state`), never in shutdown or pitch deploys. Proofs still missing: one recorded custom-domain deploy with a satellite deploy token or a write grant; `wrangler dev` probes U1 bare `/*` source, U2 query kept, U3 `_redirects`-only folder; the `always_use_https` PATCH reply; zone-wide effect on `existing` zones (B R7) to be decided then.

Rejected: Q4 (b) of the merged notes (keep the www Worker, cut only the PATCH: hands off an unrecorded custom-domain operation); C's halting http check without a setter (ten operator steps per network); Q4 park (holds #852 and #853); recorded-only redeploy checks (30-minute settle per site, a report nobody must read); `cf_www_worker_name` log field (second copy of a derivable name).

Standing dissent: B and C hold that the www Worker is existing machinery and should ship now (../slots/edge-redirects-rebuttal-B.md D3, ../slots/edge-redirects-rebuttal-C.md 4); B argues the apex custom-domain deploy is equally unrecorded. C keeps the http check halting without its setter.

### Corrections to the Off-route design after the final-shape check (2026-11-24, ../slots/edge-redirects-final-check-{B,C}.md), A's

1. (B X1) First deploy means `run.priorState !== "live"` (ledger, both modes), not the `wrangler deploy` branch.
2. (B X2) The setters run before the site Worker's deploy, so a pending record means they ran and follow-ups only check. (C 1) The skipped-liveness follow-up reads the deploy log, which has no `prior_state`; that leaf records what tells it the setters ran.
3. (B X3, C 4) The www request uses one fixed literal path for every site; the check reads Location only, with redirects off.
4. (C 2) Decommission reads `cf_worker_name` from `deploy_log.json` before deriving the www name.
5. (C 3) `readDomainPurchaseLog` exposes optional `zone.id`; fixture helpers gain a `zone` block.
6. (B X4) Proof list adds the delete side: a public DNS lookup of a decommissioned hostname.
7. (B G2) The `wrangler dev` probes U1 to U3 need no token or grant and can run now; the others wait on a recorded custom-domain deploy, N2 or a write grant.
8. (B G1) #855 stays open. (B G3) The rendered line keeps `301`.
9. (C 5) The rejected option is Q4 (a) as framed in `## Question` (keep the www Worker, cut only the PATCH), not "Q4 (b) of the merged notes".
