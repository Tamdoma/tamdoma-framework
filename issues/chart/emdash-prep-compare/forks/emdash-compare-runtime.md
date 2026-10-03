# EmDash compare runtime

## Question
Q1. On an EmDash hub, how does join prep get rendered output for the live commit and the candidate?
- 1a. Refuse: on `worker.runtime: emdash`, join prep halts with a named code when any required running route lands in notBuilt. No EmDash join can pass prep until another option lands.
- 1b. Cloudflare preview version: the candidate is uploaded as a Worker version that takes no traffic (Workers Builds on a non-production branch, or `wrangler versions upload`), captured through its preview URL with `captureSite({ baseUrl, routes })`, and compared with a capture of the live custom domain.
- 1c. Local EmDash runtime: both commits are built and served locally (`wrangler dev` with local D1 and R2) against the same content snapshot taken from the hub, and captured from localhost.
- 1d. Stop claiming: on EmDash the gate records `compared: false` with the notBuilt routes, never `pass`. The running-offer guarantee is named as add-offer's live before/after compare.

### Carries
- Locks: no clock, watchdog or elapsed trigger. Failed checks always block. No broad catch, no fallback. Leaves never touch `issues/`. Every external operation a brief names needs a recorded real probe with the leaf's identity. Credentials are listed in briefs.
- Related: ../join-draft-routes/forks/draft-readiness.md (#120). Both change join on EmDash hubs. Neither blocks the other.

## Findings
- (A) The gate builds both commits in throwaway worktrees and serves `dist` as static files (unchanged-output.ts:771-778, captureSite:578-607). EmDash dist holds only `client` and `server`, so no route has HTML. compareSites lists live-only routes under notBuilt and never fails them, by design: the file header calls them "request-time routes on an EmDash hub" (unchanged-output.ts:19-24). `pass` is `diffs.length === 0` (:755). Join prep calls it at deploy-core.ts:1617-1633.
- (A) U7 run 2: `pass: true, routesCompared: 0`, setup and spring-sale in notBuilt (emdash-offer-join report.md:158).
- (A) What protects running offers today on EmDash: add-offer captures the running offers live before schema writes, compares again after the draft entry (FIRST_OFFER_CHANGED), and again in served checks after publish (worktree add-offer.ts:606-624 and servedChecks). All live, so a candidate that breaks a running offer is caught only after it is on production.
- (A) `captureSite` already supports `{ baseUrl, routes }` (unchanged-output.ts:81, 590-593), so 1b and 1c need no new capture code, only a served candidate.
- (A) 1b pitfalls: a preview version uses the production bindings (D1, KV, R2), so its requests touch production state. Preview URLs depend on the Worker's workers.dev and preview_urls settings and are public unless gated. The hub deploys through Workers Builds, so the branch-build path must be checked. All unprobed.
- (A) 1c pitfalls: needs a content and media snapshot from the hub and a local runtime that matches workerd. Largest build.
- (A) 1a alone blocks add-offer on every EmDash hub. 1d keeps the flow but moves prevention to detection after deploy.
- (A) Recommendation: 1b, pending probes of a preview version on a hub with the leaf's identity. If preview URLs cannot be served safely, 1d is the honest minimum, not 1a.

## Taken
Operator 2026-10-02: "1a" (presented as "1a after offer-join").

- 1a: on `worker.runtime: emdash`, join prep halts with a named error listing each required running route (declared joining routes excluded) that was not compared with a successful response on both sides. No count threshold. No success evidence is written on refusal. Lands after the emdash-offer-join live rerun, so that rerun is not re-blocked. Foreclosed: 1b production-bound preview, 1c local runtime (a later issue when EmDash joins must pass prep again), 1d label-only.
- Probe: the refusal runs on local builds only and names no new external operation. Join prep's existing GitHub head read is already proven (offer-join-deploy).
