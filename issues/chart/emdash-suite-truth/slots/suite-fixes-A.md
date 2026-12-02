# suite-fixes notes, A (written before B and C returns)

Q1 pick 1a. The offer hub (`test/helpers/offer-hub.ts`) starts `startLocalEmDash` (`astro dev --force`, `kit/emdash/local-dev.ts`), while production-compare (D1) added `startProductionEmDash` (astro build + `wrangler dev --local` over the same `.wrangler/state` fill-local seeds) and `comparePages` now holds production scripts and assets. A real add-offer runs against a deployed production build, so the hub is the drifted copy, not the product. Swapping the hub's server call removes the dev-server class (Vite `/src/styles/app.css` churn, dev script tags) and likely the `add-offer-sitemap` load flake. Cost: one build per hub start; measure. Rejected 1b (investigation without a rule the evidence already gives), 1c (weakens the production parity contract the compare now enforces). Evidence: `offer-hub.ts` line with `startLocalEmDash`; `crawl-compare.ts` and `static-parity.test.ts` already use the production twin. Pitfall: build time; removed by building once per hub fixture and reusing the dist across cases in a file.

Q2 pick 2a. Gate change `0a6013c642` (2026-11-18) made accept require a queued `consent update` and the failure is `containerGlobal=false loaderRequest=false` in `external_cmp` mode (`verify-script-execution.js` checks block). Whether the converted site fails while the static build passes is one run away; the rule decides without guessing. Rejected 2b (could hide a real conversion defect), 2c (gate relaxation on a real consent path). Pitfall: fixture edited to pass a gate a real client site would fail; removed by the static-vs-converted comparison being the leaf's first step and recorded.

Q3 pick 3a. `fill-local.ts` PUT/publish of every entry (`cfc1c00923`, per C's map) is deliberate; a test asserting the old behavior is outdated under signpost 4a. Rejected 3b (reverts a deliberate refresh rule to satisfy a test).

Q4 pick 4a. Own top-level core entry; rest lanes are sequential and would add 20-30 min to the floor. The parallelism value comes from a quiet-machine measurement recorded in the lane leaf. Rejected 4b (floor), 4c (needs file moves, reintroduces a split list by folder).

Q5 pick 5a. Four leaves: fewer lifecycle runs than 5b, and the lane leaf must wait for green anyway. The root-routes `crawl-compare.test.ts` case needs an owner named now, not "if it shares the cause".

Q6 pick 6a. The spine red stops the run before crawl-compare (B), so neither report's end-to-end claim is shown; the spine-green criterion proves both.

Open question the fork does not ask: who owns the `/tmp/bc-sp` shared runtime in `spine.test.ts` (C) — the consent-gate leaf, since it owns the spine file.
