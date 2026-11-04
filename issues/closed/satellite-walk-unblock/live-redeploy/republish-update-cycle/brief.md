# Brief: republish-update-cycle

## What

`admin-satellite-republish` (`scripts/republish.ts`) on a live site of a renderer-contract ledger no longer writes `built`. It adds an open cycle entry for the site, with no ideas and the site's recorded deployed baseline, to the open update cycle, or to a new cycle when none is open (`openUpdateCycle`, `addOpenCycleSite` in `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`). The site stays `live`. The existing open-cycle redeploy path then builds, deploys through the live upload/activation pipeline and closes the entry. Separately, the deploy failure path in `scripts/deploy-core.ts` stops renaming `09-deploy/` when the halt comes before any upload.

## Why

#517: after a rename, preflight refused every live site without an open cycle (`preflight/index.ts:131-134`). Republish then wrote `built`, which no renderer phase moves onward, so the orchestrator hand-stepped each site through `satellite-ledger-cli.ts write-site-state`. The failed preflight also renamed each live `09-deploy/` to `09-deploy.failed.<ts>`, leaving ledger `deploy_log` paths pointing at missing files. The open-cycle path is already the designed live redeploy path: `affectedSites` selects open cycle sites for build and deploy (`update-cycle.ts:92`, `render-sites.ts:543`, `run-network.ts:186`).

## Done-criteria

1. Republish of a live site on a ledger with no cycles leaves the site `live`, adds one open cycle holding an entry for that site with the site's recorded deployed baseline revision and dist tree hash, and `affectedSites` then returns exactly that site.
2. Republish of a second live site while that cycle is open adds the site to the same cycle. Republish of a site whose entry in the last cycle is open changes nothing and prints that it is already open. (A,B,C)
3. When the last cycle is open and already holds a deployed or discarded entry for the site, republish halts `REPUBLISH_CYCLE_BUSY`, naming the cycle and its open sites, and changes nothing. (A,B,C)
4. Republish after the site's dist was already rebuilt still records the deployed snapshot as the baseline. A live site with no deployed snapshot halts `REPUBLISH_BASELINE_MISSING`, naming the site. (A,C)
5. On a ledger whose last cycle is closed (every entry deployed or discarded), republish opens a new cycle and `affectedSites` returns the republished site.
6. `run-network.ts` on a republished site with a changed dist passes preflight with no `LEDGER_STATE_CONTRACT_VIOLATION`, takes the live open-cycle deploy branch and leaves the cycle entry `deployed` (with the existing Wrangler test seam).
7. A deploy that halts in preflight before any upload leaves the site's `09-deploy/` folder and the ledger `deploy_log` path it names in place.
8. Republish still refuses a site that is not live and a `0.3.0` ledger, as before.
