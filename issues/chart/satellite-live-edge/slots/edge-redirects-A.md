# A notes: edge-redirects

## Q4 first (it decides what the contract can keep): (a) keep the read-only checks; cut the zone writes to Off route

- Reason: the PATCH `always_use_https` and any www mechanism (redirect Worker, redirect rule) are live account writes. Signpost 7a forbids live zone writes at charting and a write probe needs an operator grant; no recorded reply of either exists in the repo, and the everis hand fix left no recorded command. The Take rule cuts unproven operations. The checks are public HTTP requests the existing url-smoke transport already makes, so they stay.
- Cost: #855's "sets" half stays open (partial match, like #863 in satellite-design-fit). Rejected (b): parks the whole chart for an operator grant while two of three seeds are ready.

## Q3 pick: (a) the deploy's live checks request http apex and https www, redirects off, and require a permanent redirect to the https apex; failure halts before `live`

- Reason: `live` must mean what the destination says. A report-only record repeats today's loop: a stock of live sites with broken edges grows unseen (late sensor). A halt names the exact hand steps (set Always Use HTTPS, add a www redirect) and goes green on its own once a later leaf sets them.
- Cost: until the Off-route setting lands, every new network's first deploy halts until the operator fixes the zone by hand; a live network's redeploy would also halt. Removed by: the halt runs only where the site is not yet live (first deploy); redeploys of live sites record the result without halting (signpost 8a, no migration). Open for the plan: where in `deploy-core.ts` the first-deploy branch reads the check.
- Rejected (b): leaves "live" untrue.

## Q1 (for the Off-route remainder, not handed off): (a) a script-only redirect Worker on `www.<domain>`

- Reason: needs only scopes the deploy tokens already hold (#855: workers and DNS edit; custom domains create the DNS record, developers.cloudflare.com/workers/configuration/routing/custom-domains, 2026-11-24). Rejected (b): redirect rules need "Single Redirect Edit", which the tokens lack (403 observed). Rejected (c): `run_worker_first` turns every asset request into a script run.

## Q2 (for the remainder): (a) deploy owns it; domain-ready stays GET-only.

## Evidence

- better-than-training: `url-smoke/index.ts` `emittedPageUrls` (https apex dist URLs only); `deploy-core.ts` `customDomains: [run.domain]`; Workers static assets `_redirects` match paths only, not hosts (developers.cloudflare.com/workers/static-assets/redirects, 2026-11-24).
- better-than-training: Cloudflare "Redirect from WWW to root" example (rules/url-forwarding/examples/redirect-www-to-root, 2026-11-24).

## Pitfalls

- www has no DNS record, so its request fails to resolve rather than answering: the check treats "no answer" as failed with the reason recorded, never as a crash or a timeout halt of the whole deploy.
- Hand-made www Workers on everis are not in any record, so decommission will not delete them: recorded only (8a).
