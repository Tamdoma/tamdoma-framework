# Final-shape check, slot B: edge-redirects

Code read at the working tree on 2026-11-24, paths under `.claude/skills/dev-cf-pages-deploy/` unless stated. No Cloudflare API call, no `.env` read, no other slot's notes opened. My dissent on the cut is recorded and not repeated here. The cut itself is consistent: setters and checks leave together, so nothing halts without a setter. Four defects in the recorded Off-route design, which a later leaf will build from.

## X1. "The first-deploy path" is not the same as a first deploy

- `scripts/deploy-core.ts` `runSingleSiteDeploy`: the versions path is taken only when `networkMode && run.priorState === "live"`. Every other case runs `wrangler deploy`.
- Per-site mode (`networkMode` false) sends a site that is already `live` down the `wrangler deploy` branch too.

An implementer who hooks the setter and the halting check to that branch runs both on per-site redeploys of old live networks. That is a migration (signpost 8a), and on everis the hand-made `www` Workers would make the setter fail.

Smallest fix: define first deploy as `run.priorState !== "live"`, which is read from the ledger in both modes. "Keyed on stored `prior_state`" only works in network mode, because the pending record is written there only.

## X2. The setter order from the merged notes is missing, so crash recovery is left to guess

The design says the checks run on "first deploy and its follow-ups". It does not say whether a follow-up reruns the setters.

- `scripts/deploy-core.ts` `reconcilePendingSite` goes straight to `finishActivatedDeploy`. It does not pass through the deploy branch again.

If the `www` deploy and the PATCH run after the site Worker activates, a crash between them leaves a pending record with no setter done. The follow-up then runs the halting check and fails for good.

Smallest fix: record the order the merged notes carried from C. The setters run before the site Worker's deploy. A pending record then always means the setters ran, and follow-ups only check.

## X3. "One emitted non-root path" has no answer for a site that emits only the root

`validation/url-smoke/index.ts` `emittedPageUrls` returns whatever the dist holds. Nothing guarantees a second page. I proposed the emitted path in my rebuttal and it was the wrong source.

Smallest fix: a fixed literal path, the same for every site. The check reads only the Location header with redirects off, and Cloudflare says "Redirects are always followed, regardless of whether or not an asset matches the incoming request" (https://developers.cloudflare.com/workers/static-assets/redirects/, read 2026-11-24). The path does not need to exist. That removes the dist read and the empty case.

## X4. The list of missing proofs leaves out the delete side

The design adds a delete of the `www` Worker at decommission. The proof list covers the deploy, the three `wrangler dev` probes and the PATCH.

- Whether deleting a Worker script also removes its custom domain and DNS record is not stated in Cloudflare's docs. I searched the script delete API page, the Workers domains API pages and the Custom Domains page on 2026-11-24. Model-knowledge only.
- The Custom Domains page does say the certificate stays: "When you delete a Custom Domain, the associated Advanced Certificate is **not** automatically deleted" (https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

Smallest fix: add one line to the proof list. A public DNS lookup of a decommissioned site's hostname shows whether the record survives a script delete. It needs no token.

## Guess points (small)

- G1. The shape never says "#855 stays open". renewal-shown says it for #852. Say it here too, so the chart's close does not close the seed.
- G2. The three `wrangler dev` probes need no token and no grant. They sit in the same list as proofs that need a grant. Mark them as runnable now, so the later leaf does not wait on N2 for them.
- G3. The rule must say `301` in the file. The default for a `_redirects` line is 302 (same redirects page). The design's rule text has it. Keep it when the line is rendered.
